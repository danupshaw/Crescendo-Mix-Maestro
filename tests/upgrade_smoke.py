"""Actual released 0.1.0 → packaged 0.2.0 with persisted Core configuration."""
import asyncio, json, subprocess, sys, tempfile, zipfile, shutil
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
async def phase(path,version):
    from homeassistant import bootstrap
    from homeassistant.runner import RuntimeConfig
    from homeassistant.helpers import entity_registry as er
    hass=await bootstrap.async_setup_hass(RuntimeConfig(config_dir=str(path)))
    assert hass
    try:
        await hass.async_start()
        if version=="0.1.0":
            flow=await hass.config_entries.flow.async_init("crescendo",context={"source":"user"})
            r=await hass.config_entries.flow.async_configure(flow["flow_id"],{})
            assert r["result"].state.value=="loaded"
        data=hass.data["crescendo"];assert data["version"]==version
        runtime=data["runtime"];registry=er.async_get(hass)
        player=registry.async_get_or_create("media_player","fixture","upgrade",suggested_object_id="upgrade_fixture")
        if version=="0.1.0":
            hass.states.async_set(player.entity_id,"playing",{"supported_features":4,"volume_level":0.4,"media_title":"Persisted track","media_artist":"Fixture","media_content_id":"fixture:old","media_content_type":"music"})
            settings=runtime.snapshot()["settings"];settings["players"][player.id]={"visible":True,"pinned":True,"order":7,"maximum":60,"name":"Preserved name","background":"blur"}
            await runtime.save(settings,runtime.revision);await runtime.owner.queue.join()
            assert runtime.owner.engine.query()[0]["title"]=="Persisted track"
        else:
            prefs=runtime.settings["players"][player.id]
            assert prefs["visible"] and prefs["pinned"] and prefs["main"] and prefs["mixer"] and prefs["order"]==7 and prefs["maximum"]==60 and prefs["name"]=="Preserved name" and prefs["card_appearance"]=="blur",prefs
            assert any(r["title"]=="Persisted track" for r in runtime.owner.engine.query())
            backup=path/".storage/crescendo.settings.v1-backup"
            assert backup.exists() and json.loads(backup.read_text())["data"]["settings"]["players"][player.id]["background"]=="blur"
            assert await hass.config_entries.async_reload(runtime.entry.entry_id)
            assert hass.data["crescendo"]["runtime"].settings["players"][player.id]==prefs
            print("PASS: actual 0.1.0 populated upgrade, settings migration, history and rollback backup, idempotent reload")
    finally:
        await hass.async_stop(force=True)
if len(sys.argv)>1:asyncio.run(phase(Path(sys.argv[1]),sys.argv[2]))
else:
    with tempfile.TemporaryDirectory() as d:
        path=Path(d);(path/"configuration.yaml").write_text("homeassistant:\n  name: Upgrade fixture\nhttp:\n  server_port: 18124\nfrontend:\nlovelace:\n")
        for version in ("0.1.0","0.2.0"):
            if (path/"custom_components").exists():shutil.rmtree(path/"custom_components")
            with zipfile.ZipFile(ROOT/("dist/crescendo-"+version+".zip")) as z:z.extractall(path)
            subprocess.run([sys.executable,__file__,str(path),version],check=True)
