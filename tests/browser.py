"""Synthetic browser tests, not a running Home Assistant or physical device."""
from pathlib import Path
import subprocess,sys,time,os
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
(ROOT/"docs/screenshots").mkdir(parents=True,exist_ok=True)
server=subprocess.Popen([sys.executable,"-m","http.server","8765","--bind","127.0.0.1"],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 time.sleep(.4)
 with sync_playwright() as p:
  engine=os.environ.get("BROWSER_ENGINE","chromium");browser=getattr(p,engine).launch(**({"executable_path":os.environ.get("CHROMIUM_PATH"),"args":["--no-sandbox"]} if engine=="chromium" else {}))
  errors=[]
  def go(viewport,name,query="",full=True):
   page=browser.new_page(viewport={"width":viewport[0],"height":viewport[1]},device_scale_factor=1)
   page.on("pageerror",lambda error:errors.append(str(error)))
   page.on("console",lambda msg:print("browser:",msg.text) if "font" in msg.text.lower() else None)
   page.goto("http://127.0.0.1:8765/tests/demo.html?"+query)
   page.locator("crescendo-app .shell .version").wait_for()
   page.evaluate("document.fonts.load('400 20px CrescendoSignature')")
   page.evaluate("document.fonts.ready")
   fonts=page.evaluate("Array.from(document.fonts).map(f=>({family:f.family,status:f.status}))")
   assert any(f["family"].strip('\"')=="CrescendoSignature" and f["status"]=="loaded" for f in fonts),fonts
   page.wait_for_timeout(400)
   assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"),(name,"document overflow")
   assert page.locator("crescendo-app .shell").evaluate("(x)=>x.scrollWidth<=x.clientWidth+1"),(name,"shell overflow")
   over=page.locator("crescendo-app .player").evaluate_all("(els)=>els.filter(x=>x.scrollWidth>x.clientWidth+2).length")
   assert not over,(name,"player overflow",over)
   assert page.locator("crescendo-app input[type=date]").evaluate_all("(els)=>els.every(x=>x.getBoundingClientRect().width<=x.parentElement.getBoundingClientRect().width+1)")
   if viewport[0]<=420:
    assert page.locator("crescendo-app .nav button").evaluate_all("(els)=>els.every(x=>x.getBoundingClientRect().right<=x.parentElement.getBoundingClientRect().right+1)"),"mobile navigation clipped"
   if name=="mobile-mixer":
    assert page.locator("crescendo-app .channel").evaluate_all("(els)=>els.every(x=>x.getBoundingClientRect().right<=x.parentElement.getBoundingClientRect().right+2)"),"no horizontal overflow"
   bad=page.locator("crescendo-app button:not(.open)").evaluate_all("""els=>els.filter(x=>{const s=getComputedStyle(x);const r=x.getBoundingClientRect();return r.width>0&&r.height>0&&(Number.parseFloat(s.borderTopLeftRadius)<Math.min(r.width,r.height)/2-1&&s.borderTopLeftRadius!=='50%')}).map(x=>x.textContent)""")
   assert not bad,(name,"button geometry",bad)
   page.screenshot(path=str(ROOT/"docs/screenshots"/((engine+"-" if engine!="chromium" else "")+name+".png")),full_page=full)
   return page
  for size,name,q in [((1440,900),"desktop-light",""),((1340,800),"tablet-landscape","theme=dark"),((800,1340),"tablet-portrait","theme=light"),((390,844),"mobile","theme=dark"),((844,390),"mobile-landscape","theme=light"),((320,650),"narrow","theme=dark"),((1440,900),"artwork-responsive","theme=dark&mode=artwork"),((390,844),"mobile-mixer","view=mixer&theme=dark"),((1280,800),"mixer","view=mixer"),((1024,768),"history","view=history"),((390,844),"mobile-history","view=history&theme=dark"),((390,844),"settings-mobile","view=settings"),((1000,700),"credits","view=credits")]:
   page=go(size,name,q)
   if name=="mobile-history":
    page.locator("crescendo-app summary").filter(has_text="Search & filters").click()
    assert page.locator("crescendo-app input[type=date]").evaluate_all("(els)=>els.every(x=>x.getBoundingClientRect().width<=x.parentElement.getBoundingClientRect().width+1 && x.getBoundingClientRect().width>60)")
    assert page.locator('crescendo-app select[data-filter="history-player"] option[value="removed-fixture"]').count()==1
    page.screenshot(path=str(ROOT/"docs/screenshots"/(engine+"-history-filters.png")))
   page.close()
  page=go((390,844),"mixer-interaction","view=mixer&theme=dark")
  page.locator("crescendo-app .channel-name").first.click()
  assert page.locator("crescendo-app dialog .expanded").count()==1
  page.keyboard.press("Escape")
  assert page.locator("crescendo-app .channel").count()==8
  slider=page.locator('crescendo-app input[data-input="master"]')
  slider.focus();slider.press("ArrowRight");page.wait_for_timeout(300)
  assert page.evaluate("fixture.commands.some(x=>x.mode==='relative')")
  for el,vertical in [(slider,False),(page.locator('crescendo-app .channel input[data-input="volume"]').first,True)]:
   b=el.bounding_box();count=page.evaluate("fixture.commands.length")
   x=b["x"]+b["width"]*(.5 if vertical else .3);y=b["y"]+b["height"]*(.6 if vertical else .5)
   page.mouse.move(x,y);page.mouse.down();page.mouse.move(x if vertical else b["x"]+b["width"]*.7,b["y"]+b["height"]*.25 if vertical else y,steps=6);
   if not vertical:
    page.wait_for_timeout(700)
    assert page.evaluate("fixture.commands.length")==count,"master dispatched during drag pause"
   page.mouse.up();page.wait_for_timeout(450)
   if not vertical:assert page.evaluate("fixture.commands.length")==count+1,"master final dispatch count"
   assert page.evaluate("fixture.commands.length")>count,("drag",vertical)
  page.close()
  page=go((390,844),"popup-mobile","theme=dark")
  page.locator('crescendo-app .player[data-card-id="studio-fixture"] button.icon[data-action=open]').click()
  row=page.locator("crescendo-app dialog .transport")
  assert row.locator("button").count()==9
  assert row.evaluate("(x)=>[...x.children].every(b=>b.getBoundingClientRect().right<=x.getBoundingClientRect().right+1)")
  assert page.locator("crescendo-app dialog").evaluate("(x)=>x.getBoundingClientRect().top>=0 && x.getBoundingClientRect().bottom<=innerHeight")
  page.locator("crescendo-app dialog .art .media-art.ready").wait_for()
  page.wait_for_timeout(650)
  page.screenshot(path=str(ROOT/"docs/screenshots"/(engine+"-mobile-expanded.png")))
  page.close()
  page=go((800,1000),"popup-base","theme=dark")
  assert page.locator("crescendo-app .player .progress").count()==0,"compact progress visible"
  assert page.locator('crescendo-app .player[data-card-id="idle-fixture"]').count()==0
  page.locator('crescendo-app button[data-action=visibility]').click()
  assert page.locator('crescendo-app .player[data-card-id="idle-fixture"]').count()==1
  page.locator('crescendo-app button[data-action=nav][data-id=settings]').click()
  pin=page.locator('crescendo-app input[data-pref=pinned][data-id="idle-fixture"]')
  pin.check();page.locator('crescendo-app button[data-action=save]').click()
  page.locator('crescendo-app .save:not(.dirty)').wait_for()
  page.locator('crescendo-app button[data-action=nav][data-id=players]').click()
  page.locator('crescendo-app button[data-action=visibility]').click()
  assert page.locator('crescendo-app .player[data-card-id="idle-fixture"]').count()==1
  page.locator('crescendo-app button[data-action=nav][data-id=settings]').click()
  pin.uncheck();page.locator('crescendo-app button[data-action=save]').click()
  page.locator('crescendo-app .save:not(.dirty)').wait_for()
  page.locator('crescendo-app button[data-action=nav][data-id=players]').click()
  assert page.locator('crescendo-app .player[data-card-id="idle-fixture"]').count()==0
  assert page.locator('crescendo-app .player button[data-action=up], crescendo-app .player button[data-action=down]').count()==0
  page.locator("crescendo-app .player button.icon[data-action=open]").first.click()
  page.locator("crescendo-app dialog[open]").wait_for()
  assert page.locator("crescendo-app dialog .progress").count()==1
  page.locator("crescendo-app dialog .art .media-art.ready").wait_for()
  page.wait_for_function("""()=>{const x=document.querySelector("crescendo-app").shadowRoot.querySelector("dialog .art .media-art.ready");return x&&x.naturalWidth>0&&Number(getComputedStyle(x).opacity)>.99}""",timeout=5000)
  page.screenshot(path=str(ROOT/"docs/screenshots"/(engine+"-expanded-player.png")))
  page.locator('crescendo-app dialog button[data-action="art-full"]').click()
  assert page.locator("crescendo-app .art-mode").count()==1
  page.locator("crescendo-app dialog .art .media-art.ready").wait_for()
  page.wait_for_function("""()=>{const x=document.querySelector("crescendo-app").shadowRoot.querySelector("dialog .art .media-art.ready");return x&&x.naturalWidth>0&&Number(getComputedStyle(x).opacity)>.99}""",timeout=5000)
  page.screenshot(path=str(ROOT/"docs/screenshots"/(engine+"-art-expanded.png")))
  page.locator('crescendo-app dialog button[data-action="art-full"]').click()
  assert page.locator("crescendo-app .expanded").count()==1
  page.locator('crescendo-app dialog button[data-action="lyrics"]').click()
  page.locator("crescendo-app .lyric-content").wait_for()
  page.locator('crescendo-app dialog button[data-action="close"]').click()
  assert page.locator("crescendo-app dialog .expanded").count()==1
  page.keyboard.press("Escape");assert page.locator("crescendo-app dialog[open]").count()==0
  pin=page.locator('crescendo-app .player[data-card-id="studio-fixture"] button[data-action="focus"]')
  pin.click();assert page.locator("crescendo-app .focused").count()==1
  assert not page.evaluate("fixture.players.find(p=>p.id==='studio-fixture').pinned")
  page.locator('crescendo-app .focused button[data-action=focus]').first.click()
  assert page.locator("crescendo-app .focused").count()==0
  # Participation is independent even when playback would otherwise consolidate two players.
  page.evaluate("fixture.players.find(x=>x.id==='terrace-fixture').main=false; fixture.changeVolume('terrace-fixture',.25)")
  page.wait_for_timeout(400)
  assert page.locator('crescendo-app .player[data-card-id="kitchen-fixture"]').count()==1
  assert page.locator('crescendo-app .player[data-card-id^="group:"]').count()==0
  page.evaluate("fixture.players.find(x=>x.id==='terrace-fixture').main=true; fixture.settings.groups=[]; fixture.changeVolume('terrace-fixture',.22)")
  page.wait_for_timeout(400)
  group=page.locator('crescendo-app .player[data-card-id^="group:"] button.icon[data-action=open]')
  assert group.count()==1
  group.click();page.screenshot(path=str(ROOT/"docs/screenshots/multiroom-group.png"))
  page.keyboard.press("Escape")
  page.evaluate("fixture.settings.groups=[{id:'crescendo-fixture',name:'Evening listening',members:['kitchen-fixture','terrace-fixture'],main:true,mixer:true}];fixture.notify()")
  page.wait_for_timeout(250)
  page.locator("crescendo-app .player button.icon[data-action=open]").first.click()
  page.locator('crescendo-app dialog button[data-action="focus"]').click()
  assert page.locator("crescendo-app .player.focused").count()==1
  page.keyboard.press("Escape")
  page.locator('crescendo-app .focused button[data-action="focus"]').click()
  assert page.locator("crescendo-app .player.focused").count()==0
  page.evaluate("fixture.changeVolume('studio-fixture', .63)")
  page.wait_for_timeout(400)
  assert page.locator('crescendo-app input[data-id="studio-fixture"][data-input="volume"]').input_value()=="63"
  page.locator('crescendo-app .player[data-card-id="studio-fixture"] button.icon[data-action="open"]').click()
  page.locator('crescendo-app dialog button[data-action="queue"]').click()
  page.locator('crescendo-app dialog button[data-action="queue-up"]').wait_for()
  page.locator('crescendo-app dialog button[data-action="queue-up"]').click()
  page.wait_for_timeout(300)
  assert page.evaluate("fixture.commands.some(x=>x.action==='move'&&x.item==='item-2')")
  page.screenshot(path=str(ROOT/"docs/screenshots/queue.png"))
  page.keyboard.press("Escape");page.keyboard.press("Escape")
  page.locator('crescendo-app button[data-action="nav"][data-id="settings"]').click()
  section=page.locator('crescendo-app details[data-section="Players"]')
  section.locator("summary").first.click()
  page.evaluate("fixture.changeVolume('studio-fixture', .51)")
  page.wait_for_timeout(400)
  assert section.get_attribute("open") is None
  section.locator("summary").first.click()
  page.locator('crescendo-app button[data-action="enroll-open"]').click()
  page.locator("crescendo-app dialog input[data-enroll]").first.uncheck()
  page.screenshot(path=str(ROOT/"docs/screenshots"/(engine+"-enroll.png")))
  page.locator('crescendo-app dialog button[data-action="close"]').last.click()
  assert page.locator("crescendo-app .selected-player").count()==8
  page.locator('crescendo-app button[data-action="arrange-open"]').click()
  page.locator('crescendo-app dialog button[data-action="arrange-down"]').first.click()
  page.locator('crescendo-app dialog button[data-action="arrange-done"]').click()
  page.locator('crescendo-app summary').filter(has_text="Player presentation").click()
  preview=page.locator('crescendo-app details[data-section="Player presentation"] .appearance-sample')
  page.locator('crescendo-app select[data-setting=card_appearance]').select_option("gradient")
  assert preview.locator(".player.gradient").count()==1
  preview.locator(".media-art.ready").wait_for()
  assert preview.locator(".player").evaluate("x=>!!x.style.getPropertyValue('--card-palette')")
  page.screenshot(path=str(ROOT/"docs/screenshots"/(engine+"-appearance-preview.png")))
  page.locator('crescendo-app summary').filter(has_text="Crescendo Groups").first.click()
  page.locator('crescendo-app summary').filter(has_text="Evening listening").click()
  editor=page.locator('crescendo-app details[data-section="crescendo-group-crescendo-fixture"]')
  assert editor.locator('input[data-group-assign]:checked').count()==2
  editor.locator('input[data-group-field=name]').fill("Temporary name")
  editor.locator('input[data-group-field=name]').fill("Evening listening")
  assert editor.locator('input[type=number]').count()==0
  page.screenshot(path=str(ROOT/"docs/screenshots"/(engine+"-group-editor.png")))
  page.close()
  # Representative native route changes and reconstruction (simulated HA shell).
  page=go((390,844),"navigation-continuity","native=1")
  page.evaluate("history.replaceState(null,'','/crescendo-media/players');window.dispatchEvent(new Event('location-changed'))")
  for view in ("mixer","history","settings","credits","players","mixer"):
   page.locator(f'crescendo-app button[data-action=nav][data-id="{view}"]').click()
   assert page.evaluate("location.pathname")=="/crescendo-media/"+view
   assert page.locator(f'crescendo-app .shell.view-{view}').count()==1
  page.locator("crescendo-app .channel-name").first.click()
  page.locator('crescendo-app dialog button[data-action="art-full"]').click()
  page.evaluate("""()=>{const old=document.querySelector('crescendo-app'),h=old.hass;old.remove();const fresh=document.createElement('crescendo-app');document.body.append(fresh);fresh.hass=h;}""")
  page.locator("crescendo-app dialog .art-mode").wait_for()
  assert page.locator("crescendo-app .shell.view-mixer").count()==1
  page.locator('crescendo-app dialog button[data-action=close]').click()
  assert page.locator("crescendo-app dialog .expanded").count()==1
  page.locator('crescendo-app dialog button[data-action=close]').click()
  page.evaluate("history.pushState(null,'','/crescendo-media/history');window.dispatchEvent(new Event('location-changed'))")
  assert page.locator("crescendo-app .shell.view-history").count()==1
  page.go_back()
  assert page.locator("crescendo-app .shell.view-mixer").count()==1
  page.close()
  # 0.4 shared dashboard host, nested popup, and no route change.
  page=go((390,844),"dashboard-launcher","theme=dark")
  page.evaluate("""()=>{const card=document.createElement('crescendo-launcher');card.setConfig({popup:'active'});card.hass=document.querySelector('crescendo-app').hass;document.body.append(card)}""")
  page.locator("crescendo-launcher button").click()
  external=page.locator("crescendo-app").last
  external.locator("dialog[open]").wait_for()
  assert external.locator("header").count()==0
  external.locator("dialog button.icon[data-action=open]").first.click()
  external.locator("dialog button[data-action=lyrics]").click()
  external.locator(".lyric-content").wait_for()
  external.locator("dialog button[data-action=close]").click()
  assert external.locator(".expanded").count()==1
  external.locator("dialog button[data-action=close]").click()
  assert external.locator("dialog .grid").count()==1
  external.locator("dialog button[data-action=close]").click()
  assert page.locator("crescendo-app").count()==1
  page.evaluate("""()=>window.dispatchEvent(new CustomEvent("ll-custom",{detail:{crescendo:{popup:"mixer"}}}))""")
  external=page.locator("crescendo-app").last
  external.locator(".master").wait_for()
  assert external.locator("select[data-filter=master-mode]").count()==0
  external.locator("button[data-action=refresh-mixer]").click()
  page.wait_for_timeout(350)
  assert page.evaluate("fixture.refreshes.some(r=>r.manual===true)")
  external.locator("dialog button[data-action=close]").click()
  assert page.locator("crescendo-app").count()==1
  page.close()
  page=go((390,844),"v4-settings","view=settings")
  page.locator('crescendo-app summary').filter(has_text="Player presentation").click()
  preview=page.locator('crescendo-app details[data-section="Player presentation"] .appearance-sample .player')
  for layout in ("balanced","compact","bubble"):
   page.locator('crescendo-app select[data-setting=layout]').select_option(layout)
   assert layout in preview.get_attribute("class")
  for mode in ("classic","artwork","blur","gradient"):
   page.locator('crescendo-app select[data-setting=card_appearance]').select_option(mode)
   assert mode in preview.get_attribute("class")
  for density in ("comfortable","adaptive","dense"):
   page.locator('crescendo-app select[data-setting=density]').select_option(density)
   assert "density-"+density in preview.get_attribute("class")
  page.locator('crescendo-app select[data-setting=layout]').select_option("bubble")
  assert "bubble" in preview.get_attribute("class")
  page.locator('crescendo-app select[data-setting=density]').select_option("dense")
  assert "density-dense" in preview.get_attribute("class")
  assert page.locator("crescendo-app .save").evaluate("el=>el.getBoundingClientRect().bottom<=innerHeight")
  assert page.locator('crescendo-app button[data-action=save]').is_enabled()
  page.wait_for_timeout(300)
  scroll=page.locator("crescendo-app .settings-scroll").evaluate("el=>el.scrollTop")
  page.evaluate("""()=>{const old=document.querySelector('crescendo-app'),h=old.hass;old.remove();const fresh=document.createElement('crescendo-app');fresh.hass=h;document.body.append(fresh)}""")
  page.locator("crescendo-app .save.dirty").wait_for()
  page.wait_for_timeout(400)
  assert abs(page.locator("crescendo-app .settings-scroll").evaluate("el=>el.scrollTop")-scroll)<25
  assert page.locator('crescendo-app select[data-setting=layout]').input_value()=="bubble"
  page.locator('crescendo-app button[data-action=nav][data-id=players]').click()
  page.evaluate("fixture.rejectSave=true")
  page.locator('crescendo-app button[data-action=save-continue]').click()
  page.locator("crescendo-app .toast.error").wait_for()
  assert page.locator("crescendo-app .shell.view-settings").count()==1
  assert page.locator("crescendo-app .save.dirty").count()==1
  page.evaluate("fixture.rejectSave=false")
  page.locator('crescendo-app button[data-action=save-continue]').click()
  page.locator("crescendo-app .shell.view-players").wait_for()
  assert page.locator("crescendo-app .grid .player.bubble.density-dense").count()>0
  page.evaluate("fixture.holdCommands=true")
  mute=page.locator('crescendo-app .player[data-card-id="studio-fixture"] button[data-action=mute]')
  mute.click()
  assert mute.get_attribute("aria-busy")=="true"
  page.evaluate("fixture.players[0].muted=true;fixture.changeVolume('studio-fixture',.44)")
  page.wait_for_timeout(500)
  assert mute.get_attribute("aria-busy") is None
  assert mute.get_attribute("aria-pressed")=="true"
  page.evaluate("fixture.rejectCommands=true")
  mute.click()
  page.wait_for_timeout(300)
  assert mute.get_attribute("aria-busy") is None and mute.get_attribute("aria-pressed")=="true"
  assert page.locator("crescendo-app .toast.error").count()==1
  page.close()
  # Durable history scroll and contextual action across remount and full reload.
  page=go((390,844),"v4-history-restore","view=history&historyLong=1")
  page.locator("crescendo-app .history-record").nth(10).scroll_into_view_if_needed()
  page.locator("crescendo-app .history-record").nth(10).locator("button[data-action=history-menu]").click()
  page.wait_for_timeout(400)
  getscroll="el=>el.scrollTop"
  y=page.locator("crescendo-app .shell").evaluate(getscroll)
  assert y>200 and page.locator("crescendo-app .record-menu").count()==1
  page.evaluate("""()=>{const old=document.querySelector('crescendo-app'),h=old.hass;old.remove();const fresh=document.createElement('crescendo-app');fresh.hass=h;document.body.append(fresh)}""")
  page.locator("crescendo-app .record-menu").wait_for()
  page.wait_for_timeout(350)
  assert abs(page.locator("crescendo-app .shell").evaluate(getscroll)-y)<25
  page.evaluate("""()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));fixture.changeVolume('studio-fixture',.61)}""")
  page.wait_for_timeout(350)
  page.evaluate("""()=>{Object.defineProperty(document,'hidden',{configurable:true,value:false});document.dispatchEvent(new Event('visibilitychange'))}""")
  page.wait_for_timeout(350)
  assert page.locator("crescendo-app .record-menu").count()==1
  assert abs(page.locator("crescendo-app .shell").evaluate(getscroll)-y)<25
  page.reload()
  page.locator("crescendo-app .record-menu").wait_for()
  page.wait_for_timeout(350)
  assert abs(page.locator("crescendo-app .shell").evaluate(getscroll)-y)<25
  page.locator("crescendo-app .record-menu button[data-action=delete-history]").wait_for()
  page.close()
  # Category management and non-mutating group filter.
  page=go((390,844),"v4-categories","view=settings")
  page.locator('crescendo-app summary').filter(has_text="Manage categories").click()
  page.once("dialog",lambda d:d.accept("Listening test"))
  page.locator('crescendo-app .category-library button[data-action=category-add]').click()
  row=page.locator("crescendo-app .category-library .row").filter(has_text="Listening test")
  row.wait_for()
  cid=row.locator("button[data-action=category-menu]").get_attribute("data-id")
  row.locator("button[data-action=category-menu]").click()
  page.once("dialog",lambda d:d.accept("Listening renamed"))
  row.locator("button[data-action=category-rename]").click()
  page.locator("crescendo-app .category-library .row").filter(has_text="Listening renamed").wait_for()
  page.locator('crescendo-app details[data-section="player-studio-fixture"] summary').click()
  page.locator(f'crescendo-app details[data-section="player-studio-fixture"] input[data-category-assign="{cid}"]').check()
  page.locator('crescendo-app button[data-action=save]').click()
  page.locator("crescendo-app .save:not(.dirty)").wait_for()
  page.locator('crescendo-app button[data-action=nav][data-id=players]').click()
  page.locator('crescendo-app select[data-filter=category]').select_option("category:"+cid)
  assert page.locator("crescendo-app .grid .player").count()==1
  page.locator('crescendo-app select[data-filter=category]').select_option("All")
  page.locator('crescendo-app select[data-filter=speaker-group]').select_option("crescendo-group:crescendo-fixture")
  assert page.locator("crescendo-app .grid .player").count()==2
  assert page.evaluate("fixture.commands.length")==0
  page.locator('crescendo-app button[data-action=nav][data-id=settings]').click()
  page.locator(f'crescendo-app .category-library button[data-action=category-menu][data-id="{cid}"]').click()
  page.once("dialog",lambda d:d.accept())
  page.locator(f'crescendo-app .category-library button[data-action=category-delete][data-id="{cid}"]').click()
  page.locator('crescendo-app button[data-action=save]').click()
  page.locator("crescendo-app .save:not(.dirty)").wait_for()
  assert page.evaluate(f"fixture.settings.players['studio-fixture'].visible && !fixture.settings.players['studio-fixture'].categories.includes('{cid}')")
  page.close()
  # Bounded desktop mixer and shared popup container.
  for n in (1,3,5,10,20,40):
   page=go((2880,650),f"desktop-mixer-{n}",f"view=mixer&count={n}")
   channels=page.locator("crescendo-app .channel")
   assert channels.count()==n
   boxes=channels.evaluate_all("els=>els.map(e=>{const r=e.getBoundingClientRect();return {w:r.width,y:r.y,x:r.x,h:r.height}})")
   assert all(abs(x["w"]-130)<1 for x in boxes),boxes
   assert abs(page.locator("crescendo-app .master").bounding_box()["width"]-682)<2
   assert len(set(x["y"] for x in boxes))==(2 if n==40 else 1),boxes
   if n==40:
    channels.first.hover();page.mouse.wheel(0,600);page.wait_for_timeout(200)
    assert page.locator("crescendo-app .shell").evaluate("el=>el.scrollTop")>100
   page.close()
  page=go((1440,850),"desktop-mixer-popup","count=20")
  page.locator("crescendo-app button[data-action=mixer-popup]").click()
  popup=page.locator("crescendo-app dialog")
  assert abs(popup.locator(".channel").first.bounding_box()["width"]-130)<1
  popup.locator(".channel").first.hover();page.mouse.wheel(0,650);page.wait_for_timeout(200)
  assert popup.evaluate("el=>el.scrollTop")>100
  page.screenshot(path=str(ROOT/"docs/screenshots"/(engine+"-desktop-mixer-popup.png")))
  popup.locator("button[data-action=close]").click()
  page.evaluate("""()=>{const card=document.createElement('crescendo-launcher');card.setConfig({popup:'mixer'});card.hass=document.querySelector('crescendo-app').hass;document.body.append(card)}""")
  page.evaluate("""()=>window.dispatchEvent(new CustomEvent("ll-custom",{detail:{crescendo:{popup:"mixer"}}}))""")
  ex=page.locator("crescendo-app").last
  ex.locator("dialog[open]").wait_for()
  assert abs(ex.locator(".channel").first.bounding_box()["width"]-130)<1
  page.set_viewport_size({"width":390,"height":844})
  page.wait_for_timeout(300)
  assert ex.locator(".channel").first.bounding_box()["width"]<=114
  ex.locator("dialog button[data-action=close]").click()
  page.close()
  for n in (2,3,4,5,6):
   page=go((1800,950),f"desktop-cols-{n}",f"count=12&cols={n}&theme=dark")
   cards=page.locator("crescendo-app .grid .player")
   boxes=cards.evaluate_all("els=>els.map(e=>{const r=e.getBoundingClientRect();return {w:r.width,y:r.y}})")
   assert sum(abs(x["y"]-boxes[0]["y"])<2 for x in boxes)==n,(n,boxes)
   assert max(x["w"] for x in boxes)<=(465.5 if n<4 else 388.36 if n==4 else 287.28 if n==5 else 239.4)+1
   assert cards.first.locator("input[data-input=volume]").is_visible()
   assert cards.first.locator("button[data-action=focus]").is_visible()
   assert cards.first.locator("button.icon[data-action=open]").is_visible()
   page.close()
  # Two slots, oldest replacement, existing string migration, independent sizing.
  page=go((1600,900),"desktop-focus","count=10&cols=3")
  page.add_init_script("localStorage.setItem('crescendo.focus.v3:local', JSON.stringify('test-0'))")
  page.reload();page.locator("crescendo-app .focused").first.wait_for()
  assert page.locator("crescendo-app .focused").count()==1
  c=page.locator('crescendo-app .grid .player[data-card-id="test-1"]')
  c.locator("button.icon[data-action=open]").click()
  assert page.locator("crescendo-app .focused").count()==1
  assert page.locator("crescendo-app dialog button[data-action=focus]").get_attribute("aria-pressed")=="false"
  page.locator("crescendo-app dialog button[data-action=focus]").click()
  assert page.locator("crescendo-app .focused").count()==2
  assert page.locator("crescendo-app dialog button[data-action=focus]").get_attribute("aria-pressed")=="true"
  page.keyboard.press("Escape")
  focused=page.locator("crescendo-app .focused")
  assert focused.count()==2
  assert page.locator("crescendo-app .grid").bounding_box()["x"]>focused.first.bounding_box()["x"]
  page.locator('crescendo-app .grid [data-card-id="test-2"] button[data-action=focus]').click()
  assert focused.count()==2 and page.locator('crescendo-app .focused[data-card-id="test-0"]').count()==0
  assert page.locator('crescendo-app .grid [data-card-id="test-0"]').count()==1
  sizes=focused.evaluate_all("els=>els.map(x=>x.getBoundingClientRect().width)")
  page.screenshot(path=str(ROOT/"docs/screenshots"/(engine+"-desktop-focus.png")))
  page.locator("crescendo-app button[data-action=nav][data-id=settings]").click()
  page.locator("crescendo-app summary").filter(has_text="Player presentation").click()
  page.locator("crescendo-app select[data-setting=desktop_columns]").select_option("6")
  assert page.locator("crescendo-app .appearance-sample.desktop-cols-6").count()>0
  assert page.locator("crescendo-app .save.dirty").count()==1
  page.locator("crescendo-app button[data-action=save]").click()
  page.locator("crescendo-app .save:not(.dirty)").wait_for()
  page.locator("crescendo-app button[data-action=nav][data-id=players]").click()
  assert focused.evaluate_all("els=>els.map(x=>x.getBoundingClientRect().width)")==sizes
  assert page.locator("crescendo-app .grid.desktop-cols-6").count()==1
  # Browser remount with unchanged backend fixture (reload resets synthetic configuration).
  page.evaluate("""()=>{const old=document.querySelector('crescendo-app'),h=old.hass;old.remove();const fresh=document.createElement('crescendo-app');document.body.append(fresh);fresh.hass=h}""")
  focused.first.wait_for();assert focused.count()==2
  page.close()
  # Long list selection, group filter, scoped master and shared popup.
  page=go((390,844),"v5-mixer","view=mixer")
  page.locator('crescendo-app select[data-filter=mixer]').select_option("crescendo-group:crescendo-fixture")
  assert page.locator("crescendo-app .channel").count()==2
  assert page.evaluate("fixture.commands.length")==0
  page.locator('crescendo-app .channel button[data-action=refresh-player]').first.click()
  page.wait_for_timeout(300)
  assert page.evaluate("fixture.refreshes.some(x=>x.manual&&x.ids.length===1&&x.ids[0]==='kitchen-fixture')")
  page.locator('crescendo-app button[data-action=refresh-mixer]').click()
  page.wait_for_timeout(300)
  assert page.evaluate("fixture.refreshes.some(x=>x.manual&&x.ids.length===2)")
  page.locator('crescendo-app .channel-top button[data-action=open]').first.click()
  page.locator('crescendo-app dialog .expanded').wait_for()
  page.keyboard.press("Escape")
  assert page.locator('crescendo-app select[data-filter=mixer]').input_value()=="crescendo-group:crescendo-fixture"
  slider=page.locator('crescendo-app input[data-input=master]')
  slider.press("ArrowRight");page.wait_for_timeout(300)
  assert page.evaluate("fixture.commands.some(x=>x.ids?.length===2 && x.ids.includes('kitchen-fixture') && x.ids.includes('terrace-fixture'))")
  page.close()
  page=go((390,844),"v5-group")
  page.evaluate("fixture.consolidated=[{id:'crescendo-fixture',members:['kitchen-fixture','terrace-fixture'],ready:true}];fixture.notify()")
  group=page.locator('crescendo-app .grid [data-card-id="crescendo-group:crescendo-fixture"]')
  group.wait_for()
  assert page.locator('crescendo-app .grid [data-card-id="kitchen-fixture"]').count()==0
  group.locator('button[data-action=group-members]').click()
  assert page.locator("crescendo-app dialog .grid .player").count()==2
  page.evaluate("fixture.consolidated=[]; fixture.players.find(p=>p.id==='terrace-fixture').state='idle';fixture.notify()")
  page.wait_for_timeout(350)
  assert page.locator("crescendo-app dialog .grid .player").count()==2
  page.keyboard.press("Escape")
  assert page.locator('crescendo-app .grid [data-card-id="kitchen-fixture"]').count()==1
  page.close()
  page=go((390,844),"v5-selection","view=settings&count=40")
  page.locator('crescendo-app button[data-action=enroll-open]').click()
  ls=page.locator("crescendo-app dialog .enrollment")
  ls.evaluate("el=>el.scrollTop=el.scrollHeight")
  page.wait_for_timeout(100)
  y=ls.evaluate("el=>el.scrollTop")
  ls.locator("input").last.uncheck()
  assert ls.evaluate("el=>el.scrollTop")==y and y>100
  page.keyboard.press("Escape")
  page.locator('crescendo-app summary').filter(has_text="Navigation Bar Card Integration").click()
  page.locator('crescendo-app summary').filter(has_text="Top navigation bar").click()
  page.locator('crescendo-app textarea[data-nav-side=top]').fill("type: custom:floating-nav-bar")
  page.locator('crescendo-app button[data-action=nav-validate][data-id=top]').click()
  assert "not loaded" in page.locator('crescendo-app [data-nav-status=top]').inner_text()
  page.evaluate("""customElements.define('floating-nav-bar',class extends HTMLElement{setConfig(c){this.config=c;this.textContent='Fixture navigation'}set hass(h){this._hass=h}})""")
  page.locator('crescendo-app button[data-action=nav-preview][data-id=top]').click()
  page.locator('crescendo-app [data-nav-preview=top] floating-nav-bar').wait_for()
  page.locator('crescendo-app input[data-nav-side=top][data-nav-field=enabled]').check()
  page.locator('crescendo-app input[data-nav-side=top][data-nav-field=clearance]').check()
  page.locator('crescendo-app input[data-nav-side=top][data-nav-field=mobile]').fill("30")
  page.locator('crescendo-app button[data-action=save]').click()
  page.locator("crescendo-app .save:not(.dirty)").wait_for()
  page.locator("crescendo-app .hosted-navigation.top floating-nav-bar").wait_for()
  page.close()
  # 0.5.1 uniform cards: preserve dimensions and controls through state changes.
  page=go((1600,900),"v51-uniform","count=7&cols=5&theme=dark")
  page.evaluate("""()=>{const p=fixture.players[1];Object.assign(p,{name:'An exceptionally long player name that must not expand its card',title:'Very long recording title repeated repeated repeated',artist:'An extraordinarily long artist name',volume:null,volume_status:'unknown',state:'idle'});fixture.players[1].pinned=true;fixture.notify()}""")
  cards=page.locator("crescendo-app .grid .player")
  cards.nth(1).locator(".volume-label").wait_for()
  dims=cards.evaluate_all("els=>els.map(e=>({w:e.offsetWidth,h:e.offsetHeight}))")
  assert len({(x["w"],x["h"]) for x in dims})==1,dims
  assert cards.nth(1).locator("input[data-input=volume]").count()==0
  assert cards.nth(1).locator("button[data-action=refresh-player]").is_visible()
  assert cards.first.locator("input[data-input=volume]").is_visible()
  assert cards.nth(1).locator(".marquee.overflowing").count()>0
  assert cards.evaluate_all("els=>els.every(e=>{const p=e.querySelector('[data-action=focus]').getBoundingClientRect(),x=e.querySelector('button.icon[data-action=open]').getBoundingClientRect();return x.left>=p.right-1&&Math.abs(x.top-p.top)<2})")
  page.screenshot(path=str(ROOT/"docs/screenshots"/(engine+"-uniform-volume.png")))
  page.close()
  page=go((390,844),"v51-multirow","view=mixer&count=11")
  assert page.locator("crescendo-app .master .signature").inner_text()=="All Players Mix"
  channels=page.locator("crescendo-app .channel")
  assert channels.evaluate_all("""els=>els.every(e=>{const track=e.querySelector('.vertical .fader-track').getBoundingClientRect(),r=e.querySelector('[data-action=refresh-player]').getBoundingClientRect();return Math.abs(track.x+track.width/2-r.x-r.width/2)<1})""")
  assert channels.evaluate_all("els=>new Set(els.map(x=>x.offsetTop)).size>1")
  page.locator("crescendo-app select[data-filter=mixer]").select_option("Active")
  assert page.locator("crescendo-app .master .signature").inner_text()=="Active Players Mix"
  page.close()
  page=go((390,844),"v51-modal","count=12")
  page.locator("crescendo-app .grid .player").nth(5).scroll_into_view_if_needed()
  shell=page.locator("crescendo-app .shell")
  y=shell.evaluate("e=>e.scrollTop")
  page.locator("crescendo-app .grid .player").nth(5).locator(".art").click()
  page.locator("crescendo-app .art-mode").wait_for()
  assert shell.evaluate("e=>getComputedStyle(e).overflowY")=="hidden"
  page.keyboard.press("Escape")
  assert abs(shell.evaluate("e=>e.scrollTop")-y)<3
  page.close()
  page=go((390,844),"v51-keyboard","")
  page.locator('crescendo-app [data-card-id="studio-fixture"] button.icon[data-action=open]').click()
  d=page.locator("crescendo-app dialog")
  field=d.locator("input[data-echo]")
  field.fill("Fixture command")
  page.set_viewport_size({"width":390,"height":450})
  field.focus();page.wait_for_timeout(450)
  assert field.evaluate("e=>{const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight+1}")
  d.locator('button[data-action=echo-send]').click()
  toast=d.locator(".toast")
  toast.wait_for()
  page.wait_for_function("""()=>{const e=document.querySelector("crescendo-app")?.shadowRoot.querySelector("dialog .toast");if(!e)return false;const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight+1}""")
  assert "submitted" in toast.inner_text()
  page.screenshot(path=str(ROOT/"docs/screenshots"/(engine+"-keyboard-toast.png")))
  page.set_viewport_size({"width":390,"height":844})
  d.locator('button[data-action=lyrics]').click()
  link=d.locator(".genius-link").first
  link.wait_for()
  assert link.get_attribute("href").startswith("https://genius.com/")
  assert link.evaluate("e=>getComputedStyle(e).textDecorationLine")=="none"
  page.keyboard.press("Escape")
  page.keyboard.press("Escape")
  page.close()
  assert not errors,errors
  browser.close()
 print("PASS: 10 viewport/view screenshots; compact progress absent, popup dismissal, group presentation, manual focus, external volume update; no document/card overflow or JS errors")
finally:server.terminate();server.wait()
