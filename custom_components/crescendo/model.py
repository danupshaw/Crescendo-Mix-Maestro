"""Portable, deterministic media-player logic (no Home Assistant dependency)."""
from __future__ import annotations
from math import isfinite
from datetime import datetime, timezone
from urllib.parse import urlsplit
import re

ACTIVE = {"playing", "paused", "buffering"}
FEATURE = dict(pause=1, seek=2, volume=4, mute=8, previous=16, next=32, on=128,
               off=256, replay=512, step=1024, source=2048, stop=4096, play=16384,
               shuffle=32768, repeat=262144, group=524288)

def clean(value, limit=500):
    return value.strip()[:limit] if isinstance(value,str) else ""

def number(value, default=None):
    if isinstance(value,bool) or not isinstance(value,(float,int)) or not isfinite(value):
        return default
    return float(value)

def timestamp(value):
    try:
        return datetime.fromisoformat(value.replace("Z","+00:00")).timestamp()
    except (ValueError, TypeError, AttributeError, OverflowError):
        return None

def safe_art(value):
    value=clean(value,2048)
    if not value or any(c.isspace() or ord(c)<32 for c in value): return ""
    # Only already-proxied HA artwork or HTTPS URLs. No server fetches, no tokens in history.
    if value.startswith("/api/media_player_proxy/") and not value.startswith("//"): return value
    try:
        p=urlsplit(value)
        if p.scheme=="https" and p.hostname and not p.username and not p.password: return value
    except ValueError: pass
    return ""

def history_art(value):
    # Signed URLs and query tokens are intentionally not written to history.
    return safe_art(value).split("?")[0].split("#")[0]

STREAMING_PROVIDERS={"apple music","spotify","amazon music","amazon music unlimited","pandora","tunein","iheartradio","youtube music","tidal","deezer","audible"}
def album_source(album,source):
    """Separate known service labels without fabricating unknown album metadata."""
    album=clean(album);source=clean(source)
    if album.casefold() in STREAMING_PROVIDERS:
        if source.casefold() not in STREAMING_PROVIDERS:source=album
        album=""
    elif album and album.casefold()==source.casefold():
        album=""
    return album,source

def metadata(attrs):
    album,source=album_source(attrs.get("media_album_name"),attrs.get("source") or attrs.get("app_name"))
    return dict(title=clean(attrs.get("media_title") or attrs.get("media_series_title") or attrs.get("media_channel")),
                artist=clean(attrs.get("media_artist")), album=album,
                media_type=clean(attrs.get("media_content_type")) or "unknown",
                media_id=clean(attrs.get("media_content_id"),2048),
                source=source,
                artwork=history_art(attrs.get("entity_picture")), duration=number(attrs.get("media_duration")))

def track_key(m):
    # Provider-sensitive IDs are preferable. Do not equate generic sources with IDs
    # when stronger title/artist metadata identifies different items.
    return (m["media_type"].casefold(), m["media_id"], m["title"].casefold(),m["artist"].casefold(),m["album"].casefold())

def same_track(a,b):
    if a["media_type"]!="unknown" and b["media_type"]!="unknown" and a["media_type"]!=b["media_type"]: return False
    if a["media_id"] and b["media_id"] and a["media_id"]!=b["media_id"]: return False
    for k in ("title","artist","album"):
        if a[k] and b[k] and a[k].casefold()!=b[k].casefold(): return False
    return bool((a["media_id"] and a["media_id"]==b["media_id"]) or
                (a["title"] and a["title"].casefold()==b["title"].casefold() and
                 a["artist"] and a["artist"].casefold()==b["artist"].casefold()))

def position(p, now):
    pos=number(p.get("position"))
    updated=number(p.get("position_at"))
    if pos is None: return None
    if updated is not None and p.get("state")=="playing": pos+=max(0,now-updated)
    duration=number(p.get("duration"))
    return max(0,min(pos,duration)) if duration is not None else max(0,pos)

def inferred_pair(a,b,now):
    """Only strong media identity AND duration AND synchronized position.
    An identical title alone, even on native metadata-poor devices, never matches."""
    if a["state"]!="playing" or b["state"]!="playing": return False
    if not same_track(a,b): return False
    if not a.get("media_id") or a["media_id"]!=b.get("media_id"): return False
    if not a.get("source") or a["source"]!=b.get("source"): return False
    d1,d2=number(a.get("duration")),number(b.get("duration"))
    if d1 is None or d2 is None or abs(d1-d2)>2: return False
    if number(a.get("position_at")) is None or number(b.get("position_at")) is None: return False
    x,y=position(a,now),position(b,now)
    return x is not None and y is not None and abs(x-y)<=2

def native_pair(a,b):
    return (a["id"] in b.get("members",[]) or b["id"] in a.get("members",[]) or
            bool(set(a.get("members",[])) & set(b.get("members",[]))))

def groups(players, now):
    """Stable complete-link clustering; no chain bridging unrelated players."""
    clusters=[]
    for p in players:
        for cluster in clusters:
            if p["state"] in ACTIVE and all(q["state"] in ACTIVE and (native_pair(p,q) or inferred_pair(p,q,now)) for q in cluster):
                cluster.append(p); break
        else: clusters.append([p])
    return clusters

def group_volumes(volumes, target, mode="relative", limits=None):
    """Group master is the arithmetic mean. Relative changes use equal deltas."""
    if mode not in ("relative","proportional","equal"): raise ValueError("Unknown group volume mode")
    limits=limits or {}
    target=number(target)
    if target is None or not 0<=target<=1: raise ValueError("Invalid volume")
    valid={k:float(v) for k,v in volumes.items() if number(v) is not None and 0<=v<=1}
    mean=sum(valid.values())/len(valid) if valid else 0
    result={}
    for k,v in valid.items():
        if mode=="relative": value=v+target-mean
        elif mode=="proportional": value=v*target/mean if mean>0 else target
        else: value=target
        result[k]=round(max(0,min(number(limits.get(k),1),value,1)),4)
    return result

def echo_capable(platform,model,model_id,features):
    model=clean(model).casefold()
    return platform=="alexa_media" and bool(features & FEATURE["replay"]) and (
        bool(re.search(r"\becho\b",model)) and not any(x in model for x in ("group","multi-room","stereo pair","app","web","mobile","phone"))
        and model_id!="A3C9PE6TNYLTCH")

def caps(attrs, state):
    f=int(number(attrs.get("supported_features"),0))
    if state in ("unavailable","unknown"): return []
    result=[k for k,flag in FEATURE.items() if f & flag]
    if attrs.get("volume_fixed") is True or attrs.get("fixed_volume") is True:
        result=[k for k in result if k not in ("volume","step")]
    return result


def reported_volume(attrs):
    value=number(attrs.get("volume_level"))
    return value if value is not None and 0<=value<=1 else None

def volume_status(attrs,state,fixed=False):
    if state in ("unavailable","unknown"):return "unavailable"
    if fixed or attrs.get("volume_fixed") is True or attrs.get("fixed_volume") is True:return "fixed"
    c=caps(attrs,state)
    if "volume" in c:return "known" if reported_volume(attrs) is not None else "unknown"
    return "step" if "step" in c else "unsupported"
