"""Run against actual HA Core in an isolated synthetic installation of the release zip."""
import asyncio, tempfile, zipfile
from pathlib import Path
from homeassistant import bootstrap
from homeassistant.runner import RuntimeConfig
from homeassistant.core import Context
from homeassistant.helpers import entity_registry as er

ROOT=Path(__file__).resolve().parents[1]
async def main():
    with tempfile.TemporaryDirectory() as tmp:
        path=Path(tmp)
        with zipfile.ZipFile(ROOT/"dist/crescendo-0.5.1.zip") as archive:archive.extractall(path)
        (path/"configuration.yaml").write_text("homeassistant:\n  name: Crescendo fixture\nhttp:\n  server_port: 18123\nfrontend:\nlovelace:\n")
        hass=await bootstrap.async_setup_hass(RuntimeConfig(config_dir=tmp))
        assert hass is not None
        try:
            await hass.async_start()
            flow=await hass.config_entries.flow.async_init("crescendo",context={"source":"user"})
            assert flow["type"]=="form",flow
            result=await hass.config_entries.flow.async_configure(flow["flow_id"],{})
            assert result["type"]=="create_entry",result
            entry=result["result"]
            assert entry.state.value=="loaded",entry.state
            data=hass.data["crescendo"]
            assert data["version"]=="0.5.1"
            runtime=data["runtime"]
            registry=er.async_get(hass)
            entity=registry.async_get_or_create("media_player","fixture","speaker",suggested_object_id="fixture_speaker")
            attrs={"supported_features":4,"volume_level":0.4,"media_title":"Fixture track","media_artist":"Fixture artist","media_content_id":"fixture:track","media_content_type":"music"}
            hass.states.async_set(entity.entity_id,"playing",attrs)
            settings=runtime.snapshot()["settings"]
            settings["players"][entity.id]={"visible":True,"maximum":60,"name":"Fixture speaker"}
            await runtime.save(settings,runtime.revision)
            assert await runtime.pin(entity.id,True)
            assert runtime.inventory()[entity.id]["pinned"]
            assert runtime.inventory()[entity.id]["main"] and runtime.inventory()[entity.id]["mixer"]
            hass.states.async_set(entity.entity_id,"playing",{**attrs,"volume_level":None})
            assert runtime.inventory()[entity.id]["volume_status"]=="last-known" and "volume" in runtime.inventory()[entity.id]["caps"]
            refresh_calls=[]
            async def update_entity(call):
                refresh_calls.append(call.data)
                # Delayed integration state publication after service acceptance.
                hass.loop.call_later(.4,lambda:hass.states.async_set(entity.entity_id,"idle",{**attrs,"volume_level":.55}))
            hass.services.async_register("homeassistant","update_entity",update_entity)
            assert await runtime.refresh_volume([entity.id],Context())==[entity.id]
            assert not await runtime.refresh_volume([entity.id],Context())
            await asyncio.gather(*runtime.refresh_tasks)
            assert len(refresh_calls)==1 and runtime.inventory()[entity.id]["volume"]==.55
            hass.states.async_set(entity.entity_id,"playing",attrs)
            assert not await runtime.refresh_volume([entity.id],Context())
            # Manual refresh is not suppressed by the preceding automatic cooldown.
            manual=await runtime.refresh_volume([entity.id],Context(),manual=True)
            assert manual==[{"id":entity.id,"status":"reported"}],manual
            assert len(refresh_calls)==2
            assert (await runtime.refresh_volume([entity.id],Context(),manual=True))[0]["status"]=="rate-limited"
            others=[]
            settings=runtime.snapshot()["settings"]
            for i in range(20):
                p=registry.async_get_or_create("media_player","fixture","unknown"+str(i),suggested_object_id="fixture_unknown_"+str(i))
                hass.states.async_set(p.entity_id,"idle",{"supported_features":4})
                settings["players"][p.id]={"visible":True}
                others.append(p.id)
            await runtime.save(settings,runtime.revision)
            async def update_entity_many(call):
                eid=call.data["entity_id"];refresh_calls.append(eid)
                if isinstance(eid,list):eid=eid[0]
                hass.loop.call_later(.1,lambda:hass.states.async_set(eid,"idle",{"supported_features":4,"volume_level":.25}))
            hass.services.async_register("homeassistant","update_entity",update_entity_many)
            result=await runtime.refresh_volume(others,Context(),manual=True)
            assert len(result)==20 and all(r["status"]=="reported" for r in result),result
            assert all(runtime.inventory()[pid]["volume"]==.25 for pid in others)
            # Manual unknown Alexa recovery: mock actual HA service call and
            # reports; keep known and intentionally muted devices untouched.
            echoes=[]
            draft=runtime.snapshot()["settings"]
            for i in range(3):
                echo=registry.async_get_or_create("media_player","alexa_media","fixture_echo_"+str(i),suggested_object_id="fixture_echo_"+str(i))
                hass.states.async_set(echo.entity_id,"idle",{"supported_features":12,"is_volume_muted":i==2,**({"volume_level":.33} if i==1 else {})})
                draft["players"][echo.id]={"visible":True};echoes.append(echo)
            await runtime.save(draft,runtime.revision)
            mute_calls=[]
            async def mute(call):
                eid=call.data["entity_id"];value=call.data["is_volume_muted"];mute_calls.append((eid,value))
                hass.states.async_set(eid,"idle",{"supported_features":12,"is_volume_muted":value,"volume_level":0 if value else .5})
            async def no_volume(call):pass
            hass.services.async_register("media_player","volume_mute",mute)
            hass.services.async_register("homeassistant","update_entity",no_volume)
            await runtime.refresh_volume([echoes[0].id],Context())
            await asyncio.gather(*runtime.refresh_tasks)
            assert not mute_calls
            results=await runtime.refresh_volume([e.id for e in echoes],Context(),manual=True)
            assert mute_calls==[(echoes[0].entity_id,True),(echoes[0].entity_id,False)],(mute_calls,results)
            assert runtime.inventory()[echoes[0].id]["volume"]==.5
            assert hass.states.get(echoes[1].entity_id).attributes["volume_level"]==.33
            assert (runtime.inventory()[echoes[1].id]["volume"] or runtime.inventory()[echoes[1].id]["last_volume"])==.33
            assert runtime.inventory()[echoes[2].id]["muted"] is True
            assert (await runtime.refresh_volume([echoes[0].id],Context(),manual=True))[0]["status"]=="rate-limited"
            from custom_components.crescendo.lyrics_adapter import association
            from types import SimpleNamespace
            from unittest.mock import patch
            sensor=registry.async_get_or_create("sensor","genius_lyrics","fixture_lyrics",suggested_object_id="fixture_lyrics")
            obj=SimpleNamespace(entity_id=sensor.entity_id,_media_player_id=entity.entity_id)
            with patch("homeassistant.helpers.entity_platform.async_get_platforms",return_value=[SimpleNamespace(entities={sensor.entity_id:obj})]):
                match,kind=association(hass,runtime.inventory()[entity.id]);assert match.id==sensor.id and kind=="automatic"
                obj._media_player_id="media_player.unrelated"
                assert association(hass,runtime.inventory()[entity.id])==(None,"unmatched")
                assert association(hass,runtime.inventory()[entity.id],sensor.id)[1]=="manual"
            calls=[]
            async def volume(call):calls.append(call.data)
            hass.services.async_register("media_player","volume_set",volume)
            await runtime.command(entity.id,"volume",0.95,Context())
            assert calls[0]["entity_id"]==entity.entity_id and calls[0]["volume_level"]==0.6,calls
            # Baseline is the start of the gesture, not the later device report.
            other_player=registry.async_get_or_create("media_player","fixture","other_volume",suggested_object_id="other_volume")
            hass.states.async_set(other_player.entity_id,"playing",{**attrs,"volume_level":0.8})
            draft=runtime.snapshot()["settings"];draft["players"][other_player.id]={"visible":True}
            await runtime.save(draft,runtime.revision)
            runtime.last_action.clear();calls.clear()
            results=await runtime.group_volume([entity.id,other_player.id],0.5,"relative",Context(),{entity.id:0.2,other_player.id:0.4})
            assert len(calls)==2 and all(r["submitted"] for r in results),results
            assert abs(calls[0]["volume_level"]-0.4)<0.001 and abs(calls[1]["volume_level"]-0.6)<0.001,calls
            # Configured group membership never starts playback or sets volume;
            # a confirmed group can adjust both eligible members but rejects
            # subsequent commands after content diverges.
            draft=runtime.snapshot()["settings"]
            draft["groups"]=[{"id":"group-test","name":"Fixture group","members":[entity.id,other_player.id],"main":True,"mixer":True}]
            hass.states.async_set(entity.entity_id,"playing",attrs)
            hass.states.async_set(other_player.entity_id,"playing",attrs)
            calls.clear()
            await runtime.save(draft,runtime.revision)
            assert not calls
            runtime.snapshot()
            await asyncio.sleep(1.4)
            assert runtime.snapshot()["consolidated"][0]["ready"]
            runtime.last_action.clear()
            result=await runtime.group_command("group-test","volume",.5,Context())
            assert len(result)==2 and all(x["submitted"] for x in result)
            assert len(calls)==2
            hass.states.async_set(other_player.entity_id,"playing",{**attrs,"media_content_id":"fixture:other","media_title":"Other"})
            try:await runtime.group_command("group-test","volume",.5,Context())
            except ValueError:pass
            else:raise AssertionError("Divergent group accepted a volume command")
            assert len(calls)==2
            old_id=entity.entity_id
            registry.async_update_entity(old_id,new_entity_id="media_player.fixture_renamed")
            hass.states.async_remove(old_id)
            hass.states.async_set("media_player.fixture_renamed","playing",attrs)
            reused=registry.async_get_or_create("media_player","fixture","different",suggested_object_id=old_id.split(".")[1])
            hass.states.async_set(reused.entity_id,"playing",attrs)
            assert runtime.inventory()[entity.id]["entity"]=="media_player.fixture_renamed"
            assert not runtime.inventory()[reused.id]["visible"]
            await runtime.owner.queue.join()
            assert runtime.owner.engine.query()
            # Test independently registered resolver in both installation order and unload paths.
            from custom_components.crescendo.journal_owner import acquire_owner,release_owner
            other=await acquire_owner(hass,"second_fixture",lambda eid: {} if eid is None else None)
            assert other is runtime.owner
            assert await hass.config_entries.async_reload(entry.entry_id)
            runtime=data["runtime"]
            assert runtime.owner is other
            assert runtime.inventory()[entity.id]["visible"] and runtime.owner.engine.query()
            assert runtime.inventory()[entity.id]["pinned"]
            hass.states.async_set("media_player.fixture_renamed","idle",{"supported_features":4})
            assert runtime.inventory()[entity.id]["volume_status"]=="last-known"
            assert runtime.inventory()[entity.id]["last_volume"]==.4
            await release_owner(hass,"second_fixture",other)
            assert await hass.config_entries.async_unload(entry.entry_id)
            assert "runtime" not in data
            assert "upshaw_media_history_v1" not in hass.data
            print("PASS: packaged HA setup/config flow, version, real registry rename/reuse, service dispatch, settings persistence, journal, shared owner, reload/unload")
        finally:
            await hass.async_stop(force=True)
asyncio.run(main())
