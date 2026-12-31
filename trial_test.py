"""Recheck the fixed-camera profile and exercise the interactive comparison."""
from pathlib import Path
import os,sys
from playwright.sync_api import sync_playwright

targets={'tower':[.434,.325,.311]}
url=sys.argv[1] if len(sys.argv)>1 else Path('offline/examples.html').resolve().as_uri()
with sync_playwright() as api:
    browser=api.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--enable-gpu'])
    page=browser.new_page(viewport={'width':1440,'height':900})
    errors=[]
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
    for name,ref in targets.items():
        scores=[]
        for stage in range(3):
            page.goto(url+f'?capture&case={name}&stage={stage}')
            page.wait_for_function('Array.isArray(window.ratios)',timeout=13000)
            a=page.evaluate('window.ratios')
            assert len(a)==len(ref)
            scores.append(sum(abs(x-y) for x,y in zip(a,ref))*100/len(ref))
            print(name,stage,a,round(scores[-1],2))
        assert scores[-1]<scores[0]
    page.goto(url)
    for width in [1440,390]:
        page.set_viewport_size(dict(width=width,height=880))
        page.click('#home')
        page.evaluate("()=>document.querySelector('#photo').decode()")
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        if len(sys.argv)==1:page.screenshot(path=f'checks/tower-{width}.jpg',full_page=True)
        page.click('#compare')
        assert page.locator('canvas:visible').count()==2
        def frames():
            return page.evaluate('Array.from(document.querySelectorAll("canvas"),c=>c.toDataURL())')
        start=frames()
        page.click('#other')
        assert all(a!=b for a,b in zip(start,frames()))
        page.click('#home')
        assert frames()==start
        page.click('#compare')
        assert page.locator('#photo').is_visible()
    assert not errors,errors
    browser.close()
    print('PASS')
