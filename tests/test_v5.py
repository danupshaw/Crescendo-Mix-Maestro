import unittest
from custom_components.crescendo.grouping import Consolidation, matches, native_targets
from custom_components.crescendo.preferences import migrate
from custom_components.crescendo.nav_host import defaults, parse_card, validate_navigation

class V5Tests(unittest.TestCase):
    def player(self,id,**changes):
        return dict(id=id,visible=True,main=True,state="playing",media_type="music",media_id="track:a",title="Title",artist="Artist",album="Album",source="Provider",duration=200,position=20,position_at=100,**changes)
    def group(self,id="g",members=None):
        return dict(id=id,name=id,members=members or ["a","b"],main=True,mixer=True)
    def test_consolidation(self):
        a,b=self.player("a"),self.player("b")
        inv={"a":a,"b":b}
        c=Consolidation();g=self.group()
        self.assertEqual(c.resolve([g],inv,100),[])
        self.assertEqual(c.resolve([g],inv,102),[{"id":"g","members":["a","b"],"ready":True}])
        self.assertEqual(c.resolve([g,self.group("overlap")],inv,103)[0]["id"],"g")
        a["state"]=b["state"]="paused"
        self.assertTrue(c.resolve([g],inv,104)[0]["ready"])
        b["state"]="playing"
        self.assertEqual(c.resolve([g],inv,105),[])
        a["state"]="playing";b["media_id"]="track:b";b["artist"]="Different"
        self.assertEqual(c.resolve([g],inv,108),[])
        b["state"]="unavailable"
        self.assertEqual(c.resolve([g],inv,110),[])
    def test_no_title_only(self):
        a,b=self.player("a"),self.player("b")
        for p in (a,b):p.update(media_id="",artist="",album="")
        self.assertFalse(matches(a,b,100))
    def test_native_dedup_and_scope(self):
        a,b=self.player("a"),self.player("b")
        a["members"]=b["members"]=["a","b"]
        self.assertEqual([p["id"] for p in native_targets([a,b],"play")],["a"])
        self.assertEqual(native_targets([a],"play"),[])
        self.assertEqual(len(native_targets([a,b],"volume")),2)
    def test_migration(self):
        old={"players":{"a":{"visible":True,"pinned":True}},"presets":[{"id":"g","name":"test","members":{"a":{"volume":20,"mute":True}}}],"systems":[{"id":"s"}]}
        new=migrate(old)
        self.assertEqual(new,migrate(new))
        self.assertEqual(new["groups"][0]["members"],["a"])
        self.assertEqual(new["presets"],old["presets"])
        self.assertEqual(new["systems"],old["systems"])
        self.assertEqual(new["navigation"],defaults())
    def test_nav_validation(self):
        cfg=defaults();self.assertEqual(validate_navigation(cfg),cfg)
        source="type: custom:floating-nav-bar\nbar_id: saved\nsettings_dashboard: settings"
        self.assertEqual(parse_card(source)["bar_id"],"saved")
        cfg["top"].update(enabled=True,yaml=source,mobile=30)
        self.assertEqual(validate_navigation(cfg)["top"]["card"]["bar_id"],"saved")
        for bad in ("type: custom:unknown","type: custom:floating-nav-bar\nbar_id: x","type: custom:floating-nav-bar\nscript: evil","a: &x [1]\nb: *x","!!python/object:foo {}", "type: ["):
            with self.assertRaises(ValueError):parse_card(bad)
