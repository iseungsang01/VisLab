from playwright.sync_api import sync_playwright
from pathlib import Path
from tempfile import TemporaryDirectory
import os,json
with sync_playwright() as p, TemporaryDirectory() as folder:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--enable-unsafe-swiftshader'])
 t=b.new_page(viewport={'width':1440,'height':900})
 errors=[]
 t.on('pageerror',lambda e: errors.append(str(e)))
 t.on('console',lambda msg: print(msg.text[:200]) if msg.type=='error' else None)
 t.set_default_timeout(30000)
 t.goto(os.getenv('VISLAB_URL') or Path('offline/index.html').resolve().as_uri())
 t.wait_for_selector('#objects button')
 t.wait_for_timeout(400)
 t.screenshot(path='studio.jpg',quality=94)
 def save(btn):
  with t.expect_download() as d:t.click(btn)
  f=Path(folder)/d.value.suggested_filename
  d.value.save_as(f)
  assert f.stat().st_size>100
  return f
 def load(f):
  t.evaluate("document.getElementById('toast').textContent=''")
  t.set_input_files('#file',f)
  t.wait_for_function("document.getElementById('toast').textContent.includes('완료')")
 def count(n):t.wait_for_function("n=>document.querySelectorAll('#objects button').length===n",arg=n,timeout=8000)
 count(8)
 for ext in ['PNG','STL','OBJ','GLB']:
  t.select_option('#format',ext)
  f=save('#out')
  print(ext,f.stat().st_size)
  if ext!='PNG':
   load(f);count(9);t.click('#undo');count(8)
 t.select_option('#preset','empty')
 count(0)
 t.locator('#add button').first.click()
 t.locator('#add button').nth(1).click()
 t.locator('.xyz input').first.fill('.45');t.keyboard.press('Tab')
 for k in range(3):
  t.locator('#operand + div button').nth(k).click();count(1)
  if k<2:t.click('#undo');count(2)
 t.click('#copy');count(2);t.click('#remove');count(1)
 t.click('#undo');count(2);t.click('#redo');count(1)
 for typ in ['extrude','lathe']:
  t.click('#sketch');t.select_option('#shape',typ)
  for x,y in [(35,240),(145,205),(100,90),(60,100)]:t.locator('#pad').click(position={'x':x,'y':y})
  t.click('#apply')
 count(3)
 t.select_option('#scheme',index=1)
 f=save('#save')
 t.select_option('#preset','empty');load(f);count(3)
 before=json.loads(f.read_bytes())
 after=json.loads(save('#save').read_bytes())
 for key in ['models','scheme','power','exp','bg']:assert before[key]==after[key],key
 clock=Path('skills/vislab-modeling/assets/clock.json')
 t.select_option('#preset','clock');count(21)
 load(clock);count(21)
 t.wait_for_timeout(500)
 t.screenshot(path='clock.jpg',quality=94)
 assert json.loads(save('#save').read_bytes())['models']==json.loads(clock.read_bytes())['models']
 t.locator('#objects button').nth(1).click()
 t.set_viewport_size({'width':390,'height':844});t.wait_for_timeout(300)
 assert t.evaluate('document.body.scrollWidth')==390
 t.screenshot(path='mobile.jpg',full_page=True)
 b.close()
 assert not errors,errors

