"""Synthetic browser tests, not a running Home Assistant or physical device."""
from pathlib import Path
import subprocess,sys,time,os
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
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
  page.close()
  assert not errors,errors
  browser.close()
 print("PASS: 10 viewport/view screenshots; compact progress absent, popup dismissal, group presentation, manual focus, external volume update; no document/card overflow or JS errors")
finally:server.terminate();server.wait()
