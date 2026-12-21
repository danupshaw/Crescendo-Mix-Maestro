import asyncio
import unittest
from unittest.mock import AsyncMock,Mock
from test_history import player
from custom_components.crescendo.queue_adapter import MusicAssistantAdapter,queue_details,favorite_items
from custom_components.crescendo.history import HistoryEngine
from pathlib import Path
import tempfile
class QueueTest(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.player={"id":"fixture","entity":"media_player.fixture","platform":"music_assistant"}
        self.services=Mock()
        self.services.has_service.return_value=True
        self.services.async_call=AsyncMock(return_value={self.player["entity"]:{"queue_id":"q","items":2,"current_item":{"queue_item_id":"a"},"queue_items":[{"queue_item_id":"a","name":"A"},{"queue_item_id":"b","name":"B"}]}})
        self.hass=Mock(services=self.services)
        self.adapter=MusicAssistantAdapter(self.hass)
        self.move=AsyncMock()
        self.adapter.move_api=Mock(return_value=(self.move,lambda ctx:"fixture-user"))
    async def test_existing_queue_actions(self):
        q=await self.adapter.queue(self.player,"ctx")
        self.assertEqual(q["actions"],["play","remove","move"])
        for action in ("play","remove","move"):
            await self.adapter.edit(self.player,{"queue_id":"q","item":"b","action":action,"shift":-1},"ctx")
        self.move.assert_awaited_once_with("q","b",-1,user="fixture-user")
        calls=self.services.async_call.await_args_list
        self.assertTrue(any(c.args[1]=="play_queue_item" for c in calls))
        self.assertTrue(any(c.args[1]=="remove_queue_item" for c in calls))
    async def test_stale_and_current_item_guard(self):
        for q,item,action in [("old","b","play"),("q","old","remove"),("q","a","remove"),("q","a","move")]:
            with self.assertRaises(ValueError):await self.adapter.edit(self.player,{"queue_id":q,"item":item,"action":action,"shift":1},"ctx")
        self.assertTrue(all(c.args[1]=="get_queue" for c in self.services.async_call.await_args_list))
    async def test_unsupported_capability(self):
        self.services.has_service.side_effect=lambda domain,svc:svc=="get_queue"
        self.adapter.move_api.return_value=None
        self.assertEqual((await self.adapter.queue(self.player,"ctx"))["actions"],[])
    async def test_favorite_verification(self):
        self.adapter._entry=Mock(return_value=Mock(entry_id="fixture"))
        self.services.async_call.return_value={"items":[{"uri":"library://playlist/1","name":"Favorite"}]}
        await self.adapter.play_favorite(self.player,{"uri":"library://playlist/1","kind":"playlist"},"ctx")
        self.services.async_call.assert_awaited_with("music_assistant","play_media",{"entity_id":"media_player.fixture","media_id":"library://playlist/1","media_type":"playlist","enqueue":"replace"},blocking=True,context="ctx")
        with self.assertRaises(ValueError):await self.adapter.play_favorite(self.player,{"uri":"library://playlist/unknown","kind":"playlist"},"ctx")
    def test_malformed_queue(self):
        self.assertEqual(queue_details({"items":3},"media_player.fixture")["items"],[])
        self.assertEqual(favorite_items({"items":[{"name":"missing"}]}),[])
class SharedLifecycleTest(unittest.TestCase):
    def test_consumer_identity_persists(self):
        with tempfile.TemporaryDirectory() as tmp:
            path=Path(tmp)/"journal.db"
            h=HistoryEngine(path);self.assertFalse(h.note_consumer("crescendo"));h.close()
            h=HistoryEngine(path);self.assertTrue(h.note_consumer("second"));h.close()
            h=HistoryEngine(path);self.assertTrue(h.note_consumer("crescendo"));h.close()
    def test_native_join_of_independent_sessions(self):
        with tempfile.TemporaryDirectory() as tmp:
            h=HistoryEngine(Path(tmp)/"journal.db")
            a=player();b=player("b",pos=30)
            first=h.observe(a,100);second=h.observe(b,100);self.assertNotEqual(first,second)
            b["members"]=["a","b"];b["position"]=10;b["position_at"]=110
            self.assertEqual(h.observe(b,110),first)
            h.observe(player(state="off"),120);h.observe(player("b",state="off"),120)
            self.assertEqual(sorted(x["listened"] for x in h.query()),[10,20])
            h.close()
