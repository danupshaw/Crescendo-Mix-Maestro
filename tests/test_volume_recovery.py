import asyncio
from datetime import datetime, timedelta, timezone
from types import SimpleNamespace
import unittest
from custom_components.crescendo.volume_recovery import alexa_recovery_eligible,recover_alexa_volume

class RecoveryTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.state=SimpleNamespace(state="idle",attributes={"is_volume_muted":False},last_reported=datetime.now(timezone.utc))
        self.calls=[]
    def read(self):return self.state
    def report(self,muted,volume=None):
        self.state=SimpleNamespace(state="idle",attributes={"is_volume_muted":muted,"volume_level":volume},last_reported=self.state.last_reported+timedelta(seconds=1))
    def test_eligibility(self):
        p={"platform":"alexa_media","volume_status":"unknown","caps":["mute","volume"]}
        self.assertTrue(alexa_recovery_eligible(p,self.state))
        self.assertTrue(alexa_recovery_eligible({**p,"volume_status":"last-known"},self.state))
        for change in ({"platform":"fixture"},{"volume_status":"known"},{"caps":["volume"]}):self.assertFalse(alexa_recovery_eligible({**p,**change},self.state))
        for muted in (True,None):
            self.report(muted);self.assertFalse(alexa_recovery_eligible(p,self.state))
        self.report(False,.4);self.assertFalse(alexa_recovery_eligible(p,self.state))
    async def test_success(self):
        async def command(m):
            self.calls.append(m)
            await asyncio.sleep(.01)
            self.report(m,0 if m else .5)
        self.assertEqual(await recover_alexa_volume(self.read,command,lambda a:a.get("volume_level"),wait=.2),"reported")
        self.assertEqual(self.calls,[True,False])
        self.assertEqual(self.state.attributes["volume_level"],.5)
    async def test_recovery_retry(self):
        async def command(m):
            self.calls.append(m)
            if len(self.calls)==2:raise RuntimeError("temporary failure")
            self.report(m,0 if m else .4)
        self.assertEqual(await recover_alexa_volume(self.read,command,lambda a:a.get("volume_level"),wait=.1),"reported")
        self.assertEqual(self.calls,[True,False,False])
    async def test_unmute_rate_limit(self):
        async def command(m):
            self.calls.append(m)
            if not m:raise RuntimeError("HTTP 429")
            self.report(True,0)
        self.assertEqual(await recover_alexa_volume(self.read,command,lambda a:a.get("volume_level"),wait=.05),"unmute-unconfirmed")
        self.assertEqual(self.calls,[True,False])
    async def test_no_report(self):
        async def command(m):
            self.calls.append(m)
            self.report(m,None)
        self.assertEqual(await recover_alexa_volume(self.read,command,lambda a:a.get("volume_level"),wait=.05),"unknown")
    async def test_mute_rejection(self):
        async def command(m):
            self.calls.append(m)
            raise RuntimeError("HTTP 429")
        self.assertEqual(await recover_alexa_volume(self.read,command,lambda a:a.get("volume_level"),wait=.05),"rate-limited")
        self.assertEqual(self.calls,[True])
