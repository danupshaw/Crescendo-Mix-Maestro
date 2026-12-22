"""Non-destructive, idempotent 0.1/0.2 → 0.3 settings migration."""
from copy import deepcopy
from uuid import NAMESPACE_URL, uuid5
from .nav_host import defaults as navigation_defaults

def category_id(name):
    return str(uuid5(NAMESPACE_URL,"crescendo:category:"+name.casefold()))

MODES={"classic","gradient","artwork","blur"}
def migrate(value):
    result=deepcopy(value)
    def appearance(p):
        mode=p.get("card_appearance",p.get("background"))
        if mode in MODES:p["card_appearance"]=mode
        elif any(p.get(k)=="artwork" for k in ("accent","border","glow")):p["card_appearance"]="gradient"
        for k in ("background","accent","border","glow"):p.pop(k,None)
    appearance(result)
    result.pop("dashboard_path",None)
    result.pop("fallback",None)
    for p in result.get("players",{}).values():
        appearance(p)
        if p.get("visible"):
            p.setdefault("main",True);p.setdefault("mixer",True)
    if "categories" not in result:
        # Stable identities, deterministic migration including un-enrolled preferences.
        names=["Music","TV"]
        names.extend(p["category"].strip() for p in result.get("players",{}).values()
                     if isinstance(p.get("category"),str) and p["category"].strip())
        lookup={}
        for name in names:
            lookup.setdefault(name.casefold(), {"id":category_id(name), "name":name})
        result["categories"]=list(lookup.values())
        for p in result.get("players",{}).values():
            name=p.pop("category",None)
            if isinstance(name,str) and name.strip():
                p["categories"]=[lookup[name.strip().casefold()]["id"]]
    if "groups" not in result:
        result["groups"]=[{"id":r["id"],"name":r["name"],"members":list(r.get("members",{})),"main":True,"mixer":True}
                          for r in result.get("presets",[]) if isinstance(r,dict) and r.get("id") and r.get("name")]
    # Preserve inactive legacy configuration for recovery/export only.
    result.setdefault("presets",[]);result.setdefault("systems",[])
    result.setdefault("navigation",navigation_defaults())
    return result

def appearance_tokens(mode):
    return {"background":mode,**{k:"fixed" if mode=="classic" else "artwork" for k in ("accent","border","glow")}}
