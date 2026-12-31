"""Capture local WebGL scenes and compare named views without sending photos."""
import argparse, html, json, os, re
from pathlib import Path
from urllib.parse import urlsplit
from PIL import Image, ImageStat
from playwright.sync_api import sync_playwright

def stats(path):
    with Image.open(path) as image:
        lum=ImageStat.Stat(image.convert("L"))
        return dict(size=image.size,brightness=round(lum.mean[0]/255,3),contrast=round(lum.stddev[0]/255,3))

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("scene")
    p.add_argument("output",type=Path)
    p.add_argument("--prior",type=Path)
    p.add_argument("--refs",type=Path)
    p.add_argument("--ready")
    p.add_argument("--jpeg",action="store_true",help="Use compact JPEG captures for publishing")
    p.add_argument("--view",action="append",metavar="NAME=?query")
    args=p.parse_args()
    local=Path(args.scene)
    if urlsplit(args.scene).scheme in ("http","https"):
        if urlsplit(args.scene).hostname not in {"localhost","127.0.0.1","::1"}:
            p.error("Use a local scene")
        url=args.scene
    else:
        url=local.resolve(strict=True).as_uri()
    views={}
    for spec in args.view or ["default="]:
        name,sep,query=spec.partition("=")
        if not sep or not re.fullmatch("[a-zA-Z0-9_-]+",name) or name in views or (query and not query.startswith("?")):
            p.error("Use a unique NAME=?query")
        views[name]=url+query
    args.output.mkdir(parents=True,exist_ok=False)
    data={}
    rows=[]
    with sync_playwright() as api:
        browser=api.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),args=["--enable-gpu"])
        page=browser.new_page(viewport={"width":1440,"height":900})
        errors=[]
        page.on("pageerror",lambda err:errors.append(str(err)))
        page.on("console",lambda msg:errors.append(msg.text[:400]) if msg.type=="error" else None)
        for name,address in views.items():
            page.goto(address)
            page.wait_for_selector("canvas",timeout=12000)
            if args.ready:
                page.wait_for_function(args.ready,timeout=20000)
            page.evaluate("()=>Promise.race([Promise.resolve(window.__worldTaste?.ready),new Promise((_,fail)=>setTimeout(()=>fail(Error('Scene timeout')),20000))])")
            page.wait_for_timeout(480)
            target=args.output/(name+(".jpg" if args.jpeg else ".png"))
            page.screenshot(path=str(target),**({"quality":93} if args.jpeg else {}))
            if errors:
                raise RuntimeError(errors)
            data[name]={"url":address,"frames":{}}
            cells=[]
            for label,folder in [("Reference",args.refs),("Prior",args.prior),("Current",args.output)]:
                path=next((folder/(name+ext) for ext in (".png",".jpg",".jpeg",".webp") if (folder/(name+ext)).is_file()),None) if folder else None
                if not path:
                    cells.append("<td>—</td>")
                    continue
                metrics=stats(path)
                data[name]["frames"][label]=metrics
                src=html.escape(path.resolve().as_uri())
                cells.append(f'<td>{label}<br><a href="{src}"><img width="100%" src="{src}"></a><br>{metrics}</td>')
            rows.append("<tr><th>"+name+"</th>"+"".join(cells)+"</tr>")
        browser.close()
    (args.output/"report.html").write_text('<meta charset="utf-8"><title>VisLab</title><style>body{font:14px system-ui;background:#142326;color:white}td{width:31%}</style><table>'+"".join(rows)+"</table>",encoding="utf8")
    (args.output/"views.json").write_text(json.dumps(data,indent=2),encoding="utf8")
    print(args.output/"report.html")
if __name__=="__main__":
    main()
