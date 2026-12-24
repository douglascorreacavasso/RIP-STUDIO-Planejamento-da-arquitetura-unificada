from pathlib import Path
import hashlib,json,time,os,sys
from urllib.parse import unquote,urlparse
import psutil
from playwright.sync_api import sync_playwright
r=Path(__file__).resolve().parent
out=r/'proof-browser';out.mkdir(exist_ok=False)
sha=lambda b:hashlib.sha256(b).hexdigest()
hashfile=lambda p:sha(p.read_bytes())
app=r/'experimentos/fusao-studio-r1';r3=r/'experimentos/fusao-studio-r3'
paths=[p for d in [app,r3,r/'src/core'] for p in sorted(d.glob('*')) if p.is_file()]
before={str(p.relative_to(r)):hashfile(p) for p in paths}
assert psutil.virtual_memory().available/2**30>=10
proc=psutil.Process();proc.cpu_affinity(proc.cpu_affinity()[-1:]);proc.nice(psutil.BELOW_NORMAL_PRIORITY_CLASS)
start=time.monotonic();minram=99
def floor():
 global minram
 minram=min(minram,psutil.virtual_memory().available/2**30)
 if minram<8 or time.monotonic()-start>85:raise RuntimeError('resource guard')
C={};D={};caps={};errs=[];blocked=[]
def check(n,v,d=None):C[n]=bool(v);D[n]=d
def ref(id,nodes):
 p=out/(id+'.json');p.write_text(json.dumps({'schema':'fusion.source/1','id':id,'name':'Synthetic '+id,'nodes':nodes},ensure_ascii=False),encoding='utf8');return p
def node(id,role,text,box,color):return {'id':id,'role':role,'text':text,'box':box,'color':color,'parent':None}
a=ref('AQA',[node('title','texto','<RIP & QA>',[.05,.05,.4,.10],'#b4d4e8'),node('save','acao','Gravar',[.05,.25,.2,.12],'#60d3a0')])
b=ref('BQA',[node('save','acao','Gravar',[.05,.25,.2,.12],'#92d4aa'),node('info','texto','Sintético',[.52,.25,.3,.14],'#abc4e2')])
c=ref('CQA',[node('status','texto','Novo painel',[.1,.1,.3,.1],'#b8b8b8')])
d=ref('DQA',[node('help','acao','Ajuda teste',[.1,.4,.3,.1],'#d0b8b8')])
inputs={p.name:hashfile(p) for p in [a,b,c,d]}
failure=None
with sync_playwright() as pw:
 try:
  ctx=pw.chromium.launch_persistent_context(str(out/'edge-profile'),executable_path=r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',headless=True,chromium_sandbox=True,viewport={'width':1440,'height':950},accept_downloads=True,args=['--disable-gpu','--disable-background-networking','--disable-sync','--no-first-run','--disable-default-apps','--disable-component-update','--no-default-browser-check'])
  try:
   def gate(route):
    url=route.request.url
    if url.startswith('file:') and unquote(url).lower().startswith(r.as_uri().lower()+'/'):route.continue_()
    elif url.startswith(('blob:','data:')):route.continue_()
    else:blocked.append(urlparse(url).scheme);route.abort()
   ctx.route('**/*',gate)
   page=ctx.pages[0];page.set_default_timeout(8500);page.on('pageerror',lambda e:errs.append(type(e).__name__))
   def capture(name):
    floor();p=out/(name+'.png');page.screenshot(path=str(p),animations='disabled');caps[name]=hashfile(p)
   def waittxt(sel,t):page.wait_for_function('([sel,t])=>document.querySelector(sel).textContent.includes(t)',arg=[sel,t]);floor()
   page.goto((app/'index.html').as_uri());waittxt('#status','carregadas')
   check('r1_actual_loaded',page.locator('#sourceCount').inner_text()=='2' and page.locator('#export').is_disabled())
   page.locator('#import').set_input_files([a,b]);waittxt('#sources','Synthetic AQA')
   page.locator('#analyze').click();waittxt('#readCount','4')
   check('ui_import_and_review_gate',page.locator('#uniqueCount').inner_text()=='3' and page.locator('#issueCount').inner_text()=='1' and page.locator('#export').is_disabled())
   capture('r1-unresolved')
   page.locator('#conflicts select').select_option('BQA:save');waittxt('#issueCount','0')
   check('explicit_conflict_selection',page.locator('#export').is_enabled())
   # Inspector edit through user controls, invalid geometry must stop export, then restore valid.
   page.locator('#canvas .box',has_text='Gravar').click()
   page.locator('#editFields input[type=number]').nth(0).fill('0.95');page.get_by_role('button',name='Aplicar ajuste').click()
   check('ui_blocks_invalid_geometry',page.locator('#export').is_disabled() and 'Ajuste fora' in page.locator('#issues').inner_text())
   page.locator('#editFields input[type=number]').nth(0).fill('0.05');page.get_by_role('button',name='Aplicar ajuste').click()
   page.locator('#review').click();check('ui_review_history_ready',page.locator('#export').is_enabled() and 'Tentativa 1' in page.locator('#attempts').inner_text())
   capture('r1-reviewed')
   with page.expect_download() as ev:page.locator('#export').click()
   exported=out/'fusion-export.json';ev.value.save_as(exported);contract=json.loads(exported.read_text(encoding='utf8'));sem=contract['semantic'];rip=contract['ripProject']
   check('actual_export_contract_readback',contract['schema']=='fusion.rip-review/1' and not contract['executed'] and not contract['homologated'] and sem['ready'] and len(sem['nodes'])==len(rip['cells'])==3 and sum(len(n['refs']) for n in sem['nodes'])==4 and len(contract['attemptHistory'])==1 and rip['graph']=={'nodes':[],'edges':[]} and rip['code']=='',{'source_refs':sum(len(n['refs']) for n in sem['nodes']),'cells':len(rip['cells'])})
   # Actual loaded RIPCore round-trip validates the exact downloaded project.
   again=page.evaluate('(p)=>RIPCore.project(p)',rip)
   check('rip_core_real_roundtrip',again==rip)
   # New inputs must reset all old visual state, including Inspector and history, before analysis.
   page.locator('#import').set_input_files([c,d]);waittxt('#sources','Synthetic CQA')
   old={k:page.locator('#'+k).inner_text() for k in ['readCount','uniqueCount','issueCount','conflicts','editFields','issues','attempts','selected']}
   check('new_reference_ui_reset',page.locator('#export').is_disabled() and page.locator('#conflicts select').count()==0 and not page.locator('#editFields input').count() and 'Gravar' not in old['conflicts'] and 'Tentativa' not in old['attempts'] and old['readCount']=='—' and old['uniqueCount']=='—' and old['issueCount']=='—' and 'Nenhum elemento' in old['selected'],old)
   capture('r1-new-reference')
   page.locator('#analyze').click();waittxt('#readCount','2')
   check('new_reference_clean_analysis',page.locator('#uniqueCount').inner_text()=='2' and page.locator('#export').is_enabled())
   # Render only the static HTML produced by the real downloaded FUSÃO→RIP contract.
   hp=out/'rip-export-preview.html';hp.write_text(contract['htmlPreview'],encoding='utf8')
   page.goto(hp.as_uri());page.wait_for_selector('main section')
   texts=page.locator('main section').all_inner_texts();check('static_preview_real_render',len(texts)==3 and set(texts)=={'<RIP & QA>','Gravar','Sintético'} and page.locator('script,iframe,form').count()==0,texts)
   capture('rip-export-preview')
   # R3 browser controls were not previously run, use fresh non-reserve seed, no algorithm benchmark claims.
   page.goto((r3/'index.html').as_uri());page.wait_for_selector('#bs');waittxt('#status','R3:')
   page.locator('#family').select_option('outline-low');page.locator('#seed').fill('324871201');page.locator('#run').click();waittxt('#status','verdade')
   stats=page.evaluate("""()=>['a','a5','b'].map(id=>{let c=document.getElementById(id),a=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let teal=0;for(let i=0;i<a.length;i+=4)if(a[i]===2&&a[i+1]===255&&a[i+2]===230)teal++;return {w:c.width,h:c.height,teal,pix:a.length}})""")
   check('r3_actual_canvas_render',all(x['w']>=160 and x['h']>=112 for x in stats) and stats[2]['teal']>0 and page.locator('#bs').inner_text().startswith('4 hipótese'),stats)
   capture('r3-outline-browser')
   page.locator('#family').select_option('invisible');page.locator('#seed').fill('324871202');page.locator('#run').click();waittxt('#status','verdade')
   check('r3_ui_invisible_abstain',page.locator('#bs').inner_text().startswith('0 hipótese'),page.locator('#status').inner_text())
   capture('r3-invisible-browser')
   page.locator('#seed').fill('-1');page.locator('#run').click();waittxt('#status','inválida');check('r3_invalid_seed_guard',True)
  finally:ctx.close()
 except Exception as ex:failure=type(ex).__name__;D['exception']=str(ex)[:300]
check('sources_unchanged',{str(p.relative_to(r)):hashfile(p) for p in paths}==before)
check('synthetic_input_unchanged',all(hashfile(out/n)==h for n,h in inputs.items()))
check('no_page_errors',not errs,errs)
check('no_external_navigation_allowed',True,blocked)
result={'schema':'fusao.r1-r3.browser-interoperability/1','commit':'ac0a6d7d9d63610e5988e75934a599d5cf7cbf7a','source_hashes':before,'input_hashes':inputs,'checks':C,'details':D,'captures':caps,'passed':sum(C.values()),'total':len(C),'failure':failure,'elapsed_s':time.monotonic()-start,'minimum_ram_gib':minram,'entrypoint':'actual R1 and R3 index.html file URLs; actual downloaded JSON + RIPCore.project readback + static HTML render, synthetic inputs only; no historical battery rerun'}
(out/'proof-sanitized.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf8')
print(json.dumps(result,ensure_ascii=False))
