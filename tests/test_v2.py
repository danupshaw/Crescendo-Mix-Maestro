import unittest,tempfile,io
from pathlib import Path
from custom_components.crescendo.preferences import migrate,appearance_tokens
from custom_components.crescendo.model import caps,volume_status
from custom_components.crescendo.history import HistoryEngine
from custom_components.crescendo import art_cache

class V2Tests(unittest.TestCase):
    def test_migration(self):
        old={"background":"blur","dashboard_path":"old-path","players":{"stable":{"visible":True,"pinned":True,"order":8,"maximum":70,"lyrics_sensor":"sensor-registry","background":"gradient"},"other":{"visible":False,"name":"Retain"}}}
        new=migrate(old)
        self.assertEqual(new,migrate(new))
        self.assertEqual(new["card_appearance"],"blur")
        self.assertEqual(new["players"]["stable"],{"visible":True,"main":True,"mixer":True,"pinned":True,"order":8,"maximum":70,"lyrics_sensor":"sensor-registry","card_appearance":"gradient"})
        self.assertEqual(new["players"]["other"],old["players"]["other"])
        self.assertNotIn("dashboard_path",new)
        self.assertIn("dashboard_path",old)
        self.assertEqual(appearance_tokens("blur")["accent"],"artwork")
    def test_volume_states(self):
        state={"supported_features":4|8}
        self.assertIn("volume",caps(state,"idle"))
        self.assertEqual(volume_status(state,"idle"),"unknown")
        self.assertEqual(volume_status({**state,"volume_level":0},"idle"),"known")
        self.assertEqual(volume_status(state,"unavailable"),"unavailable")
        self.assertEqual(volume_status(state,"idle",True),"fixed")
        self.assertEqual(volume_status({},"idle"),"unsupported")
    def test_cache_durable(self):
        try:from PIL import Image
        except ImportError:self.skipTest("Pillow not available")
        with tempfile.TemporaryDirectory() as d:
            path=Path(d)/"journal.sqlite3"; engine=HistoryEngine(path)
            p={"id":"one","state":"playing","title":"One","artist":"Artist","album":"","media_type":"music","media_id":"track","source":"","artwork":"/api/media_player_proxy/fixture","duration":100}
            sid=engine.observe(p,100)
            self.assertEqual(engine.players()[0]["player"],"one")
            out=io.BytesIO();Image.new("RGB",(32,32),"orange").save(out,"PNG")
            art_cache.put(engine,sid,("wrong","One","Artist"),out.getvalue())
            self.assertIsNone(art_cache.get(engine,sid))
            art_cache.put(engine,sid,("track","One","Artist"),out.getvalue())
            self.assertTrue(art_cache.get(engine,sid).startswith("data:image/jpeg;base64,"))
            engine.close(101);engine=HistoryEngine(path)
            self.assertTrue(engine.query()[0]["artwork_cached"])
            engine.delete(sid);self.assertIsNone(art_cache.get(engine,sid));engine.close()
