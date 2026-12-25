
from pathlib import Path
import json,os,hashlib,io
from PIL import Image
from playwright.sync_api import sync_playwright
B=Path(__file__).resolve().parent; F=B/'fixtures'; html=(F/'fixture.html').read_text(encoding='utf8'); dom=(F/'capture-dom.js').read_text(encoding='utf8')
def snap(page):return page.evaluate("window.snapshot()")
def trace(page,action,do):
 before=snap(page);do();after=snap(page);return {'action':action,'executed':True,'before':before,'after':after}
def click(page,selector):page.locator(selector).click(timeout=2500)
def get_dom(page):
 raw=page.evaluate(dom);seen=[];page.evaluate("document.activeElement?.blur()")
 for _ in range(60):
  page.keyboard.press('Tab');x=page.evaluate("document.activeElement?.id||document.activeElement?.tagName||''");seen.append(x)
 seen_ids=set(seen);complete=len(seen)>=30
 for c in raw:c['focusReached']=c['id'] in seen_ids
 page.evaluate("window.scrollTo(0,0)")
 return {'controls':raw,'keyboardComplete':complete,'focusOrder':seen,'ariaSnapshot':page.locator('body').aria_snapshot()}
def layout(page,w,h):
 page.set_viewport_size({'width':w,'height':h});page.evaluate("window.scrollTo(0,0)");page.mouse.move(10,300);page.mouse.wheel(0,2500);page.wait_for_timeout(250)
 return page.evaluate("""()=>{let a=document.querySelector('#toolbar').getBoundingClientRect(),z=document.querySelector('#last').getBoundingClientRect(),r=document.documentElement;let hit=document.elementFromPoint(z.x+z.width/2,z.y+z.height/2);return {width:innerWidth,height:innerHeight,scrollWidth:r.scrollWidth,clientWidth:r.clientWidth,noHorizontalExpected:true,stickyExpected:true,toolbarInViewportAfterScroll:a.top>=0&&a.bottom<=innerHeight,lastControlMeasured:true,lastControlReachable:z.top>=0&&z.bottom<=innerHeight,toolbarOcclusion:!!hit&&!!hit.closest('#toolbar')&&z.top>=0&&z.bottom<=innerHeight,scrollY:window.scrollY}}""")
def file_cases(mode):
 d=B/'synthetic-files';d.mkdir(exist_ok=True)
 p=d/(mode+'-original.png');Image.new('RGB',(320,240),(100,130,160)).save(p);o=Image.open(p);decoded={'width':o.width,'height':o.height,'mime':Image.MIME[o.format]};o.close()
 before=hashlib.sha256(p.read_bytes()).hexdigest()
 try:
  # Invalid target format triggers genuine converter exception. Bad fixture injects a destructive original write.
  if mode=='bad':p.write_bytes(b'fixture injected corrupt original')
  Image.new('RGB',(320,240),(100,130,160)).save(io.BytesIO(),format='NO_SUCH_FORMAT')
 except (ValueError,KeyError) as ex:result='failed';error=type(ex).__name__
 after=hashlib.sha256(p.read_bytes()).hexdigest()
 return [{'id':'fixture-img','authorized':True,'sourceRequired':True,'source':None if mode=='bad' else 'synthetic://locally-generated','decoded':decoded,'displayed':{'claim':'original','width':80 if mode=='bad' else 320,'height':60 if mode=='bad' else 240,'mime':'image/jpeg' if mode=='bad' else 'image/png'},'conversion':{'attempted':True,'result':result,'error':error,'preserveOriginal':True,'beforeSha':before,'afterSha':after}}]
def run(browser,mode):
 page=browser.new_page(viewport={'width':820,'height':700});page.route('**/*',lambda route:route.abort());page.set_content(html);page.evaluate('(m)=>window.setup(m)',mode)
 d=get_dom(page);layouts=[layout(page,480,600),layout(page,820,700)]
 page.evaluate('window.scrollTo(0,0)');page.locator('#query').fill('azul')
 trace_rows=[trace(page,'select-visible',lambda:click(page,'#select'))]
 page.locator('[data-preview="a"]').scroll_into_view_if_needed()
 trace_rows.append(trace(page,'preview-return',lambda:(click(page,'[data-preview="a"]'),click(page,'#returnBtn'))))
 # Restore test prerequisite if bad preview reset it, then test download independently.
 page.locator('#query').fill('azul');click(page,'#select')
 trace_rows.append(trace(page,'download-repeat',lambda:(click(page,'#download'),click(page,'#download'))))
 t=trace(page,'job-progress',lambda:click(page,'#advance'));t['samples']=snap(page)['samples'];trace_rows.append(t)
 trace_rows.append(trace(page,'close-reopen',lambda:(click(page,'#closePanel'),click(page,'#reopenPanel'))))
 before=snap(page);click(page,'#refresh');after=snap(page)
 click_observed=any(x['id']=='refresh' and x['isTrusted'] for x in after['clicks'][len(before['clicks']):])
 actions=[{'id':'refresh','requiredInState':True,'precondition':True,'executed':True,'clickObserved':click_observed,'expectedEffect':before['revision']+1,'actualEffect':after['revision']},{'id':'confirm','requiredInState':True,'precondition':True,'executed':False,'disabled':page.locator('#confirm').is_disabled()}]
 click(page,'#fail');actions.append({'id':'converter-error','requiredInState':True,'precondition':True,'executed':True,'errorExpected':True,'errorShown':bool(snap(page)['error'])})
 page.close()
 evidence={'kind':'browser-instrumented','dom':d,'layouts':layouts,'trace':trace_rows,'actions':actions,'files':file_cases(mode)}
 def hx(a):return '#'+''.join(f'{int(v):02x}' for v in a[:3]) if a and a[3]==1 else None
 controls=[]
 for c in d['controls']:
  row={**c,'source':'dom','box':c['rect'],'keyboardReachable':c['focusReached'] if c['focusExpected'] else None,'hitTest':c['centerHit'] if c['inViewport'] else None,'foreground':hx(c['foreground']),'background':hx(c['background']),'largeText':c['fontPx']>=24 or c['fontPx']>=18.66 and c['fontWeight']>=700}
  controls.append(row)
 pr=next(t for t in trace_rows if t['action']=='close-reopen')
 persist=set(x['id'] for x in pr['before']['jobs'])==set(x['id'] for x in pr['after']['jobs'])
 baseline={'kind':'instrumented','viewport':{'width':820,'height':700},'objective':{'task':'catalogo','requiredActions':[],'functionalChecks':['persistentDownload']},'observations':controls,'runtime':{'instrumented':True,'layouts':[{'id':str(x['width']),'overflow':x['scrollWidth']>x['clientWidth'],'lastControlReachable':x['lastControlReachable']} for x in layouts],'functional':{'persistentDownload':{'pass':persist,'trace':'browser-fixture close/reopen'}}}}
 return {'evidence':evidence,'snapshot':baseline}
with sync_playwright() as p:
 options={'headless':True,'args':['--disable-gpu','--no-first-run']}
 if os.environ.get('RIP_EDGE_EXE'):options['executable_path']=os.environ['RIP_EDGE_EXE']
 else:options['channel']='msedge'
 browser=p.chromium.launch(**options); out={mode:run(browser,mode) for mode in ('good','bad')}; out['browserVersion']=browser.version;browser.close()
(B/'DOM-TRACE-FIXTURES.json').write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding='utf8')
print('fixtured browser '+out['browserVersion']+' modes good/bad, two viewports, no external routes')

