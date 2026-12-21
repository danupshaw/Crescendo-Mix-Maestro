import csv
import io
import sqlite3
import tempfile
import threading
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
# Import pure modules without the HA package initialization.
import sys,types
pkg=types.ModuleType("custom_components.crescendo")
pkg.__path__=[str(Path(__file__).resolve().parents[1]/"custom_components/crescendo")]
sys.modules[pkg.__name__]=pkg
from custom_components.crescendo.history import HistoryEngine,SharedOwner
from custom_components.crescendo.model import group_volumes,groups,caps,echo_capable,FEATURE,safe_art

def player(id="a",state="playing",title="Original fixture track",artist="Fixture",media_id="song:fixture",pos=0,at=100,**kw):
    return dict(id=id,state=state,title=title,artist=artist,album="Fixture album",media_type="music",media_id=media_id,
       source="Fixture source",artwork="",name="Fixture "+id,area="Test room",duration=120,position=pos,position_at=at,members=[],**kw)
class HistoryTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory();self.path=Path(self.tmp.name)/"history.db";self.h=HistoryEngine(self.path)
    def tearDown(self):
        if getattr(self,"h",None):self.h.close(10000)
        self.tmp.cleanup()
    def test_play_pause_resume_seek(self):
        h=self.h;sid=h.observe(player(),100);self.assertIsNotNone(sid)
        h.observe(player(pos=10,at=110,state="paused"),110);h.observe(player(pos=10,at=150),150)
        h.observe(player(pos=80,at=160),160);h.observe(player(state="idle"),180)
        r=h.query()[0];self.assertEqual(r["listened"],40);self.assertEqual(r["ended"],180);self.assertEqual(len(h.query()),1)
    def test_repeat(self):
        h=self.h;h.observe(player(pos=0,at=100,repeat="one"),100)
        h.observe(player(pos=119,at=219,repeat="one"),219)
        h.observe(player(pos=0,at=220,repeat="one"),220)
        h.observe(player(state="off"),225)
        self.assertEqual(len(h.query()),2);self.assertEqual([x["listened"] for x in h.query()],[5,120])
    def test_inferred_multiroom_union(self):
        h=self.h;a=player();b=player("b",pos=1,at=101)
        sid=h.observe(a,100);self.assertEqual(sid,h.observe(b,101))
        h.observe(player(state="off"),115);h.observe(player("b",state="off"),125)
        r=h.query()[0];self.assertEqual(len(r["players"]),2);self.assertEqual(r["listened"],25)
    def test_native_multiroom_paused_member(self):
        h=self.h;a=player();b=player("b");a["members"]=["a","b"]
        sid=h.observe(a,100);self.assertEqual(sid,h.observe(b,101))
        b["state"]="paused";h.observe(b,110)
        a["state"]="paused";h.observe(a,120);h.observe(a,140) if False else None
        h.observe(player(state="idle"),150);h.observe(player("b",state="idle"),150)
        self.assertEqual(h.query()[0]["listened"],20)
    def test_matching_title_not_enough(self):
        h=self.h;a=player(media_id="");b=player("b",media_id="")
        self.assertNotEqual(h.observe(a,100),h.observe(b,101))
        self.assertEqual(len(h.query()),2)
    def test_independent_same_media_different_positions(self):
        h=self.h;self.assertNotEqual(h.observe(player(),100),h.observe(player("b",pos=30,at=100),100))
    def test_disconnected_restart_excludes_gap(self):
        h=self.h;h.observe(player(),100);h.checkpoint(115)
        # Simulated power loss (no graceful close).
        h.db.close();self.h=HistoryEngine(self.path)
        self.h.observe(player(pos=70,at=170),170);self.h.observe(player(state="idle"),185)
        rows=self.h.query();self.assertEqual([r["listened"] for r in rows],[15,15]);self.assertEqual(rows[1]["ended"],115)
    def test_pause_only_no_session(self):
        self.h.observe(player(state="paused"),100);self.assertFalse(self.h.query())
    def test_incomplete_update_does_not_create_session(self):
        h=self.h;h.observe(player(),100);h.observe(player(title="",artist="",media_id="",pos=5,at=105),105);h.observe(player(state="idle"),110);self.assertEqual(len(h.query()),1)
    def test_track_change(self):
        h=self.h;h.observe(player(),100);h.observe(player(title="Second track",media_id="song:second"),120);h.observe(player(state="off"),130)
        self.assertEqual([r["listened"] for r in h.query()],[10,20])
    def test_search_export_retention_delete(self):
        h=self.h;h.observe(player(title="=1+1"),100);h.observe(player(state="off"),120);h.observe(player(title="Second",media_id="other"),100000);h.observe(player(state="idle"),100020)
        self.assertEqual(len(h.query(search="second",player="a",media_type="music",start=90000)),1)
        rows=list(csv.DictReader(io.StringIO(h.export_csv())));self.assertEqual(len(rows),2);self.assertEqual(rows[1]["title"],"'=1+1")
        self.assertEqual(h.prune(1,100020),1);self.assertEqual(h.delete(h.query()[0]["id"]),1);self.assertEqual(h.query(),[])
    def test_import_is_idempotent(self):
        rows=[{"media_title":"Fixture","artist":"Artist","echo_used":"Sample","timestamp":"2025-01-01T00:00:00+00:00"}]
        self.assertEqual(self.h.import_legacy(rows),1);self.assertEqual(self.h.import_legacy(rows),0);self.assertEqual(self.h.query()[0]["listened"],0)
    def test_backup_integrity(self):
        self.h.observe(player(),100);self.h.checkpoint(115);path=Path(self.tmp.name)/"backup.db";self.h.backup(path)
        with sqlite3.connect(path) as db:self.assertEqual(db.execute("PRAGMA integrity_check").fetchone()[0],"ok")
        h2=HistoryEngine(path);self.assertEqual(h2.query()[0]["listened"],15);h2.close(120)
    def test_concurrent_consumers_version(self):
        owner=SharedOwner(self.h);self.assertIs(owner.acquire("crescendo"),owner.acquire("foxy"))
        with self.assertRaises(ValueError):owner.acquire("new",2)
        self.h.observe(player(),100)
        with ThreadPoolExecutor(4) as pool:self.assertTrue(all(len(x)==1 for x in pool.map(lambda _:owner.engine.query(),range(30))))
        self.assertFalse(owner.release("crescendo"));self.assertTrue(owner.release("foxy"))
    def test_failed_transaction_restores_runtime_state(self):
        h=self.h;h.observe(player(),100)
        h.db.execute("CREATE TRIGGER abort_participant BEFORE INSERT ON participants BEGIN SELECT RAISE(ABORT,'test failure'); END")
        with self.assertRaises(sqlite3.IntegrityError):h.observe(player("new",media_id="other"),101)
        self.assertNotIn("new",h.active)
        self.assertEqual(len(h.query()),1)
    def test_sparse_title_same_player_continues(self):
        h=self.h;h.observe(player(artist="",media_id=""),100);h.observe(player(artist="",media_id="",at=101),101)
        self.assertEqual(len(h.query()),1)
    def test_large_fixture(self):
        rows=[{"media_title":f"Track {i}","artist":"Fixture","echo_used":"A","timestamp":f"2025-01-{i%28+1:02}T00:{i%60:02}:00+00:00"} for i in range(10000)]
        self.assertEqual(self.h.import_legacy(rows),10000);self.assertEqual(len(self.h.query(limit=1000)),500);self.assertEqual(len(self.h.query(search="Track 999")),11)
class ModelTests(unittest.TestCase):
    def test_volume_modes_and_limits(self):
        vols={"a":.2,"b":.4}
        self.assertEqual(group_volumes(vols,.4),{"a":.3,"b":.5})
        self.assertEqual(group_volumes(vols,.45,"proportional"),{"a":.3,"b":.6})
        self.assertEqual(group_volumes(vols,.4,"equal",{"a":.3}),{"a":.3,"b":.4})
        self.assertEqual(group_volumes({"a":0,"b":0},.4,"proportional"),{"a":.4,"b":.4})
        self.assertEqual(group_volumes({"a":None},.4),{})
    def test_fixed_volume(self):
        self.assertNotIn("volume",caps({"supported_features":4,"volume_level":.4,"fixed_volume":True},"playing"))
        self.assertEqual(caps({"supported_features":4,"volume_level":.4},"unavailable"),[])
    def test_echo(self):
        self.assertTrue(echo_capable("alexa_media","Echo Dot","",512));self.assertFalse(echo_capable("cast","Echo Dot","",512));self.assertFalse(echo_capable("alexa_media","Echo speaker group","",512))
    def test_safe_artwork(self):
        self.assertFalse(safe_art("javascript:alert(1)"));self.assertFalse(safe_art("https://u:p@example.com/a"));self.assertTrue(safe_art("/api/media_player_proxy/media_player.fixture?token=fixture"))
if __name__=="__main__":unittest.main()
