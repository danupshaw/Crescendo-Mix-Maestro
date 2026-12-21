"""Shared HA journal owner; independently reusable by a second integration.

Use acquire_owner/release_owner with the same API version and runtime key.
Do not open the database independently or take over another consumer's listener.
"""
from __future__ import annotations
import asyncio,logging,time
from datetime import timedelta
from homeassistant.core import callback
from homeassistant.helpers.event import async_track_time_interval
from . import art_cache
from .history import HistoryEngine,SharedOwner,RUNTIME_KEY,API_VERSION
_LOGGER=logging.getLogger(__name__)

class MediaJournalOwner(SharedOwner):
    """Shared HA event subscription; each consumer registers independent selection.
    Future consumers must use this registry contract rather than open the database."""
    def __init__(self,hass,engine):
        super().__init__(engine)
        self.hass=hass;self.shared=False;self.sources={};self.retention_days={};self.lock=asyncio.Lock();self.queue=asyncio.Queue()
        self.art_tasks=set();self.art_seen=set();self.worker=hass.async_create_background_task(self.run(), "crescendo history writer")
        self.timer=async_track_time_interval(hass,self.checkpoint,timedelta(seconds=30))
        self.unsub=hass.bus.async_listen("state_changed",self.state_changed)
        self.registry=hass.bus.async_listen("entity_registry_updated",self.registry_changed)
    def register(self,name,resolver,version=API_VERSION,retention=365):
        if name in self.sources:raise ValueError("History consumer already registered")
        self.acquire(name,version);self.sources[name]=resolver;self.retention_days[name]=retention
        if len(self.sources)>1:self.shared=True
    async def prune(self,name,days):
        if name not in self.sources:raise ValueError("Unknown history consumer")
        self.retention_days[name]=days
        # Retention cannot be shortened by a second independently installed app.
        if self.shared:return 0
        return await self.hass.async_add_executor_job(self.engine.prune,days)
    @callback
    def state_changed(self,event):
        eid=event.data.get("entity_id","")
        if not eid.startswith("media_player."):return
        old,new=event.data.get("old_state"),event.data.get("new_state")
        if old and new and old.attributes.get("group_members")!=new.attributes.get("group_members"):
            self.reconcile()
        else:self.enqueue_entity(eid,event.time_fired.timestamp())
    @callback
    def registry_changed(self,event):
        # resolve settings from current registry on next event; close removed identity
        self.reconcile()
    @callback
    def reconcile(self):
        ids={}
        for resolver in self.sources.values():
            try:ids.update(resolver(None))
            except Exception:
                _LOGGER.exception("History consumer inventory was unavailable");return
        self.queue.put_nowait(("reconcile",ids,time.time()))
    @callback
    def enqueue_entity(self,eid,when):
        for resolver in self.sources.values():
            try:p=resolver(eid)
            except Exception:
                _LOGGER.exception("History consumer observation failed");continue
            if p:
                self.queue.put_nowait(("observe",p,when));return
    async def checkpoint(self,now):
        self.queue.put_nowait(("tick",None,now.timestamp()))
    async def run(self):
        while True:
            kind,value,when=await self.queue.get()
            try:
                if kind=="stop":return
                async with self.lock:
                    if kind=="observe":
                        sid=await self.hass.async_add_executor_job(self.engine.observe,value,when)
                        self.capture(sid,value)
                    elif kind=="tick":await self.hass.async_add_executor_job(self.engine.checkpoint,when)
                    elif kind=="reconcile":
                        def reconcile():
                            for pid in list(self.engine.active):
                                if pid not in value:self.engine.disconnect(pid,when)
                            return [(self.engine.observe(p,when),p) for p in value.values()]
                        for sid,p in await self.hass.async_add_executor_job(reconcile):self.capture(sid,p)
            except Exception:
                _LOGGER.exception("Playback journal operation failed")
            finally:self.queue.task_done()
    def capture(self,sid,p):
        if not sid or not p.get("artwork") or sid in self.art_seen or len(self.art_tasks)>=2:return
        self.art_seen.add(sid)
        if len(self.art_seen)>4096:self.art_seen.pop()
        async def fetch():
            try:
                from homeassistant.components.media_player.const import DATA_COMPONENT
                component=self.hass.data.get(DATA_COMPONENT)
                entity=component.get_entity(p["entity"]) if component else None
                if not entity:return
                def matches():
                    from .model import metadata,history_art
                    state=self.hass.states.get(p["entity"])
                    if not state:return False
                    m=metadata(state.attributes)
                    return all(m[k]==p[k] for k in ("media_id","title","artist")) and history_art(state.attributes.get("entity_picture"))==p["artwork"]
                if not matches():return
                data,_=await asyncio.wait_for(entity.async_get_media_image(),8)
                if not matches() or not data:return
                await self.hass.async_add_executor_job(art_cache.put,self.engine,sid,tuple(p[k] for k in ("media_id","title","artist")),data)
            except Exception:pass
        task=self.hass.async_create_background_task(fetch(),"crescendo artwork thumbnail")
        self.art_tasks.add(task);task.add_done_callback(self.art_tasks.discard)
    async def detach(self,name):
        self.sources.pop(name,None);self.retention_days.pop(name,None)
        if not self.release(name):
            self.reconcile();return
        self.unsub();self.registry();self.timer()
        self.queue.put_nowait(("stop",None,time.time()))
        await self.worker
        if self.art_tasks:await asyncio.gather(*self.art_tasks,return_exceptions=True)
        async with self.lock:await self.hass.async_add_executor_job(self.engine.close)
        if self.hass.data.get(RUNTIME_KEY) is self:self.hass.data.pop(RUNTIME_KEY,None)

async def acquire_owner(hass,name,resolver,version=API_VERSION,retention=365):
    """Atomic discovery or creation independent of consumer install order."""
    if version!=API_VERSION:raise ValueError("Incompatible history API")
    lock=hass.data.setdefault(RUNTIME_KEY+"_lock",asyncio.Lock())
    async with lock:
        owner=hass.data.get(RUNTIME_KEY)
        if owner is None:
            engine=await hass.async_add_executor_job(HistoryEngine,hass.config.path(".storage","upshaw_media_history.sqlite3"))
            try:owner=MediaJournalOwner(hass,engine)
            except Exception:
                await hass.async_add_executor_job(engine.close)
                raise
            hass.data[RUNTIME_KEY]=owner
        owner.shared=await hass.async_add_executor_job(owner.engine.note_consumer,name)
        owner.register(name,resolver,version,retention)
        owner.reconcile()
        return owner

async def release_owner(hass,name,owner):
    lock=hass.data.setdefault(RUNTIME_KEY+"_lock",asyncio.Lock())
    async with lock:
        if hass.data.get(RUNTIME_KEY) is owner:await owner.detach(name)
