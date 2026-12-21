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
  browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),args=["--no-sandbox"])
  errors=[]
  def go(viewport,name,query="",full=True):
   page=browser.new_page(viewport={"width":viewport[0],"height":viewport[1]},device_scale_factor=1)
   page.on("pageerror",lambda error:errors.append(str(error)))
   page.goto("http://127.0.0.1:8765/tests/demo.html?"+query)
   page.locator("crescendo-app .shell .version").wait_for()
   page.wait_for_timeout(600)
   assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"),(name,"document overflow")
   assert page.locator("crescendo-app .shell").evaluate("(x)=>x.scrollWidth<=x.clientWidth+1"),(name,"shell overflow")
   over=page.locator("crescendo-app .player").evaluate_all("(els)=>els.filter(x=>x.scrollWidth>x.clientWidth+2).length")
   assert not over,(name,"player overflow",over)
   bad=page.locator("crescendo-app button:not(.open)").evaluate_all("""els=>els.filter(x=>{const s=getComputedStyle(x);const r=x.getBoundingClientRect();return r.width>0&&r.height>0&&(Number.parseFloat(s.borderTopLeftRadius)<Math.min(r.width,r.height)/2-1&&s.borderTopLeftRadius!=='50%')}).map(x=>x.textContent)""")
   assert not bad,(name,"button geometry",bad)
   page.screenshot(path=str(ROOT/"docs/screenshots"/(name+".png")),full_page=full)
   return page
  for size,name,q in [((1440,900),"desktop-light",""),((1280,800),"tablet-landscape","theme=dark"),((800,1280),"tablet-portrait","theme=light"),((390,844),"mobile","theme=dark"),((1440,900),"artwork-responsive","theme=dark&mode=artwork"),((390,844),"mobile-mixer","view=mixer&theme=dark"),((1280,800),"mixer","view=mixer"),((1024,768),"history","view=history"),((390,844),"settings-mobile","view=settings"),((1000,700),"credits","view=credits")]:
   page=go(size,name,q);page.close()
  page=go((800,1000),"popup-base","theme=dark")
  assert page.locator("crescendo-app .player .progress").count()==0,"compact progress visible"
  page.locator("crescendo-app .player button[data-action=open]").first.click()
  page.locator("crescendo-app dialog[open]").wait_for()
  assert page.locator("crescendo-app dialog .progress").count()==1
  page.screenshot(path=str(ROOT/"docs/screenshots/expanded-player.png"))
  page.keyboard.press("Escape");assert page.locator("crescendo-app dialog[open]").count()==0
  group=page.locator('crescendo-app .player[data-card-id^="group:"] button[data-action=open]')
  assert group.count()==1
  group.click();page.screenshot(path=str(ROOT/"docs/screenshots/multiroom-group.png"))
  page.keyboard.press("Escape")
  page.locator("crescendo-app .player button[data-action=open]").first.click()
  page.locator('crescendo-app dialog button[data-action="focus"]').click()
  assert page.locator("crescendo-app .player.focused").count()==1
  page.locator('crescendo-app button[data-action="unfocus"]').click()
  assert page.locator("crescendo-app .player.focused").count()==0
  page.evaluate("fixture.changeVolume('studio-fixture', .63)")
  page.wait_for_timeout(400)
  assert page.locator('crescendo-app input[data-id="studio-fixture"][data-input="volume"]').input_value()=="63"
  page.locator('crescendo-app .player[data-card-id="studio-fixture"] button[data-action="open"]').click()
  page.locator('crescendo-app dialog button[data-action="queue"]').click()
  page.locator('crescendo-app dialog button[data-action="queue-up"]').wait_for()
  page.locator('crescendo-app dialog button[data-action="queue-up"]').click()
  page.wait_for_timeout(300)
  assert page.evaluate("fixture.commands.some(x=>x.action==='move'&&x.item==='item-2')")
  page.screenshot(path=str(ROOT/"docs/screenshots/queue.png"))
  page.keyboard.press("Escape")
  page.locator('crescendo-app button[data-action="nav"][data-id="settings"]').click()
  page.locator('crescendo-app summary').filter(has_text="Speaker group presets").click()
  page.locator('crescendo-app summary').filter(has_text="Evening listening").click()
  member=page.locator("crescendo-app .preset-member").filter(has=page.locator("input[type=number]")).first
  for width in (800,390):
   page.set_viewport_size({"width":width,"height":1000})
   assert member.locator("label").evaluate("(x)=>x.getBoundingClientRect().width >= 100"),"preset member label clipped"
   assert member.evaluate("(x)=>x.scrollWidth<=x.clientWidth+2"),"preset controls overflow"
  page.set_viewport_size({"width":800,"height":1000})
  page.locator('crescendo-app button[data-action="favorite-open"]').click()
  page.locator('crescendo-app dialog button[data-action="favorite-select"]').click()
  assert page.locator('crescendo-app').get_by_text("Fixture favorite").count()==1
  page.screenshot(path=str(ROOT/"docs/screenshots/preset-favorite.png"))
  page.close()
  assert not errors,errors
  browser.close()
 print("PASS: 10 viewport/view screenshots; compact progress absent, popup dismissal, group presentation, manual focus, external volume update; no document/card overflow or JS errors")
finally:server.terminate();server.wait()
