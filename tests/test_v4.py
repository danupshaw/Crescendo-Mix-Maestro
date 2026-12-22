import unittest
from custom_components.crescendo.preferences import migrate
from custom_components.crescendo.model import metadata

class V4Tests(unittest.TestCase):
    def test_category_migration_identity(self):
        old={"players":{"a":{"category":"Listening room","visible":True,"pinned":True},"b":{"category":"listening ROOM","visible":False},"c":{"category":"TV","maximum":65}}}
        new=migrate(old)
        self.assertEqual(new,migrate(new))
        self.assertEqual(new["players"]["a"]["categories"],new["players"]["b"]["categories"])
        self.assertTrue(new["players"]["a"]["pinned"])
        self.assertEqual(new["players"]["c"]["maximum"],65)
        self.assertEqual(old["players"]["a"]["category"],"Listening room")
        cid=new["players"]["a"]["categories"][0]
        next(c for c in new["categories"] if c["id"]==cid)["name"]="Listening"
        self.assertEqual(migrate(new)["players"]["a"]["categories"],[cid])
    def test_album_not_streaming_service(self):
        m=metadata({"media_title":"Track","media_artist":"Artist","media_album_name":"Apple Music"})
        self.assertEqual(m["album"],"")
        self.assertEqual(m["source"],"Apple Music")
        m=metadata({"media_album_name":"Actual album","source":"Apple Music"})
        self.assertEqual(m["album"],"Actual album")
        self.assertEqual(m["source"],"Apple Music")
