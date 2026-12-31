"""Exercise free movement, collision, idle and mobile controls on the WebGL scene."""
from pathlib import Path
import os, sys
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--enable-gpu'])
    t=browser.new_page(viewport={'width':1920,'height':1080})
    errors=[]
    t.on('pageerror',lambda e:errors.append(str(e)))
    t.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
    url=sys.argv[1] if len(sys.argv)>1 else Path('offline/campus.html').resolve().as_uri()
    def load(query):
        t.goto(url+query)
        t.evaluate('()=>window.__worldTaste.ready')
        t.wait_for_timeout(480)
    def eye():
        return list(map(float,t.locator('canvas').first.get_attribute('data-eye').split(',')))
    load('')
    assert eye()==[1,-29]
    assert not t.locator('#play,#speed,#distance,#next,#prev,#mapStrip').count()
    if len(sys.argv)==1:t.screenshot(path='tour-screen.jpg',quality=94)
    t.keyboard.down('w')
    print(t.evaluate("""async()=>{
       const c=document.querySelector('canvas'),gl=c.getContext('webgl2'),clear=gl.clear.bind(gl)
       const frames=[],startWidth=c.width
       let low=c.width
       gl.clear=(...args)=>{if(!gl.getParameter(gl.FRAMEBUFFER_BINDING)){frames.push(performance.now());low=Math.min(low,c.width)}return clear(...args)}

       await new Promise(r=>setTimeout(r,4100))
       const f=frames.slice(8)
       if(f.length<2)throw Error('No motion')
       return {renderer:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),fps:Math.round(10000*(f.length-1)/(f.at(-1)-f[0]))/10,frames:f.length,startWidth,low}
    }"""),flush=True)
    t.keyboard.up('w')
    assert eye()[1]>-23
    end=eye()
    t.wait_for_timeout(200)
    assert eye()==end
    def move(key,ms=370):
        start=eye()
        t.keyboard.down(key)
        t.wait_for_timeout(ms)
        t.keyboard.up(key)
        end=eye()
        t.wait_for_timeout(100)
        assert eye()==end
        return [v-u for u,v in zip(start,end)]
    assert move('w')[1]>.3
    assert move('s')[1]<-.3
    assert move('a')[0]>.3
    assert move('d')[0]<-.3
    t.keyboard.down('Shift')
    t.keyboard.down('a')
    start=eye()
    t.keyboard.down('w')
    t.wait_for_timeout(450)
    t.keyboard.up('w')
    t.keyboard.up('a')
    t.keyboard.up('Shift')
    assert eye()[0]>start[0]+.55 and eye()[1]>start[1]+.55
    load('?cam=away')
    if len(sys.argv)==1:t.screenshot(path='map.jpg',quality=94)
    move('w')
    assert eye()[1]>-28.9
    assert t.locator('#tour').evaluate('el=>!el.hidden')
    load('?cam=walk&play=1')
    assert eye()==[1,-29]
    t.wait_for_timeout(360)
    assert eye()==[1,-29]
    load('?cam=walk&view=road')
    if len(sys.argv)==1:t.screenshot(path='road-view.jpg',quality=94)
    assert move('w')[1]<-.3
    move('w',2100)
    t.mouse.move(600,400)
    t.mouse.down()
    t.mouse.move(334,400)
    t.mouse.up()
    t.keyboard.down('Shift')
    move('w',1450)
    t.keyboard.up('Shift')
    print("Collision",eye())
    assert 21.89<=eye()[0]<=22.3
    t.set_viewport_size({"width":390,"height":844})
    t.click('#reset')
    pad=t.locator('#tour').bounding_box()
    t.mouse.move(pad['x']+52,pad['y']+12)
    t.mouse.down()
    t.wait_for_timeout(420)
    t.mouse.up()
    end=eye()
    t.wait_for_timeout(150)
    assert end[1]>-28.73 and eye()==end
    print("Mobile joystick",end)
    assert not errors,errors
    browser.close()
