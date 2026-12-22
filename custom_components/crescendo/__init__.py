"""Crescendo Home Assistant integration."""
from pathlib import Path
import json
import logging
from homeassistant.components import frontend,panel_custom,websocket_api
from homeassistant.components.http import StaticPathConfig
from homeassistant.core import Context
from homeassistant.exceptions import HomeAssistantError
from homeassistant.components.websocket_api.messages import BASE_COMMAND_MESSAGE_SCHEMA
# HA's native schema validator changed after 2025.12; match the running Core.
if type(BASE_COMMAND_MESSAGE_SCHEMA).__module__.startswith('probatio'):
    import probatio as vol
else:
    import voluptuous as vol
from .runtime import Runtime
DOMAIN="crescendo"
PANEL="crescendo"
STATIC="/crescendo_static"
_LOGGER=logging.getLogger(__name__)

async def async_setup(hass,config):
    data=hass.data.setdefault(DOMAIN,{"static":False,"ws":False})
    if not data["ws"]:
        websocket_api.async_register_command(hass,request)
        websocket_api.async_register_command(hass,subscribe)
        data["ws"]=True
    return True

async def async_setup_entry(hass,entry):
    data=hass.data[DOMAIN]
    root=Path(__file__).parent
    version=await hass.async_add_executor_job(lambda:json.loads((root/"manifest.json").read_text())["version"])
    if not data["static"]:
        await hass.http.async_register_static_paths([StaticPathConfig(STATIC,str(root/"frontend"),cache_headers=False)])
        data["static"]=True
    runtime=Runtime(hass,entry)
    data["runtime"]=runtime;data["version"]=version
    try:
        await runtime.start()
        runtime.legacy_dashboard=await legacy_dashboard(hass)
        await panel_custom.async_register_panel(hass=hass,frontend_url_path=PANEL,
          webcomponent_name="crescendo-panel",module_url=f"{STATIC}/crescendo.js?v={version}",
          sidebar_title=None if runtime.legacy_dashboard else "Crescendo",sidebar_icon="mdi:music-clef-treble",require_admin=True,embed_iframe=False)
    except Exception:
        _LOGGER.exception("Could not set up Crescendo")
        if hasattr(runtime,"owner"):await runtime.stop()
        data.pop("runtime",None)
        raise
    return True

async def legacy_dashboard(hass):
    """Recognize only the exact old generated dashboard; never create or delete it."""
    try:
        from homeassistant.components.lovelace import LOVELACE_DATA
        dashboard=hass.data[LOVELACE_DATA].dashboards.get("crescendo-media")
        if not dashboard or not dashboard.config or not dashboard.config.get("show_in_sidebar"):return None
        if dashboard.config.get("title") not in ("Crescendo Media","Crescendo"):return None
        content=await dashboard.async_load(False)
        views=content.get("views",[])
        expected=[{"title":v.title(),"path":v,"type":"panel","cards":[{"type":"custom:crescendo-view","view":v}]} for v in ("players","mixer","history","settings","credits")]
        if views==expected:return dashboard.config.get("id")
    except Exception:
        _LOGGER.debug("Legacy dashboard unavailable",exc_info=True)
    return None

async def async_unload_entry(hass,entry):
    data=hass.data[DOMAIN]
    runtime=data.pop("runtime",None)
    if runtime:await runtime.stop()
    frontend.async_remove_panel(hass,PANEL)
    return True

def runtime(hass,connection,msg):
    if not connection.user.is_admin:
        connection.send_error(msg["id"],"unauthorized","Administrator access required");return None
    r=hass.data.get(DOMAIN,{}).get("runtime")
    if not r:connection.send_error(msg["id"],"not_loaded","Crescendo is not loaded")
    return r

@websocket_api.websocket_command({vol.Required("type"):"crescendo/subscribe"})
@websocket_api.async_response
async def subscribe(hass,connection,msg):
    r=runtime(hass,connection,msg)
    if not r:return
    def emit():connection.send_event(msg["id"],{"changed":True})
    r.listeners.add(emit)
    connection.subscriptions[msg["id"]]=lambda:r.listeners.discard(emit)
    connection.send_result(msg["id"])

@websocket_api.websocket_command({vol.Required("type"):"crescendo/request",vol.Required("op"):str,vol.Optional("payload",default={}):dict})
@websocket_api.async_response
async def request(hass,connection,msg):
    r=runtime(hass,connection,msg)
    if not r:return
    p=msg["payload"];op=msg["op"];context=Context(user_id=connection.user.id)
    try:
        if op=="snapshot":
            result={**r.snapshot(),"version":hass.data[DOMAIN]["version"],"legacy_dashboard":getattr(r,"legacy_dashboard",None)}
        elif op=="pin":result=await r.pin(p["id"],p["pinned"])
        elif op=="refresh_volume":result=await r.refresh_volume(p["ids"],context,p.get("manual") is True)
        elif op=="history_players":result=await hass.async_add_executor_job(r.owner.engine.players)
        elif op=="history_art":
            from .art_cache import get
            result=await hass.async_add_executor_job(get,r.owner.engine,int(p["id"]))
        elif op=="save":result=await r.save(p["settings"],p["revision"])
        elif op=="command":result=await r.command(p["id"],p["action"],p.get("value"),context)
        elif op=="group_volume":result=await r.group_volume(p["ids"],p["volume"],p["mode"],context,p.get("baseline"))
        elif op=="mute_all":
            inv=r.inventory();ids=p["ids"];mute=p["mute"]
            if not isinstance(ids,list) or len(ids)>200 or type(mute)is not bool or any(x not in inv or not inv[x]["visible"] for x in ids):raise ValueError("Invalid mixer selection")
            from .grouping import native_targets
            result=await r.batch([(q["id"],"mute",mute) for q in native_targets([inv[x] for x in dict.fromkeys(ids) if inv[x]["mixer"] and "mute" in inv[x]["caps"]],"mute")],context)
        elif op=="group_command":result=await r.group_command(p["id"],p["action"],p.get("value"),context)
        elif op=="nav_validate":
            from .nav_host import parse_card
            result=await hass.async_add_executor_job(parse_card,p.get("yaml",""))
        elif op=="backup":result=await r.backup(p.get("kind","settings"),p.get("payload"))
        elif op=="get_backup":
            result=next((b for b in r.backups if b["id"]==p["id"]),None)
            if not result:raise ValueError("Backup not found")
        elif op=="restore":
            b=next((b for b in r.backups if b["id"]==p["id"] and b["kind"]=="settings"),None)
            if not b:raise ValueError("Settings backup not found")
            await r.backup("settings",None);result=await r.save(b["payload"],p["revision"])
        elif op in ("history","export"):
            filters={k:p[k] for k in ("search","start","end","player","media_type","limit","offset") if k in p}
            if any(k in filters and not isinstance(filters[k],str) for k in ("search","player","media_type")):raise ValueError("Invalid history filter")
            if any(k in filters and (type(filters[k]) not in (float,int)) for k in ("start","end","limit","offset")):raise ValueError("Invalid history range")
            from functools import partial
            fn=r.owner.engine.query if op=="history" else r.owner.engine.export_csv
            result=await hass.async_add_executor_job(partial(fn,**filters))
        elif op in ("delete_history","clear_history"):
            if p.get("confirm") is not True:raise ValueError("Confirmation required")
            if r.owner.shared:raise ValueError("Shared history deletion requires all consumers to agree")
            if op=="delete_history":result=await hass.async_add_executor_job(r.owner.engine.delete,int(p["id"]))
            else:await hass.async_add_executor_job(r.owner.engine.clear);result=True
        elif op=="replay":
            inv=r.inventory();player=inv.get(p["player"])
            if not player or not player["visible"] or "replay" not in player["caps"]:raise ValueError("Replay unavailable")
            # Retrieve exact stored media identity, not a query or arbitrary URL.
            engine=r.owner.engine
            def lookup():
                with engine.lock:
                    row=engine.db.execute("SELECT media_id,media_type FROM sessions WHERE id=?",(int(p["id"]),)).fetchone()
                    seen=engine.db.execute("SELECT 1 FROM participants WHERE session_id=? AND player=?",(int(p["id"]),player["id"])).fetchone()
                    return dict(row) if row and seen else None
            row=await hass.async_add_executor_job(lookup)
            if not row or not row["media_id"] or row["media_type"] in ("unknown","custom"):raise ValueError("Replay is not supported for this record and player")
            await hass.services.async_call("media_player","play_media",{"entity_id":player["entity"],"media_content_id":row["media_id"],"media_content_type":row["media_type"]},blocking=True,context=context)
            result={"submitted":True}
        elif op in ("queue","queue_edit","favorites"):
            player=r.inventory().get(p["id"])
            if not player or not player["visible"] or player["state"] in ("unavailable","unknown"):raise ValueError("Player unavailable")
            if op=="queue":result=await r.media.queue(player,context,p.get("offset",0))
            elif op=="queue_edit":result=await r.media.edit(player,p,context)
            else:result=await r.media.favorites(player,p["kind"],context,p.get("offset",0))
        elif op=="lyrics_override":result=await r.lyrics_override(p["id"],p["sensor"])
        elif op=="lyrics":
            player=r.inventory().get(p["id"])
            if not player or not player["visible"]:raise ValueError("Player unavailable")
            target,association=await r.resolve_lyrics(player)
            if not target:result={"status":association}
            elif not player["artist"] or not player["title"]:result={"status":"no_media","association":association}
            else:
                def matching():
                    state=hass.states.get(target.entity_id);attrs=state.attributes if state else {}
                    return attrs.get("media_lyrics") if attrs.get("media_artist")==player["artist"] and attrs.get("media_title")==player["title"] else None
                lyrics=matching()
                if not lyrics:
                    await hass.services.async_call("genius_lyrics","search_lyrics",{"entity_id":target.entity_id,"media_artist":player["artist"],"media_title":player["title"]},blocking=True,context=context)
                    lyrics=matching()
                result={"status":"available" if lyrics else "unavailable","lyrics":lyrics or "","association":association}
        elif op=="lyrics_sensors":
            from homeassistant.helpers import entity_registry as er
            result=[{"id":e.id,"name":e.name or e.original_name or e.entity_id} for e in er.async_get(hass).entities.values() if e.platform=="genius_lyrics" and e.entity_id.startswith("sensor.") and not e.disabled_by]
        else:raise ValueError("Unknown Crescendo request")
        connection.send_result(msg["id"],result)
    except (ValueError,KeyError,TypeError,HomeAssistantError) as err:
        connection.send_error(msg["id"],"invalid_request",str(err)[:300])
    except Exception:
        _LOGGER.exception("Crescendo request failed (%s)",op)
        connection.send_error(msg["id"],"failed","Request failed; check Home Assistant logs")
