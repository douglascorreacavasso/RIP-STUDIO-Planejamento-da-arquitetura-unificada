import subprocess,json,sys,time,hashlib
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent
profile=root/'profiles'/'browser-r1-edge-verified'
if profile.exists():raise RuntimeError('preserve browser proof')
def start():
 p=subprocess.Popen(['node',str(root/'candidate_server.cjs'),'browser-r1-edge-verified'],cwd=root,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True)
 m=json.loads(p.stdout.readline());return p,'http://127.0.0.1:'+str(m['port'])
def stop(p):
 p.terminate()
 try:p.wait(timeout=5)
 except subprocess.TimeoutExpired:p.kill();p.wait()
def work(play,url,label):
 b=play.chromium.launch(channel="msedge",headless=True,args=['--disable-dev-shm-usage','--no-sandbox'])
 ctx=b.new_context(viewport={'width':1440,'height':900});page=ctx.new_page();errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda d:d.accept())
 page.goto(url+'/src/interface/app.html',wait_until='domcontentloaded')
 page.get_by_role('button',name='Fluxo',exact=True).click()
 page.get_by_role('button',name='Exemplo 2 × 3',exact=True).click()
 page.get_by_role('button',name='Executar',exact=True).click()
 pre=page.locator('#workspace pre').last;page.wait_for_function("()=>document.querySelector('#workspace pre')?.textContent.includes('outputs')")
 native=json.loads(pre.inner_text())
 with page.expect_response(lambda r:'/api/cognitive/admit' in r.url,timeout=25000) as response:
  page.get_by_role('button',name='Auditar fluxo sintético · 4 Fábricas',exact=True).click()
 print('HTTP',response.value.status,response.value.text()[:1000])
 page.screenshot(path=str(root/'browser-verified-response.png'),full_page=True)
 print('DOM',pre.inner_text()[:1000])
 page.wait_for_function("()=>{try{return JSON.parse(document.querySelector('#workspace pre').textContent).approved===true}catch{return false}}",timeout=30000)
 audit=json.loads(pre.inner_text())
 page.screenshot(path=str(root/f'browser-{label}-1440.png'),full_page=True)
 page.set_viewport_size({'width':1024,'height':768});page.screenshot(path=str(root/f'browser-{label}-1024.png'),full_page=True)
 # ordinary native action after candidate still works, exact direct result
 page.get_by_role('button',name='Executar',exact=True).click()
 after=json.loads(pre.inner_text())
 ctx.close();b.close()
 return {'native':native,'audit':{k:audit[k] for k in ('approved','key','proof','native','reused','newExecution','revision','fin','pulse')},'after':after,'pageerrors':errors,'renderer':'Chromium actual 0.2.0-alpha.1 app.js with optional candidate button'}
with sync_playwright() as play:
 p,url=start()
 try:a=work(play,url,'first')
 finally:stop(p)
 file=profile/'memory.json';before=hashlib.sha256(file.read_bytes()).hexdigest()
 p,url=start()
 try:b=work(play,url,'restart')
 finally:stop(p)
 after=hashlib.sha256(file.read_bytes()).hexdigest()
checks={'native_button_before_after':a['native']==a['after']==b['native']==b['after'],
 'expected_6':a['native']['outputs'][0]['value']==6,
 'browser_actual_four_factory_receipt':a['audit']['approved'] and not a['audit']['reused'] and a['audit']['newExecution'] and a['audit']['fin']['recipe']['conforme'],
 'browser_native_parity':a['audit']['native']==a['native']==b['audit']['native'],
 'browser_restart_receipt_reuse':b['audit']['reused'] and not b['audit']['newExecution'] and b['audit']['proof']==a['audit']['proof'] and before==after,
 'no_page_errors':not a['pageerrors'] and not b['pageerrors']}
report={'scope':'isolated real Chromium renderer, native flow button plus real localhost Python factory bridge; not Electron/Windows installer','checks':checks,'first':a,'restart':b,'memory_sha_before_restart':before,'memory_sha_after_restart':after,'passed':all(checks.values())}
with (root/'proof-browser.json').open('x',encoding='utf8') as f:json.dump(report,f,indent=2,ensure_ascii=False)
print(json.dumps({'checks':checks,'passed':report['passed'],'first':a['audit']['proof'],'restart':b['audit']['proof'],'pageerrors':[a['pageerrors'],b['pageerrors']]},indent=2))
