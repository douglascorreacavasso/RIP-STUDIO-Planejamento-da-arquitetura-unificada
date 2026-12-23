"""Real Chromium route test against pinned RIP app with additive patch."""
import http.server, threading, functools, pathlib, re, json, os
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
root=pathlib.Path(__file__).resolve().parents[1]
(root/'evidencias').mkdir(exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{server.server_port}'
external=[]; errors=[]; local404=[]
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=os.environ.get('RIP_TEST_BROWSER','/usr/bin/chromium'),headless=True,chromium_sandbox=True,args=['--disable-dev-shm-usage'])
  ctx=browser.new_context(viewport={'width':1510,'height':940},locale='pt-BR')
  page=ctx.new_page()
  def route(r):
   if not r.request.url.startswith(origin+'/'):
    external.append(r.request.url);r.abort()
   else:r.continue_()
  page.route('**/*',route);page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('response',lambda r:local404.append(r.url.removeprefix(origin)) if r.status>=400 else None)
  def check(label, cond):
   assert cond,label
   print('PASS',label,flush=True)
  def open_lab():
   page.get_by_role('button',name='Aulas',exact=True).click()
   check('rota Modo Aula original',page.get_by_role('heading',name='Modo Aula · academia RIP').count()==1)
   check('catálogo original preservado',page.get_by_role('button',name='Abrir curso',exact=True).count()>=50)
   page.get_by_role('button',name='Laboratório lúdico · lógica').click()
   check('laboratório via botão do RIP',page.get_by_role('heading',name='Aprenda programando').count()==1)
  def select(mode,id):
   page.locator('#logic-mode-'+mode).click()
   page.locator('#logic-lesson-'+id).click()
  def status(expected):
   page.wait_for_function("s => document.querySelector('#logic-feedback')?.dataset.status===s",arg=expected,timeout=15000)
  def code(s):page.locator('#logic-code').fill(s)
  def run(s):code(s);page.locator('#logic-run').click();status('passed')
  page.goto(origin+'/src/interface/app.html')
  open_lab()
  check('pista não revelada por padrão',not page.locator('.logic-hint').is_visible())
  page.locator('#logic-hint').click();check('pista visível por opção',page.locator('.logic-hint').is_visible())
  code('harvest()');page.locator('#logic-code').press('F10')
  check('F10 executa um passo','Colheita +1' in page.locator('#logic-feedback').inner_text())
  page.locator('#logic-step').click();status('passed');check('primeira aula validada',True)
  page.locator('#logic-next').click();run('plant()\nwater()\nharvest()');check('próxima aula e ações da horta',True)
  select('farm','f3');code('for i in range(3):\n    harvest()\n    move("E")')
  page.locator('#logic-code').press('Control+Enter')
  page.wait_for_timeout(150);page.locator('#logic-pause').click();check('pausa', 'Paus' in page.locator('#logic-feedback').inner_text())
  before=page.locator('#logic-scene').inner_text();page.wait_for_timeout(400);check('pausa congela estado',before==page.locator('#logic-scene').inner_text())
  page.locator('#logic-run').click();status('passed');check('retomada do laço',True)
  page.screenshot(path=str(root/'evidencias'/'01-horta-drone.png'),full_page=True)
  select('maze','m5');run('while free("E"):\n    move("E")\n    if star():\n        collect()');check('labirinto: laço, condição, coleta, saída',True)
  page.screenshot(path=str(root/'evidencias'/'02-robo-labirinto.png'),full_page=True)
  select('factory','a6');run('def classificar():\n    if item() == "A":\n        sort("A")\n    else:\n        sort("B")\nwhile remaining() > 0:\n    classificar()');check('fábrica: função e classificação',True)
  page.screenshot(path=str(root/'evidencias'/'03-fabrica-algoritmos.png'),full_page=True)
  select('factory','a1');code('sort("B")');page.locator('#logic-run').click();status('error');check('peça errada rejeitada',True);page.locator('#logic-reset').click();check('reiniciar preserva código',page.locator('#logic-code').input_value()=='sort("B")')
  code('window.alert(1)');page.locator('#logic-run').click();status('error');check('comando externo rejeitado',True)
  # Validate instruction budget via real browser JS runtime exported engine.
  check('limite while infinito',page.evaluate("RIPLogicLab.start('a1','while True:\\n    n = 1').run().steps") == 512)
  page.reload();open_lab();check('progresso persiste após reload','3/6' in page.locator('#logic-mode-farm').inner_text() and '1/6' in page.locator('#logic-mode-maze').inner_text() and '1/6' in page.locator('#logic-mode-factory').inner_text())
  page.locator('#logic-back').click();check('volta ao catálogo sem perda',page.get_by_role('button',name='Abrir curso',exact=True).count()>=50)
  page.get_by_role('button',name='Atualizar conteúdo dos cursos').click();check('rota atualização de cursos',page.get_by_text('Autoatualização de conteúdo',exact=False).count()>0)
  page.get_by_role('button',name='Consultar próximo lote').click();page.wait_for_timeout(300);check('atualização offline preserva revisão',page.get_by_text('Offline — última revisão mantida',exact=False).count()>0)
  page.screenshot(path=str(root/'evidencias'/'04-refresh-offline.png'),full_page=True)
  page.get_by_role('button',name='Voltar ao Modo Aula').click()
  page.get_by_role('button',name='Abrir curso',exact=True).first.click();check('curso original abre',page.get_by_role('button',name='Voltar ao catálogo').count()==1)
  print('INTERCEPTED',json.dumps([(urlsplit(u).scheme,urlsplit(u).hostname) for u in external]));print('PAGE_ERRORS',json.dumps(errors));print('HTTP_LOCAL_MISSING',json.dumps(local404));check('pageerror zero',not errors)
  print("HTTP_LOCAL_MISSING",json.dumps(local404)); print("PASS_BROWSER_COMPLETE")
  browser.close()
finally:server.shutdown()
