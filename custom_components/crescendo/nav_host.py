"""Portable, bounded navigation-card configuration validation.

Only allow installed navigation components with an explicit adapter contract.
The host never loads arbitrary module URLs or evaluates supplied JavaScript.
"""
import json
import yaml
from yaml.tokens import AliasToken,AnchorToken,TagToken
VERSION=1
ALLOWED={"custom:floating-nav-bar"}
def defaults():
    return {"version":VERSION,**{k:{"enabled":False,"clearance":False,"mobile":0,"desktop":0,"yaml":""} for k in ("top","bottom")}}

def parse_card(source):
    if not isinstance(source,str) or not source.strip() or len(source)>32000:raise ValueError("Enter navigation card YAML (up to 32 KB)")
    try:
        if any(isinstance(t,(AliasToken,AnchorToken,TagToken)) for t in yaml.scan(source)):raise ValueError("YAML aliases, anchors and custom tags are not supported")
        card=yaml.safe_load(source)
        json.dumps(card,allow_nan=False)
    except (yaml.YAMLError,TypeError,ValueError,RecursionError) as err:raise ValueError("Invalid navigation YAML: "+str(err)[:180]) from err
    if not isinstance(card,dict) or card.get("type") not in ALLOWED:raise ValueError("Supported navigation card: custom:floating-nav-bar")
    # Floating Nav Bar references its managed dashboard; never accept arbitrary
    # scripts, external module URLs, templates or unknown configuration keys.
    if set(card)-{"type","bar_id","settings_dashboard","profile"}:raise ValueError("Use the card's generated reference YAML (bar_id, settings_dashboard or profile)")
    for key in set(card)-{"type"}:
        if not isinstance(card[key],str) or not card[key].strip() or len(card[key])>250:raise ValueError("Invalid "+key)
    if "bar_id" in card and not card.get("settings_dashboard"):raise ValueError("A bar_id requires settings_dashboard")
    return card

def validate_navigation(value):
    result=defaults()
    if value is None:return result
    if not isinstance(value,dict) or value.get("version",1)!=VERSION:raise ValueError("Invalid navigation integration version")
    for side in ("top","bottom"):
        row=value.get(side,{})
        if not isinstance(row,dict):raise ValueError("Invalid "+side+" navigation")
        for k in ("enabled","clearance"):
            if type(row.get(k,False)) is not bool:raise ValueError("Invalid "+side+" "+k)
            result[side][k]=row.get(k,False)
        for k in ("mobile","desktop"):
            n=row.get(k,0)
            if type(n) is not int or not 0<=n<=300:raise ValueError("Invalid "+side+" "+k+" clearance (0–300 px)")
            result[side][k]=n
        source=row.get("yaml","")
        if not isinstance(source,str) or len(source)>32000:raise ValueError("Invalid "+side+" YAML")
        result[side]["yaml"]=source
        if result[side]["enabled"]:result[side]["card"]=parse_card(source)
    return result
