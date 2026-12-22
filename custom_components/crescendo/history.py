"""Versioned local playback journal. All database calls must run off the event loop.

One owner per HA runtime; the engine is independent of Home Assistant and any UI.
Sessions use the union of observed playing intervals, not player-seconds.
"""
from __future__ import annotations
import csv
from contextlib import contextmanager
from copy import deepcopy
import hashlib
import io
import json
import sqlite3
import threading
import time
from pathlib import Path
from . import art_cache
from .model import same_track,inferred_pair,native_pair,position,clean,number,album_source
API_VERSION=1
SCHEMA_VERSION=1

class HistoryEngine:
    def __init__(self,path):
        self.path=Path(path)
        self.path.parent.mkdir(parents=True,exist_ok=True,mode=0o700)
        self.lock=threading.RLock()
        self.db=sqlite3.connect(self.path,check_same_thread=False,timeout=10)
        self.db.row_factory=sqlite3.Row
        self.db.execute("PRAGMA foreign_keys=ON")
        self.db.execute("PRAGMA journal_mode=WAL")
        self.db.execute("PRAGMA synchronous=FULL")
        v=self.db.execute("PRAGMA user_version").fetchone()[0]
        if v>SCHEMA_VERSION:
            self.db.close(); raise RuntimeError("History schema is newer than this engine")
        with self.db:
            self.db.executescript("""
            CREATE TABLE IF NOT EXISTS sessions(
             id INTEGER PRIMARY KEY, title TEXT NOT NULL, artist TEXT NOT NULL, album TEXT NOT NULL,
             media_type TEXT NOT NULL, media_id TEXT NOT NULL, source TEXT NOT NULL, artwork TEXT NOT NULL,
             started REAL NOT NULL, ended REAL, duration REAL, listened REAL NOT NULL DEFAULT 0,
             last_tick REAL NOT NULL, playing_count INTEGER NOT NULL DEFAULT 0,
             imported_key TEXT UNIQUE);
            CREATE TABLE IF NOT EXISTS participants (
             session_id INTEGER NOT NULL REFERENCES sessions(id) ON DELETE CASCADE, player TEXT NOT NULL,
             name TEXT NOT NULL, area TEXT NOT NULL, PRIMARY KEY(session_id,player));
            CREATE INDEX IF NOT EXISTS session_started ON sessions(started DESC);
            CREATE INDEX IF NOT EXISTS session_type ON sessions(media_type,started DESC);
            CREATE INDEX IF NOT EXISTS participant_player ON participants(player,session_id);
            CREATE TABLE IF NOT EXISTS observations(
             player TEXT PRIMARY KEY, session_id INTEGER NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
             snapshot TEXT NOT NULL, observed REAL NOT NULL);
            CREATE TABLE IF NOT EXISTS journal_consumers(name TEXT PRIMARY KEY);
            PRAGMA user_version=1;
            """)
            art_cache.install(self.db)
            # A crash/restart cannot establish continued listening during downtime.
            self.db.execute("UPDATE sessions SET ended=last_tick,playing_count=0 WHERE ended IS NULL")
            self.db.execute("DELETE FROM observations")
        try:self.path.chmod(0o600)
        except OSError:pass
        self.active={}
    @contextmanager
    def _transaction(self):
        with self.lock:
            before=deepcopy(self.active)
            try:
                with self.db:yield
            except BaseException:
                self.active=before
                raise
    def _advance(self,sid,now):
        self.db.execute("""UPDATE sessions SET listened=listened+
          CASE WHEN playing_count>0 THEN MAX(0,?-last_tick) ELSE 0 END,
          last_tick=MAX(last_tick,?) WHERE id=? AND ended IS NULL""",(now,now,sid))
    def _count(self,sid,now):
        count=sum(1 for s,p in self.active.values() if s==sid and p["state"]=="playing")
        total=sum(1 for s,p in self.active.values() if s==sid)
        self.db.execute("UPDATE sessions SET playing_count=?,ended=? WHERE id=?",(count,None if total else now,sid))
    def _detach(self,pid,now):
        if pid not in self.active:return
        sid,_=self.active[pid]
        self._advance(sid,now)
        del self.active[pid]
        self.db.execute("DELETE FROM observations WHERE player=?",(pid,))
        self._count(sid,now)
    @staticmethod
    def _repeat(old,p,now):
        # A near-end to near-start jump with repeat-one is credible repetition.
        # Unlabelled seeks are not new sessions.
        d=number(old.get("duration"))
        prev=position(old,now)
        pos=position(p,now)
        return bool(p.get("repeat")=="one" and d and prev is not None and pos is not None and prev>=d-3 and pos<=2 and old["state"]=="playing")
    def observe(self,p,now=None):
        now=time.time() if now is None else float(now)
        pid=p["id"]
        with self._transaction():
            old=self.active.get(pid)
            if old and now<old[1].get("observed",0):return old[0]
            if p["state"] not in ("playing","paused","buffering"):
                self._detach(pid,now);return None
            if not (p.get("title") or p.get("media_id")):
                if old:
                    # Preserve prior known metadata for a transient incomplete update.
                    p={**old[1],**{k:v for k,v in p.items() if v not in ("",None)}}
                else:return None
            # Same-player observations can be continued on identical sparse metadata.
            # Cross-player matching still requires stronger proof.
            same_local = old and (same_track(old[1],p) or (p.get("title") and p["title"]==old[1].get("title") and not (p.get("media_id") and old[1].get("media_id") and p["media_id"]!=old[1]["media_id"]) and not (p.get("artist") and old[1].get("artist") and p["artist"]!=old[1]["artist"])))
            if old and (not same_local or self._repeat(old[1],p,now)):
                self._detach(pid,now);old=None
            if old and p["state"]=="playing":
                # Native membership appearing after independent playback: retain already
                # observed independent time, consolidate at the observed join boundary.
                peers=[(sid,other) for oid,(sid,other) in self.active.items()
                       if oid!=pid and same_track(p,other) and native_pair(p,other)]
                if any(sid!=old[0] for sid,_ in peers):
                    self._detach(pid,now);old=None
                elif not peers and any(sid==old[0] and oid!=pid and other["state"]=="playing" and not inferred_pair(p,other,now)
                                       for oid,(sid,other) in self.active.items()):
                    # A formerly grouped participant is now independently playing.
                    if old[1].get("members") and not p.get("members"):
                        self._detach(pid,now);old=None
            if old:sid=old[0];self._advance(sid,now)
            else:
                sid=None
                if p["state"]=="playing":
                    for other_sid,other in self.active.values():
                        if same_track(other,p) and (native_pair(other,p) or inferred_pair(other,p,now)):
                            sid=other_sid;self._advance(sid,now);break
                if sid is None:
                    # Initial paused/buffering observations do not fabricate a play.
                    if p["state"]!="playing":return None
                    keys=("title","artist","album","media_type","media_id","source","artwork")
                    cur=self.db.execute("""INSERT INTO sessions(title,artist,album,media_type,media_id,source,artwork,
                        started,last_tick,duration) VALUES(?,?,?,?,?,?,?,?,?,?)""",
                        (*[p.get(k,"") for k in keys],now,now,p.get("duration")))
                    sid=cur.lastrowid
            # Fill missing metadata without overwriting known fields with empty values.
            for field in ("title","artist","album","media_id","source","artwork"):
                value=p.get(field)
                if value:self.db.execute(f"UPDATE sessions SET {field}=? WHERE id=? AND {field}=''",(value,sid))
            self.active[pid]=(sid,{**p,"observed":now})
            self.db.execute("INSERT OR REPLACE INTO observations VALUES(?,?,?,?)",(pid,sid,json.dumps(self.active[pid][1]),now))
            self.db.execute("INSERT OR REPLACE INTO participants VALUES(?,?,?,?)",(sid,pid,p.get("name",pid),p.get("area","")))
            self._count(sid,now)
            return sid
    def note_consumer(self,name):
        """Remember participating consumers across restarts to protect shared data."""
        with self.lock,self.db:
            self.db.execute("INSERT OR IGNORE INTO journal_consumers VALUES(?)",(name,))
            return self.db.execute("SELECT COUNT(*) FROM journal_consumers").fetchone()[0]>1
    def checkpoint(self,now=None):
        with self.lock,self.db:
            for sid in {s for s,_ in self.active.values()}:self._advance(sid,time.time() if now is None else now)
    def disconnect(self,pid,now=None):
        with self._transaction():self._detach(pid,time.time() if now is None else now)
    def players(self):
        """Return the latest recorded label for each historical registry identity."""
        with self.lock:
            return [dict(x) for x in self.db.execute(
                "SELECT player,name,area FROM participants WHERE (player,session_id) IN (SELECT player,MAX(session_id) FROM participants GROUP BY player) ORDER BY name COLLATE NOCASE,player")]
    def query(self,search="",start=None,end=None,player=None,media_type=None,limit=100,offset=0):
        clauses=[];args=[]
        if search:
            clauses.append("(instr(lower(title),lower(?))>0 OR instr(lower(artist),lower(?))>0 OR instr(lower(album),lower(?))>0)")
            args.extend([search]*3)
        if start is not None:clauses.append("started>=?");args.append(start)
        if end is not None:clauses.append("started<?");args.append(end)
        if player:clauses.append("EXISTS(SELECT 1 FROM participants p WHERE p.session_id=s.id AND p.player=?)");args.append(player)
        if media_type:clauses.append("media_type=?");args.append(media_type)
        where=" WHERE "+" AND ".join(clauses) if clauses else ""
        with self.lock:
            rows=self.db.execute("SELECT * FROM sessions s"+where+" ORDER BY started DESC,id DESC LIMIT ? OFFSET ?",(*args,min(max(1,int(limit)),500),max(0,int(offset)))).fetchall()
            result=[]
            for row in rows:
                item=dict(row);item["album"],item["source"]=album_source(item["album"],item["source"]);item["players"]=[dict(x) for x in self.db.execute("SELECT player,name,area FROM participants WHERE session_id=? ORDER BY player",(row["id"],))]
                item.pop("imported_key",None);item["artwork_cached"]=bool(self.db.execute("SELECT 1 FROM session_artwork WHERE session_id=?",(row["id"],)).fetchone())
                result.append(item)
            return result
    def export_csv(self,**filters):
        out=io.StringIO();fields=["id","title","artist","album","media_type","source","started","ended","listened","players"]
        writer=csv.DictWriter(out,fields,extrasaction="ignore");writer.writeheader()
        offset=0
        with self.lock:
            while True:
                rows=self.query(**{k:v for k,v in filters.items() if k not in ("limit","offset")},limit=500,offset=offset)
                for x in rows:
                    x["players"]="; ".join(p["name"] for p in x["players"])
                    # Neutralize spreadsheet formula prefixes in metadata.
                    for k in ("title","artist","album","source","players","media_type"):
                        if isinstance(x[k],str) and x[k].lstrip().startswith(("=","+","-","@","\t","\r")):x[k]="'"+x[k]
                    writer.writerow(x)
                if len(rows)<500:break
                offset+=500
        return out.getvalue()
    def prune(self,days,now=None):
        cutoff=(time.time() if now is None else now)-int(days)*86400
        with self.lock,self.db:
            count=self.db.execute("DELETE FROM sessions WHERE ended IS NOT NULL AND ended<?",(cutoff,)).rowcount;art_cache.trim(self.db);return count
    def delete(self,sid):
        with self.lock,self.db:
            # An active session remains collectible; deleting it is not silently reverted.
            if any(s==sid for s,_ in self.active.values()):raise ValueError("End playback before deleting this active session.")
            count=self.db.execute("DELETE FROM sessions WHERE id=?",(sid,)).rowcount;art_cache.trim(self.db);return count
    def clear(self):
        with self._transaction():
            self.db.execute("DELETE FROM sessions");art_cache.trim(self.db)
            self.active.clear()
    def import_legacy(self,rows):
        """Idempotently import metadata only; unknown listening length remains zero/unknown."""
        from .model import timestamp
        if not isinstance(rows,list) or len(rows)>100000:raise ValueError("Invalid legacy export")
        inserted=0
        with self.lock,self.db:
            for r in rows:
                if not isinstance(r,dict):continue
                title=clean(r.get("media_title"));t=timestamp(r.get("timestamp"))
                if not title or t is None:continue
                artist=clean(r.get("artist"));name=clean(r.get("echo_used")) or "Legacy player"
                key=hashlib.sha256(json.dumps([title,artist,t,name],ensure_ascii=False).encode()).hexdigest()
                cur=self.db.execute("""INSERT OR IGNORE INTO sessions(title,artist,album,media_type,media_id,source,artwork,started,ended,last_tick,imported_key)
                  VALUES(?,?,?,?,?,?,?,?,?,?,?)""",(title,artist,"","music","","Legacy import","",t,t,t,key))
                if cur.rowcount:
                    self.db.execute("INSERT INTO participants VALUES(?,?,?,?)",(cur.lastrowid,"legacy:"+hashlib.sha256(name.encode()).hexdigest(),name,""))
                    inserted+=1
        return inserted
    def backup(self,dest):
        with self.lock:
            with sqlite3.connect(dest) as copy:self.db.backup(copy)
            Path(dest).chmod(0o600)
    def close(self,now=None):
        with self._transaction():
            for pid in list(self.active):self._detach(pid,time.time() if now is None else now)
        self.db.close()

RUNTIME_KEY="upshaw_media_history_v1"

class SharedOwner:
    """Reference-counted consumer contract; callers serialize acquire/release on HA loop.
    The owner of event subscription must be shared too; factory provides that runtime."""
    def __init__(self,engine):
        self.engine=engine
        self.clients=set()
    def acquire(self,client,version=API_VERSION):
        if version!=API_VERSION:raise ValueError("Incompatible history API")
        self.clients.add(client);return self.engine
    def release(self,client):
        self.clients.discard(client);return not self.clients
