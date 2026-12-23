"""Registry-backed inventory, typed commands, persistent settings and event collection."""
from __future__ import annotations
import asyncio
from copy import deepcopy
from datetime import timedelta
import json
import logging
import time
from pathlib import Path
import re
from homeassistant.core import callback, Context
from homeassistant.helpers import entity_registry as er, device_registry as dr, area_registry as ar
from homeassistant.helpers.storage import Store
from homeassistant.helpers.event import async_track_time_interval,async_call_later
from .model import history_art,ACTIVE,FEATURE,clean,metadata,timestamp,caps,echo_capable,group_volumes,number, safe_art, volume_status, reported_volume
from .journal_owner import acquire_owner,release_owner
from .preferences import migrate,appearance_tokens,category_id
from .queue_adapter import MusicAssistantAdapter
from .volume_recovery import alexa_recovery_eligible, recover_alexa_volume
from .grouping import Consolidation, native_targets
from .nav_host import defaults as navigation_defaults,validate_navigation

_LOGGER=logging.getLogger(__name__)
DEFAULTS={"players":{},"theme":"auto","layout":"balanced","density":"adaptive","desktop_columns":3,
          "card_appearance":"classic","step":1,
          "volume_timing":200,"show_paused":True,"paused_timeout":0,"focus_end":"compact",
          "focus_timeout":60,"group_mode":"relative","retention":365,"history_enabled":True,
          "systems":[],"presets":[],"groups":[],"categories":[],"navigation":navigation_defaults(),"fallback":"note"}
PREFS={"name","icon","visible","main","mixer","pinned","order","categories","maximum","card_appearance","fixed","lyrics_sensor"}
ENUMS={"theme":{"auto","light","dark"},"layout":{"balanced","bubble","compact"},
       "density":{"adaptive","comfortable","dense"},"card_appearance":{"classic","gradient","artwork","blur"},
       "focus_end":{"compact","keep","timeout"},"group_mode":{"relative","proportional","equal"},"fallback":{"mascot","note"}}
ACTION={
 "pause":("media_pause",None),"play":("media_play",None),"previous":("media_previous_track",None),"next":("media_next_track",None),
 "stop":("media_stop",None),"on":("turn_on",None),"off":("turn_off",None),"volume":("volume_set","volume_level"),
 "mute":("volume_mute","is_volume_muted"),"seek":("media_seek","seek_position"),"shuffle":("shuffle_set","shuffle"),
 "repeat":("repeat_set","repeat"),"source":("select_source","source"),
 "up":("volume_up",None),"down":("volume_down",None),"join":("join","group_members"),"unjoin":("unjoin",None)}

class Runtime:
    def __init__(self,hass,entry):
        self.hass=hass;self.entry=entry;self.media=MusicAssistantAdapter(hass)
        self.store=Store(hass,1,"crescendo.settings",private=True)
        self.settings=migrate(deepcopy({k:v for k,v in DEFAULTS.items() if k!="categories"}));self.revision=0;self.settings_lock=asyncio.Lock()
        self.genius_bindings={};self.refreshing=set();self.refresh_last={};self.manual_refresh_last={};self.refresh_jobs={};self.refresh_manual_jobs=set();self.recovery_active=set();self.refresh_results={};self.volume_cache={};self.volume_store=Store(hass,1,"crescendo.volumes",private=True);self.grouping=Consolidation();self.group_timer=None;self.unconfirmed_volume={};self.refresh_sem=asyncio.Semaphore(2);self.refresh_tasks=set();self.unsubs=[];self.last_action={};self.backups=[];self.listeners=set();self.notify_cancel=None
    async def start(self):
        cached=await self.volume_store.async_load() or {}
        self.volume_cache={k:v for k,v in cached.items() if isinstance(k,str) and reported_volume({"volume_level":v}) is not None}
        saved=await self.store.async_load()
        if saved:
            if saved.get("schema",1)<2:
                backup=Store(self.hass,1,"crescendo.settings.v1-backup",private=True)
                if await backup.async_load() is None:await backup.async_save(saved)
            if saved.get("schema",1)<3:
                backup=Store(self.hass,1,"crescendo.settings.v2-backup",private=True)
                if await backup.async_load() is None:await backup.async_save(saved)
            if saved.get("schema",1)<4:
                backup=Store(self.hass,1,"crescendo.settings.v3-backup",private=True)
                if await backup.async_load() is None:await backup.async_save(saved)
            if saved.get("schema",1)<6:
                backup=Store(self.hass,1,"crescendo.settings.v5-backup",private=True)
                if await backup.async_load() is None:await backup.async_save(saved)
            self.settings=self.validate_settings(saved.get("settings",{}),reconcile=True)
            self.revision=int(saved.get("revision",0));self.backups=saved.get("backups",[]);self.genius_bindings=saved.get("genius_bindings",{})
            if saved.get("schema",1)<5:
                backup=Store(self.hass,1,"crescendo.settings.v4-backup",private=True)
                if await backup.async_load() is None:await backup.async_save(saved)
            if saved.get("schema",1)<4:
                inventory=self.inventory()
                for pid,pref in self.settings["players"].items():
                    if "categories" not in pref and pid in inventory:pref["categories"]=inventory[pid]["categories"]
            if saved.get("schema",1)<6:await self.persist()
        self.owner=await acquire_owner(self.hass,"crescendo",self.history_resolver,retention=self.settings["retention"])
        for event in ("state_changed","entity_registry_updated","device_registry_updated","area_registry_updated"):
            self.unsubs.append(self.hass.bus.async_listen(event,self.changed))
        self.unsubs.append(async_track_time_interval(self.hass,self.retention,timedelta(hours=24)))
        await self.retention(None)
        await self.discover_lyrics()
    async def stop(self):
        if self.group_timer:self.group_timer();self.group_timer=None
        for task in list(self.refresh_tasks):task.cancel()
        if self.refresh_tasks:await asyncio.gather(*self.refresh_tasks,return_exceptions=True)
        await self.volume_store.async_save(self.volume_cache)
        for unsub in self.unsubs:unsub()
        if self.notify_cancel:self.notify_cancel();self.notify_cancel=None
        if hasattr(self,"owner"):await release_owner(self.hass,"crescendo",self.owner)
    @callback
    def changed(self,event):
        if event.event_type=="state_changed":
            eid=event.data.get("entity_id","")
            if not eid.startswith("media_player."):
                entry=er.async_get(self.hass).async_get(eid) if eid.startswith("sensor.") else None
                if not entry or entry.platform!="genius_lyrics":return
        self.notify()
        if self.group_timer:self.group_timer()
        self.group_timer=async_call_later(self.hass,1.5,self.group_settled)
    @callback
    def group_settled(self,_now):
        self.group_timer=None
        self.notify()
    @callback
    def notify(self):
        if not self.notify_cancel:self.notify_cancel=async_call_later(self.hass,.12,self.emit)
    @callback
    def emit(self,_now):
        self.notify_cancel=None
        for listener in list(self.listeners):listener()
    def inventory(self,entity_id=None):
        registry=er.async_get(self.hass);devices=dr.async_get(self.hass);areas=ar.async_get(self.hass)
        if entity_id is not None:
            entry=registry.async_get(entity_id)
            entries={entity_id:entry} if entry and entity_id.startswith("media_player.") and not entry.disabled_by else {}
        else:
            entries={e.entity_id:e for e in registry.entities.values() if e.entity_id.startswith("media_player.") and not e.disabled_by}
        records={}
        # Unregistered transient entities are visible to identify, but cannot be enrolled
        # or controlled because recycled ids cannot establish persistent identity.
        for eid,e in entries.items():
            if e.id in records:continue
            state=self.hass.states.get(eid);a=state.attributes if state else {}
            dev=devices.async_get(e.device_id) if e.device_id else None
            area_id=e.area_id or (dev.area_id if dev else None);area=areas.async_get_area(area_id) if area_id else None
            pref=self.settings["players"].get(e.id,{})
            s=state.state if state else "unavailable"
            m=metadata(a)
            c=caps(a,s)
            if pref.get("fixed"):c=[x for x in c if x not in ("volume","step")]
            group_members=a.get("group_members") or []
            if not isinstance(group_members,(list,tuple)):group_members=[]
            volume=reported_volume(a)
            status=volume_status(a,s,pref.get("fixed",False))
            if status=="known":
                if pref.get("visible") and self.volume_cache.get(e.id)!=volume:
                    self.volume_cache[e.id]=volume
                    self.volume_store.async_delay_save(lambda:dict(self.volume_cache),2)
                # A failed/unconfirmed explicit refresh cannot promote a cached
                # value. A later authoritative HA report clears the marker.
                if e.id in self.unconfirmed_volume:
                    if state and state.last_reported>self.unconfirmed_volume[e.id]:
                        self.unconfirmed_volume.pop(e.id,None)
                    else:status="last-known"
            last=self.volume_cache.get(e.id)
            if status=="unknown" and last is not None:status="last-known"
            records[e.id]={"id":e.id,"entity":eid,"name":pref.get("name") or a.get("friendly_name") or e.name or e.original_name or eid,
               "platform":e.platform,"area":area.name if area else "Unassigned","area_id":area_id if area else "","state":s,
               "categories":pref.get("categories",[cat["id"] for cat in self.settings["categories"] if cat["id"]==category_id("TV" if a.get("device_class") in ("tv","projector") or m["media_type"] in ("video","movie","tvshow","channel") else "Music")]),
               "icon":pref.get("icon") or ("tv" if a.get("device_class")=="tv" else "speaker"),
               "visible":pref.get("visible",False),"main":pref.get("main",True),"mixer":pref.get("mixer",True),"pinned":pref.get("pinned",False),"order":pref.get("order",1000),
               "maximum":pref.get("maximum",100),"appearance":appearance_tokens(pref.get("card_appearance",self.settings["card_appearance"])),
               "caps":c,"volume_status":status,"refreshing":e.id in self.refreshing,"refresh_result":self.refresh_results.get(e.id),"volume":volume if status=="known" or status=="fixed" else None,"last_volume":last if status in ("last-known","unavailable") else None,"muted":a.get("is_volume_muted") if type(a.get("is_volume_muted")) is bool else None,
               "position":number(a.get("media_position")),"position_at":timestamp(a.get("media_position_updated_at").isoformat() if hasattr(a.get("media_position_updated_at"),"isoformat") else a.get("media_position_updated_at")),
               "state_since":state.last_changed.timestamp() if state else None,"repeat":a.get("repeat"),"shuffle":a.get("shuffle") if type(a.get("shuffle")) is bool else None,
               "sources":[str(x)[:300] for x in (a.get("source_list") or []) if isinstance(x,str)][:100],
               "members":[member.id for x in group_members if isinstance(x,str) and (member:=registry.async_get(x)) is not None and not member.disabled_by],
               "echo":echo_capable(e.platform,dev.model if dev else "",dev.model_id if dev else "",int(number(a.get("supported_features"),0))) and self.hass.services.has_service("media_player","play_media"),
               "queue":e.platform=="music_assistant" and self.hass.services.has_service("music_assistant","get_queue"),
               "favorites":e.platform=="music_assistant" and self.hass.services.has_service("music_assistant","get_library") and self.hass.services.has_service("music_assistant","play_media"),
               **m,"artwork":safe_art(a.get("entity_picture"))}
        return records
    def history_resolver(self,eid):
        if not self.settings["history_enabled"]:return {} if eid is None else None
        records=self.inventory(eid)
        visible={p["id"]:{**p,"artwork":history_art(p["artwork"])} for p in records.values() if p["visible"]}
        if eid is None:return visible
        return next((p for p in visible.values() if p["entity"]==eid),None)
    def snapshot(self):
        players=list(self.inventory().values())
        registry=er.async_get(self.hass)
        sensors=[{"id":e.id,"name":e.name or e.original_name or e.entity_id} for e in registry.entities.values() if e.platform=="genius_lyrics" and e.entity_id.startswith("sensor.") and not e.disabled_by]
        genius=self.hass.services.has_service("genius_lyrics","search_lyrics")
        if genius:
            from .lyrics_adapter import association
            for p in players:
                if not p["visible"]:continue
                target,kind=association(self.hass,p,self.settings["players"].get(p["id"],{}).get("lyrics_sensor"))
                if kind=="automatic" and target and self.genius_bindings.get(target.id,p["id"])!=p["id"]:kind="ambiguous"
                p["lyrics_association"]=kind
        resolved=self.grouping.resolve(self.settings["groups"],{p["id"]:p for p in players},time.time())
        if self.grouping.candidates and self.group_timer is None and any(time.time()-c[2]<1.25 for c in self.grouping.candidates.values()):
            self.group_timer=async_call_later(self.hass,1.5,self.group_settled)
        return {"settings":deepcopy(self.settings),"revision":self.revision,"players":players,"consolidated":resolved,
                "backups":[{"id":b["id"],"time":b["time"],"kind":b.get("kind","settings")} for b in self.backups],
                "genius":genius,"lyrics_sensors":sensors}
    @staticmethod
    def validate_settings(value,reconcile=False):
        if not isinstance(value,dict):raise ValueError("Settings must be an object")
        value=migrate(value)
        if len(json.dumps(value))>300000:raise ValueError("Settings too large")
        result=deepcopy(DEFAULTS)
        for k,options in ENUMS.items():
            if k in value:
                if value[k] not in options:raise ValueError("Invalid "+k)
                result[k]=value[k]
        for k,limit in {"step":(1,25),"volume_timing":(100,2000),"paused_timeout":(0,86400),"focus_timeout":(0,3600),"retention":(1,3650)}.items():
            if k in value:
                n=number(value[k])
                if n is None or not limit[0]<=n<=limit[1]:raise ValueError("Invalid "+k)
                result[k]=int(n)
        if "desktop_columns" in value:
            n=number(value["desktop_columns"])
            if n not in (2,3,4,5,6):raise ValueError("Invalid desktop player columns")
            result["desktop_columns"]=int(n)
        for k in ("show_paused","history_enabled"):
            if k in value:
                if type(value[k]) is not bool:raise ValueError("Invalid "+k)
                result[k]=value[k]
        categories=value.get("categories",[])
        if not isinstance(categories,list) or len(categories)>250:raise ValueError("Invalid categories")
        cat_ids=set();cat_names=set()
        for row in categories:
            if not isinstance(row,dict):raise ValueError("Invalid category")
            cid=clean(row.get("id"),80);name=clean(row.get("name"),100)
            if not cid or not name or cid in cat_ids or name.casefold() in cat_names:raise ValueError("Unique category name and identity required")
            cat_ids.add(cid);cat_names.add(name.casefold());result["categories"].append({"id":cid,"name":name})
        prefs=value.get("players",{})
        if not isinstance(prefs,dict) or len(prefs)>1000:raise ValueError("Invalid player settings")
        for pid,fields in prefs.items():
            if not isinstance(pid,str) or not pid or len(pid)>128 or not isinstance(fields,dict) or set(fields)-PREFS:raise ValueError("Invalid player setting")
            p={}
            for k,v in fields.items():
                if k in ("visible","main","mixer","pinned","fixed"):
                    if type(v) is not bool:raise ValueError("Invalid player flag")
                    p[k]=v
                elif k in ("maximum","order"):
                    n=number(v)
                    if n is None or not 0<=n<=(100 if k=="maximum" else 100000):raise ValueError("Invalid player number")
                    p[k]=int(n)
                elif k=="categories":
                    if not isinstance(v,list) or any(not isinstance(x,str) for x in v):raise ValueError("Invalid category assignment for "+(clean(fields.get("name")) or pid))
                    missing=[x for x in v if x not in cat_ids]
                    if missing and not reconcile:raise ValueError("Unknown category "+missing[0]+" assigned to "+(clean(fields.get("name")) or pid)+". Remove the obsolete assignment or restore the category.")
                    p[k]=list(dict.fromkeys(x for x in v if x in cat_ids))
                elif k in ENUMS:
                    if v not in ENUMS[k]:raise ValueError("Invalid appearance")
                    p[k]=v
                else:p[k]=clean(v,128)
            result["players"][pid]=p
        # Inactive legacy systems/presets are carried verbatim; never validated
        # as active configuration or used for commands.
        for kind in ("systems","presets"):
            rows=value.get(kind,[])
            if isinstance(rows,list):result[kind]=deepcopy(rows)
        rows=value.get("groups",[])
        if not isinstance(rows,list) or len(rows)>100:raise ValueError("Invalid Crescendo Groups")
        ids=set()
        for row in rows:
            if not isinstance(row,dict):raise ValueError("Invalid Crescendo Group")
            gid=clean(row.get("id"),80);name=clean(row.get("name"),100);members=row.get("members",[])
            if not gid or not name or gid in ids:raise ValueError("Group name and unique identity required")
            if not isinstance(members,list) or len(members)>100 or any(not isinstance(x,str) or not x or len(x)>128 for x in members):raise ValueError("Invalid members of "+name)
            if any(type(row.get(k,True)) is not bool for k in ("main","mixer")):raise ValueError("Invalid visibility for "+name)
            ids.add(gid);result["groups"].append({"id":gid,"name":name,"members":list(dict.fromkeys(members)),"main":row.get("main",True),"mixer":row.get("mixer",True)})
        result["navigation"]=validate_navigation(value.get("navigation"))
        return result
    async def persist(self):
        await self.store.async_save({"schema":6,"settings":self.settings,"revision":self.revision,"backups":self.backups,"genius_bindings":self.genius_bindings})
    async def resolve_lyrics(self,player):
        from .lyrics_adapter import status
        manual=self.settings["players"].get(player["id"],{}).get("lyrics_sensor")
        target,kind=await status(self.hass,player,manual)
        if target and kind=="automatic":
            async with self.settings_lock:
                bound=self.genius_bindings.get(target.id)
                if bound and bound!=player["id"]:return None,"ambiguous"
                if not bound:
                    self.genius_bindings[target.id]=player["id"]
                    try:await self.persist()
                    except Exception:self.genius_bindings.pop(target.id,None);raise
        return target,kind
    async def discover_lyrics(self):
        if not self.hass.services.has_service("genius_lyrics","search_lyrics"):return
        for player in self.inventory().values():
            if player["visible"]:await self.resolve_lyrics(player)
    async def lyrics_override(self,pid,sensor):
        from .lyrics_adapter import association
        p=self.inventory().get(pid)
        if not p or not p["visible"] or not isinstance(sensor,str):raise ValueError("Invalid player or sensor")
        target,kind=association(self.hass,p,sensor)
        if not target or kind!="manual":raise ValueError("Invalid Genius sensor")
        existing,status=await self.resolve_lyrics(p)
        if existing or status not in ("unmatched","ambiguous"):raise ValueError("Manual association is not required")
        async with self.settings_lock:
            if self.genius_bindings.get(sensor) not in (None,pid):raise ValueError("Sensor already associated with another player")
            old=deepcopy(self.settings);rev=self.revision
            self.settings["players"][pid]["lyrics_sensor"]=sensor;self.revision+=1
            try:await self.persist()
            except Exception:self.settings=old;self.revision=rev;raise
        self.notify();return True
    async def pin(self,pid,pinned):
        if type(pinned) is not bool:raise ValueError("Invalid pin")
        async with self.settings_lock:
            if not self.settings["players"].get(pid,{}).get("visible"):raise ValueError("Player not enrolled")
            previous=deepcopy(self.settings);revision=self.revision
            self.settings["players"][pid]["pinned"]=pinned;self.revision+=1
            try:await self.persist()
            except Exception:self.settings=previous;self.revision=revision;raise
        self.notify();return self.snapshot()
    async def refresh_volume(self,ids,context,manual=False):
        if not isinstance(ids,list) or len(ids)>200 or any(not isinstance(pid,str) for pid in ids):raise ValueError("Invalid refresh selection")
        inv=self.inventory();now=time.monotonic();jobs=[];results=[];started=[]
        def outcome(pid,status):return {"id":pid,"status":status}
        async def one(p):
            pid=p["id"];status="unconfirmed";before=None
            try:
                async with self.refresh_sem:
                    before=self.hass.states.get(p["entity"])
                    current=self.inventory().get(pid)
                    if manual and current and alexa_recovery_eligible(current,before) and self.hass.services.has_service("media_player","volume_mute"):
                        async def set_mute(value):
                            await self.hass.services.async_call("media_player","volume_mute",{"entity_id":p["entity"],"is_volume_muted":value},blocking=True,context=context)
                        self.recovery_active.add(pid)
                        try:status=await recover_alexa_volume(lambda:self.hass.states.get(p["entity"]),set_mute,reported_volume)
                        finally:self.recovery_active.discard(pid)
                        return outcome(pid,status)
                    await asyncio.wait_for(self.hass.services.async_call("homeassistant","update_entity",{"entity_id":p["entity"]},blocking=True,context=context),10)
                    deadline=time.monotonic()+4
                    while True:
                        after=self.hass.states.get(p["entity"])
                        if after and (before is None or after.last_reported>before.last_reported) and reported_volume(after.attributes) is not None:
                            status="reported";break
                        if time.monotonic()>=deadline:
                            status="unknown" if not after or reported_volume(after.attributes) is None else "unconfirmed";break
                        await asyncio.sleep(.2)
            except Exception as err:
                status="rate-limited" if "throttl" in str(err).lower() or "rate limit" in str(err).lower() or "429" in str(err) else "failed"
                _LOGGER.debug("Volume refresh %s: %s",status,type(err).__name__)
            finally:
                if status=="reported":self.unconfirmed_volume.pop(pid,None)
                elif before is not None and reported_volume(before.attributes) is not None:self.unconfirmed_volume[pid]=before.last_reported
                self.refresh_results[pid]=status
                self.refreshing.discard(pid);self.refresh_jobs.pop(pid,None);self.refresh_manual_jobs.discard(pid);self.notify()
            return outcome(pid,status)
        ordered=sorted(dict.fromkeys(ids),key=lambda pid:self.refresh_last.get(pid,-10000))
        for pid in ordered:
            p=inv.get(pid)
            if not p or not p["visible"]:
                if manual:results.append(outcome(pid,"unavailable"))
                continue
            if p["volume_status"] not in ("known","unknown","last-known"):
                if manual:results.append(outcome(pid,p["volume_status"]))
                continue
            if pid in self.refresh_jobs:
                if manual:
                    pending=self.refresh_jobs[pid]
                    if p.get("platform")=="alexa_media" and pid not in self.refresh_manual_jobs:
                        async def after_auto(pid=pid,pending=pending):
                            result=await asyncio.shield(pending)
                            if result["status"]=="reported":return result
                            rows=await self.refresh_volume([pid],context,manual=True)
                            return rows[0] if rows else outcome(pid,"unknown")
                        jobs.append(asyncio.create_task(after_auto()))
                    else:jobs.append(pending)
                continue
            if not self.hass.services.has_service("homeassistant","update_entity") and not (manual and alexa_recovery_eligible(p,self.hass.states.get(p["entity"])) and self.hass.services.has_service("media_player","volume_mute")):
                if manual:results.append(outcome(pid,"unsupported"))
                continue
            # Manual work never inherits the automatic five-minute cooldown.
            last=(self.manual_refresh_last if manual else self.refresh_last).get(pid,-10000)
            if now-last<(15 if manual else 300) or (not manual and p["volume_status"]=="known"):
                if manual:results.append(outcome(pid,"rate-limited"))
                continue
            if len(started)>=(40 if manual else 12):
                if manual:results.append(outcome(pid,"deferred"))
                continue
            self.refresh_last[pid]=now
            if manual:self.manual_refresh_last[pid]=now;self.refresh_manual_jobs.add(pid)
            self.refreshing.add(pid);started.append(pid)
            task=self.hass.async_create_background_task(one(p),"crescendo volume refresh")
            self.refresh_jobs[pid]=task;self.refresh_tasks.add(task);task.add_done_callback(self.refresh_tasks.discard);jobs.append(task)
        self.notify()
        if manual:
            for row in results:self.refresh_results[row["id"]]=row["status"]
            return results+list(await asyncio.gather(*(asyncio.shield(t) for t in jobs)))
        return started
    async def save(self,value,revision):
        async with self.settings_lock:
            if revision!=self.revision:raise ValueError("Settings changed elsewhere; reload before saving")
            draft=self.validate_settings(value)
            previous=self.settings;prev_revision=self.revision
            self.settings=draft;self.revision+=1
            try:await self.persist()
            except Exception:self.settings=previous;self.revision=prev_revision;raise
        self.owner.reconcile();await self.retention(None);await self.discover_lyrics();self.notify()
        return self.snapshot()
    async def backup(self,kind,payload):
        # These backups contain configuration, never credentials or access tokens.
        if kind!="settings":raise ValueError("Invalid backup kind")
        import uuid
        b={"id":uuid.uuid4().hex,"time":time.time(),"kind":kind,"payload":deepcopy(self.settings if kind=="settings" else payload)}
        async with self.settings_lock:
            self.backups.append(b)
            try:await self.persist()
            except Exception:self.backups.pop();raise
        return b["id"]
    async def retention(self,_now):
        await self.owner.prune("crescendo",self.settings["retention"])
    async def command(self,pid,action,value,context):
        p=self.inventory().get(pid)
        if not p or not p["visible"] or p["state"] in ("unavailable","unknown"):raise ValueError("Player unavailable or not configured")
        if pid in self.recovery_active and action in ("mute","volume","up","down"):raise ValueError("Volume recovery is in progress; retry when it finishes")
        if action=="echo":
            if not p["echo"] or not clean(value,500):raise ValueError("Echo command unavailable")
            data={"entity_id":p["entity"],"media_content_type":"custom","media_content_id":clean(value,500)}
            await self.hass.services.async_call("media_player","play_media",data,blocking=True,context=context)
            return {"submitted":True}
        if action not in ACTION:raise ValueError("Unsupported action")
        service,field=ACTION[action];cap={"up":"step","down":"step","join":"group","unjoin":"group"}.get(action,action)
        if cap not in p["caps"]:raise ValueError("Player does not support this action")
        if action=="volume":
            v=number(value)
            if v is None or not 0<=v<=1:raise ValueError("Invalid volume")
            value=min(v,p["maximum"]/100)
            now=time.monotonic()
            if now-self.last_action.get(pid,0)<.07:raise ValueError("Volume commands too frequent")
            self.last_action[pid]=now
        elif action=="up" and p["maximum"]<100:
            raise ValueError("Use absolute volume for a configured maximum")
        elif action in ("mute","shuffle") and type(value) is not bool:raise ValueError("Invalid toggle")
        elif action=="repeat" and value not in ("off","one","all"):raise ValueError("Invalid repeat")
        elif action=="source" and value not in p["sources"]:raise ValueError("Invalid source")
        elif action=="seek":
            if number(value) is None or not 0<=value<=(p["duration"] or 0):raise ValueError("Invalid position")
        elif action=="join":
            inv=self.inventory()
            if not isinstance(value,list) or not value or any(x not in inv or x==pid or not inv[x]["visible"] or "group" not in inv[x]["caps"] or inv[x]["platform"]!=p["platform"] for x in value):raise ValueError("Invalid or incompatible group members")
            value=[inv[x]["entity"] for x in dict.fromkeys(value)]
        if not self.hass.services.has_service("media_player",service):raise ValueError("Service unavailable")
        await self.hass.services.async_call("media_player",service,{"entity_id":p["entity"],**({field:value} if field else {})},blocking=True,context=context)
        return {"submitted":True}
    async def group_volume(self,ids,target,mode,context,baseline=None,allow_main=False):
        inv=self.inventory()
        if not isinstance(ids,list) or len(ids)>200 or any(x not in inv or not inv[x]["visible"] for x in ids):raise ValueError("Invalid group")
        members={p["id"]:p for p in native_targets([inv[x] for x in dict.fromkeys(ids) if "volume" in inv[x]["caps"] and (inv[x]["mixer"] or allow_main)],"volume")}
        volumes={x:p["volume"] for x,p in members.items()}
        if baseline is not None:
            if not isinstance(baseline,dict) or set(baseline)!=set(ids) or any(type(v) not in (int,float) or not 0<=v<=1 for v in baseline.values()):raise ValueError("Invalid gesture baseline")
            volumes={x:baseline[x] for x,p in members.items() if p["volume"] is not None and p["mixer"]}
        values=group_volumes(volumes,target,mode,{x:p["maximum"]/100 for x,p in members.items()})
        results=await self.batch([(x,"volume",v) for x,v in values.items()],context)
        return [{**x,"target":values[x["id"]]} for x in results]+[{"id":x,"action":"volume","submitted":False} for x in ids if x not in values]
    async def batch(self,commands,context):
        result=[]
        for pid,action,value in commands:
            try:await self.command(pid,action,value,context);result.append({"id":pid,"action":action,"submitted":True})
            except Exception:result.append({"id":pid,"action":action,"submitted":False})
        return result
    async def group_command(self,gid,action,value,context):
        inventory=self.inventory()
        groups=self.grouping.resolve(self.settings["groups"],inventory,time.time())
        g=next((g for g in groups if g["id"]==gid and g["ready"]),None)
        if not g:raise ValueError("Group is no longer playing confirmed shared content. Open individual members.")
        members=[inventory[x] for x in g["members"]]
        if any(p.get("members") and not set(p["members"]).issubset(g["members"]) for p in members):raise ValueError("A native speaker group includes players outside this Crescendo Group. Control members individually.")
        if action=="volume":return await self.group_volume(g["members"],value,self.settings["group_mode"],context,allow_main=True)
        if action not in ("play","pause","mute","stop","next","previous"):raise ValueError("Group action not supported")
        eligible=native_targets([p for p in members if action in p["caps"]],action)
        if not eligible:raise ValueError("No eligible group members")
        return await self.batch([(p["id"],action,value) for p in eligible],context)
