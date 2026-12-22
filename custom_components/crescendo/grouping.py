"""Conservative configured group resolution; never creates native groups."""
from itertools import combinations
from .model import same_track, position, number, native_pair

def matches(a,b,now):
    if not same_track(a,b):return False
    if a.get("source") and b.get("source") and a["source"].casefold()!=b["source"].casefold():return False
    strong=bool(a.get("media_id") and a["media_id"]==b.get("media_id"))
    metadata=bool(a.get("title") and a.get("artist") and a.get("album") and b.get("title") and b.get("artist") and b.get("album"))
    if not (strong or metadata):return False
    if not strong and not (a.get("source") and b.get("source")):return False
    d1,d2=number(a.get("duration")),number(b.get("duration"))
    if d1 is not None and d2 is not None and abs(d1-d2)>3:return False
    x,y=position(a,now),position(b,now)
    if x is not None and y is not None and abs(x-y)>12:return False
    return True

def group_members(group,inventory):
    return [inventory[i] for i in group["members"] if i in inventory and inventory[i]["visible"] and inventory[i].get("main",True)]

def signature(p):
    return tuple(str(p.get(k) or "").casefold() for k in ("media_id","title","artist","album","source"))

class Consolidation:
    """Stable configuration order wins overlap; a short transition is display-only."""
    def __init__(self):self.confirmed={};self.candidates={}
    def resolve(self,groups,inventory,now):
        used=set();out=[]
        for g in groups:
            gid=g["id"];members=group_members(g,inventory);ids=tuple(g["members"])
            if not g.get("main",True) or len(members)!=len(ids) or len(ids)<2 or used.intersection(ids):
                self.confirmed.pop(gid,None);self.candidates.pop(gid,None);continue
            states={p["state"] for p in members};first=members[0]
            matching=all(matches(a,b,now) for a,b in combinations(members,2))
            key=tuple(signature(p) for p in members)
            prior=self.confirmed.get(gid)
            if matching and states=={"playing"}:
                if prior and prior[0]==ids and prior[1]==key:
                    self.confirmed[gid]=(ids,key,now);ready=True
                else:
                    candidate=self.candidates.get(gid)
                    if not candidate or candidate[:2]!=(ids,key):self.candidates[gid]=(ids,key,now)
                    ready=now-self.candidates[gid][2]>=1.25
                    if ready:self.confirmed[gid]=(ids,key,now)
            elif matching and states=={"paused"} and prior and prior[:2]==(ids,key):ready=True
            else:
                ready=False;self.candidates.pop(gid,None)
            # Hold only brief playing→playing metadata transitions. Commands are
            # explicitly disabled during this period. Idle/mixed/unavailable dissolve.
            transition=not ready and states=={"playing"} and prior and prior[0]==ids and now-prior[2]<2.5
            if ready or transition:
                used.update(ids);out.append({"id":gid,"members":list(ids),"ready":bool(ready)})
            elif not matching or states!={"playing"}:self.confirmed.pop(gid,None)
        valid={g["id"] for g in groups}
        for store in (self.confirmed,self.candidates):
            for k in set(store)-valid:store.pop(k,None)
        return out

def native_targets(players,action):
    """Suppress duplicate transport for native linked players; preserve physical
    member volume/mute. Skip aggregate entities when all of their physical
    members are already present. No inferred metadata-based command routing."""
    by_id={p["id"]:p for p in players};out=[]
    for p in players:
        # A virtual aggregate has a member list that does not include itself.
        mem=set(p.get("members",[]))
        if mem and p["id"] not in mem and mem.issubset(by_id):continue
        if action in ("play","pause","stop","previous","next"):
            if mem and not mem.issubset(by_id):continue
            linked=[q for q in players if q is not p and native_pair(p,q)]
            # Prefer the native leader explicitly listed by the integration.
            # When a visible selection excludes the leader, do not target it.
            leaders={q.get("members",[])[0] for q in [p,*linked] if q.get("members")}
            eligible=[q for q in [p,*linked] if q["id"] in leaders]
            if eligible and p["id"]!=min(q["id"] for q in eligible):continue
            if not eligible and any(q in out for q in linked):continue
        out.append(p)
    return out
