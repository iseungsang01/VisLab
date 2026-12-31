import argparse, json, os, shutil, subprocess, zipfile
from pathlib import Path
from playwright.sync_api import sync_playwright

def download(page, selector, dest):
    with page.expect_download() as event:
        page.click(selector)
    event.value.save_as(dest)

def ask_codex(folder):
    """Explicit opt-in. Only the compact manifest and review images are sent."""
    cli=shutil.which('codex')
    if not cli:
        raise RuntimeError('Install and sign into Codex CLI first.')
    names=['target.jpg','1-form.jpg','2-light.jpg','3-material.jpg','previous.jpg']
    args=[cli,'exec','--ephemeral','--skip-git-repo-check','--sandbox','read-only','-o','answer.txt']
    for name in names:
        if (folder/name).exists():
            args+=['-i',name]
    prompt=(folder/'review.md').read_text('utf8')+'\nReturn only the raw JSON. Do not use tools. Images in order: '+', '.join(n for n in names if (folder/n).exists())+'\nScene data only:\n'+(folder/'scene.json').read_text('utf8')
    subprocess.run(args+['-'],cwd=folder,input=prompt.encode(),timeout=240,check=True)
    return json.loads((folder/'answer.txt').read_text('utf8'))

def review(page, target, project, out, rounds, propose):
    page.goto((Path(__file__).resolve().parent/'offline/index.html').as_uri())
    page.wait_for_selector('#objects button')
    if project:
        page.set_input_files('#file',project)
        page.wait_for_function("document.querySelector('#toast').textContent.includes('완료')")
    page.set_input_files('#refButtons input',target)
    page.wait_for_function("document.querySelector('#refButtons button').textContent.includes('교체')")
    page.on('dialog',lambda d:d.accept() if d.type=='confirm' else d.dismiss())
    page.locator('#view [aria-label="비교 닫기"]').click()
    original=None
    seen=set()
    for step in range(rounds+1):
        folder=out/f'round-{step:02}'
        folder.mkdir(parents=True,exist_ok=False)
        download(page,'#pack',folder/'input.zip')
        with zipfile.ZipFile(folder/'input.zip') as data:
            for name in ['scene.json','review.md','target.jpg','1-form.jpg','2-light.jpg','3-material.jpg','previous.jpg']:
                if name in data.namelist():
                    (folder/name).write_bytes(data.read(name))
        state=json.loads((folder/'scene.json').read_text('utf8'))
        if original is None:
            original=state['camera']
        assert original==state['camera'],'Camera changed between passes'
        download(page,'#save',folder/'project.json')
        if step==rounds:
            return 'Review limit reached. Inspect the last render.'
        result=propose(folder)
        key=json.dumps([{k:c.get(k) for k in ('index','field','value')} for c in result['changes']],sort_keys=True)
        if key in seen:
            return 'Stopped at a repeated proposal.'
        seen.add(key)
        review_file=folder/'review.json'
        review_file.write_text(json.dumps(result,ensure_ascii=False,indent=2),'utf8')
        page.evaluate("document.getElementById('reviewStatus').textContent=''")
        page.set_input_files('#reviewFile',review_file)
        page.wait_for_function("document.getElementById('reviewStatus').textContent.length>0")
        status=page.locator('#reviewStatus').inner_text()
        if not status.startswith('AI '):
            raise ValueError(status)
        print(status,flush=True)
        if not result['changes']:
            return 'Reviewer accepted' if result['done'] else 'Manual adjustment required'
        page.click('#advice button')
        if not page.locator('#advice button').is_disabled():
            raise ValueError('Change was not applied')

if __name__=='__main__':
    parser=argparse.ArgumentParser(description='Each --codex round sends review images and part metadata to your configured Codex service. Usage charges may apply.')
    parser.add_argument('target',type=Path)
    parser.add_argument('--project',type=Path)
    parser.add_argument('--out',type=Path,required=True)
    parser.add_argument('--rounds',type=int,choices=range(1,11),default=3)
    parser.add_argument('--codex',action='store_true',help='Send review data to Codex CLI and apply validated patches in the working copy')
    args=parser.parse_args()
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--enable-unsafe-swiftshader'])
        page=browser.new_page(viewport={'width':1600,'height':960})
        print(review(page,args.target,args.project,args.out,args.rounds if args.codex else 0,ask_codex))
        browser.close()
