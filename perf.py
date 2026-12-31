from playwright.sync_api import sync_playwright
import os,sys
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
server=ThreadingHTTPServer(('127.0.0.1',0),Quiet)
Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:%d/'%server.server_port
if __name__=='__main__':
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--enable-gpu','--ignore-gpu-blocklist'])
  for path in sys.argv[1:] or ['index.html','campus.html?hud=0&cam=hero']:
   t=b.new_page(viewport={'width':1920,'height':1080})
   t.on('pageerror',lambda e:print(e))
   bad=[]
   t.on('response',lambda response:bad.append(response.url) if response.status>=400 else None)
   t.goto(url+path)
   t.wait_for_selector('canvas:visible')
   t.wait_for_timeout(2200)
   assert not bad,bad
   resources=t.evaluate("performance.getEntriesByType('resource').map(x=>x.name)")
   if path.startswith('index'):assert not any('.jpg' in n or '.hdr' in n for n in resources)
   if path.startswith('campus'):assert sum('.jpg' in n for n in resources)>=9 and any('.hdr' in n for n in resources)
   area=t.locator('canvas:visible').first.bounding_box()
   t.mouse.move(area['x']+100,350);t.mouse.down()
   print(path,t.evaluate("""async()=>{
    const c=document.querySelector('canvas'),gl=c.getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info')
    const pointer=(type,x)=>c.dispatchEvent(new PointerEvent(type,{pointerType:'mouse',buttons:1,pointerId:1,clientX:x,clientY:350,bubbles:true}))
    let stamps=[],min=c.width,full=c.width
    const rect=c.getBoundingClientRect(),left=rect.left+100
    let frames=[]
    const clear=gl.clear.bind(gl)
    gl.clear=(...args)=>{if(!gl.getParameter(gl.FRAMEBUFFER_BINDING))frames.push(performance.now());return clear(...args)}
    for(let i=0;i<330;i++){
     await new Promise(requestAnimationFrame)
     if(i>=24){stamps.push(performance.now());min=Math.min(min,c.width)}
     pointer('pointermove',left+100*Math.sin(i*.035))
    }
    frames=frames.slice(5); if(frames.length<10)throw Error('no frames '+frames.length)
    await new Promise(r=>setTimeout(r,400))
    return {renderFPS:Math.round((frames.length-1)*10000/(frames.at(-1)-frames[0]))/10,frames:frames.length,renderer:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),p95FrameMs:frames.slice(1).map((x,i)=>x-frames[i]).sort((a,b)=>a-b)[Math.floor((frames.length-1)*.95)],full,min,rest:c.width,bytes:performance.getEntriesByType('resource').reduce((s,x)=>s+x.encodedBodySize,0)}
   }"""),flush=True)
   t.mouse.up();t.close()
  b.close()
