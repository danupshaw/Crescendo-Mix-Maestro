"""Non-destructive, idempotent 0.1/0.2 → 0.3 settings migration."""
from copy import deepcopy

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
    return result

def appearance_tokens(mode):
    return {"background":mode,**{k:"fixed" if mode=="classic" else "artwork" for k in ("accent","border","glow")}}
