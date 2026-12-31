"""Exercise overview pins and count visible WebGL renders during automatic travel."""
from pathlib import Path
import os, sys
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--enable-gpu'])
    t=browser.new_page(viewport={'width':1920,'height':1080})
    errors=[]
    t.on('pageerror',lambda e:errors.append(str(e)))
    t.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
    t.goto((sys.argv[1] if len(sys.argv)>1 else Path('offline/campus.html').resolve().as_uri())+'?cam=away')
    t.evaluate('()=>window.__worldTaste.ready')
    t.wait_for_timeout(450)
    t.screenshot(path='map.jpg',quality=95)
    assert t.locator('#labels button').evaluate_all('els=>els.length===4 && els.every(el=>{const r=el.getBoundingClientRect(),a=el.closest("#stage").getBoundingClientRect();return r.bottom<=a.bottom && r.top>=a.top && r.left>=a.left && r.right<=a.right})')
    t.locator('#labels button').nth(2).click(timeout=4500)
    assert t.locator('#distanceText').inner_text()=='67%'
    t.click('#prev')
    assert t.locator('#distanceText').inner_text()=='33%'
    t.click('#prev')
    t.wait_for_timeout(400)
    t.screenshot(path='tour-screen.jpg',quality=94)
    t.select_option('#speed','2')
    print(t.evaluate("""async()=>{
       const c=document.querySelector('canvas'),gl=c.getContext('webgl2'),clear=gl.clear.bind(gl)
       const frames=[],startWidth=c.width
       let low=c.width
       gl.clear=(...args)=>{if(!gl.getParameter(gl.FRAMEBUFFER_BINDING)){frames.push(performance.now());low=Math.min(low,c.width)}return clear(...args)}
       document.getElementById('play').click()
       await new Promise(r=>setTimeout(r,4100))
       const f=frames.slice(8)
       if(f.length<2)throw Error('No motion')
       return {renderer:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),fps:Math.round(10000*(f.length-1)/(f.at(-1)-f[0]))/10,frames:f.length,startWidth,low}
    }"""),flush=True)
    t.wait_for_function("document.getElementById('distanceText').textContent==='100%'",timeout=18000)
    t.click('#aim')
    t.get_by_text('정문 광장',exact=True).first.click()
    assert t.locator('#tour').is_hidden()
    t.goto((sys.argv[1] if len(sys.argv)>1 else Path('offline/campus.html').resolve().as_uri())+'?cam=walk&play=1')
    t.wait_for_function("document.querySelector('#play').textContent==='일시정지'")
    t.click('#play')
    assert not errors,errors
    browser.close()
