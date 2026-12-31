from playwright.sync_api import sync_playwright
from pathlib import Path
import os,sys
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),args=['--enable-gpu'])
 t=b.new_page(viewport={'width':1440,'height':900})
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 t.goto(sys.argv[1] if len(sys.argv)>1 else Path('offline/campus.html').resolve().as_uri())
 t.evaluate('()=>window.__worldTaste.ready')
 def eye():return [float(v) for v in t.locator('canvas').first.get_attribute('data-eye').split(',')]
 def walk(key,axis,goal,direction):
  t.keyboard.down(key)
  t.wait_for_function('([axis,goal,dir])=>(Number(document.querySelector("canvas").dataset.eye.split(",")[axis])-goal)*dir>=0',arg=[axis,goal,direction],timeout=20000)
  t.keyboard.up(key)
  print(eye(),flush=True)
 def shot(n):
  t.wait_for_timeout(340);print(n,eye())
 shot('start')
 t.keyboard.down('Shift')
 walk('a',0,-10,-1)
 t.click('#reset')
 t.keyboard.down('Shift')
 walk('w',1,-9,-1)
 t.mouse.move(600,400);t.mouse.down();t.mouse.move(600,345);t.mouse.up()
 shot('pool')
 walk('d',0,14.7,1)
 walk('w',1,-24,-1)
 shot('sidewalk')
 walk('w',1,-50,-1)
 shot('junction')
 walk('w',1,-80,-1)
 shot('end')
 t.keyboard.up('Shift')
 assert not errors,errors
 b.close()
