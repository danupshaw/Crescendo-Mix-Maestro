"""Actual released 0.4.1 → packaged 0.5.0 with persisted Core configuration."""
import asyncio, json, subprocess, sys, tempfile, zipfile, shutil,os,inspect
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
async def phase(path,version):
    rollback=version=="rollback"
    if rollback:version="0.4.1"
    from homeassistant import bootstrap
    from homeassistant.runner import RuntimeConfig
    from homeassistant.helpers import entity_registry as er
    hass=await bootstrap.async_setup_hass(RuntimeConfig(config_dir=str(path)))
    assert hass
    try:
        await hass.async_start()
        if version=="0.4.1" and not rollback:
            flow=await hass.config_entries.flow.async_init("crescendo",context={"source":"user"})
            r=await hass.config_entries.flow.async_configure(flow["flow_id"],{})
            assert r["result"].state.value=="loaded"
        data=hass.data["crescendo"];assert data["version"]==version,(data["version"],version,inspect.getfile(type(data["runtime"])))
        runtime=data["runtime"];registry=er.async_get(hass)
        player=registry.async_get_or_create("media_player","fixture","upgrade",suggested_object_id="upgrade_fixture")
        if rollback:
            prefs=runtime.settings["players"][player.id];assert prefs["card_appearance"]=="blur" and prefs["pinned"] and prefs["order"]==7
            assert any(r["title"]=="Persisted track" for r in runtime.owner.engine.query())
            print("PASS: prior release loads restored v5 preferences and retained journal")
        elif version=="0.4.1":
            hass.states.async_set(player.entity_id,"playing",{"supported_features":4,"volume_level":0.4,"media_title":"Persisted track","media_artist":"Fixture","media_content_id":"fixture:old","media_content_type":"music"})
            settings=runtime.snapshot()["settings"];settings["players"][player.id]={"visible":True,"pinned":True,"order":7,"maximum":60,"name":"Preserved name","card_appearance":"blur","main":True,"mixer":True,"categories":[settings["categories"][0]["id"]]}
            settings["systems"]=[{"id":"persisted-system","name":"Fixture system","media":player.id,"volume":player.id,"power":""}]
            settings["presets"]=[{"id":"persisted-preset","name":"Fixture preset","members":{player.id:{"volume":35,"mute":None}},"native":False}]
            await runtime.save(settings,runtime.revision);await runtime.owner.queue.join()
            assert runtime.owner.engine.query()[0]["title"]=="Persisted track"
        else:
            prefs=runtime.settings["players"][player.id]
            assert prefs["visible"] and prefs["pinned"] and prefs["main"] and prefs["mixer"] and prefs["order"]==7 and prefs["maximum"]==60 and prefs["name"]=="Preserved name" and prefs["card_appearance"]=="blur",prefs
            assert any(r["title"]=="Persisted track" for r in runtime.owner.engine.query())
            assert runtime.settings["categories"] and prefs["categories"]
            assert any(c["id"] in prefs["categories"] for c in runtime.settings["categories"])
            assert runtime.settings["desktop_columns"]==3
            assert runtime.settings["systems"][0]["id"]=="persisted-system"
            assert runtime.settings["presets"][0]["members"][player.id]["volume"]==35
            assert runtime.settings["groups"][0]["members"]==[player.id]
            assert not runtime.settings["navigation"]["top"]["enabled"]
            backup=path/".storage/crescendo.settings.v5-backup"
            assert backup.exists() and json.loads(backup.read_text())["data"]["settings"]["players"][player.id]["card_appearance"]=="blur"
            assert await hass.config_entries.async_reload(runtime.entry.entry_id)
            assert hass.data["crescendo"]["runtime"].settings["players"][player.id]==prefs
            print("PASS: actual 0.4.1 populated upgrade, settings migration, history and rollback backup, idempotent reload")
    finally:
        await hass.async_stop(force=True)
if len(sys.argv)>1:asyncio.run(phase(Path(sys.argv[1]),sys.argv[2]))
else:
    with tempfile.TemporaryDirectory() as d:
        path=Path(d);(path/"configuration.yaml").write_text("homeassistant:\n  name: Upgrade fixture\nhttp:\n  server_port: 18124\nfrontend:\nlovelace:\n")
        for phase_name in ("0.4.1","0.5.0","rollback"):
            version="0.4.1" if phase_name=="rollback" else phase_name
            if phase_name=="rollback":
                backup=json.loads((path/".storage/crescendo.settings.v5-backup").read_text());backup["key"]="crescendo.settings";(path/".storage/crescendo.settings").write_text(json.dumps(backup))
            if (path/"custom_components").exists():shutil.rmtree(path/"custom_components")
            with zipfile.ZipFile(ROOT/("dist/crescendo-"+version+".zip")) as z:
                assert json.loads(z.read("custom_components/crescendo/manifest.json"))["version"]==version
                z.extractall(path)
            env={k:v for k,v in os.environ.items() if k!="PYTHONPATH"}
            subprocess.run([sys.executable,str(Path(__file__).resolve()),str(path),phase_name],cwd=path,env=env,check=True)
