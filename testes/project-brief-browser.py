import json, subprocess, time, tempfile, pathlib
from playwright.sync_api import sync_playwright
root=pathlib.Path(__file__).resolve().parents[1]
out=root/'evidence'/'rip-brief-r1';out.mkdir(parents=True,exist_ok=True)
with tempfile.TemporaryDirectory() as d:
 d=pathlib.Path(d)
 for name,color in [('frente','blue'),('lateral','green')]:
  subprocess.run(['ffmpeg','-v','error','-y','-f','lavfi','-i',f'color=c={color}:s=160x100','-frames:v','1','-threads','1',str(d/(name+'.png'))],check=True)
 subprocess.run(['ffmpeg','-v','error','-y','-f','lavfi','-i','testsrc=size=160x100:rate=8','-t','1','-pix_fmt','yuv420p','-c:v','libvpx-vp9',str(d/'movimento.webm')],check=True)
 server=subprocess.Popen(['python','-m','http.server','18794','--bind','127.0.0.1'],cwd=root,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
 try:
  time.sleep(1)
  with sync_playwright() as p:
   browser=p.chromium.launch(headless=True)
   page=browser.new_page(viewport={'width':1344,'height':756},accept_downloads=True)
   errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   page.goto('http://127.0.0.1:18794/src/interface/app.html')
   page.get_by_role('button',name='Preparar dossiê multimídia').click()
   page.locator('#id').fill('emotion-redesign-r1');page.locator('#objective').fill('Redesenhar interfaces de robô fictício e comparar referências sintéticas; não executar sensores.')
   page.locator('#language').fill('HTML, CSS e JavaScript');page.locator('#targetFile').fill('emotion35.html');page.locator('#criteria').fill('35 bancadas e teste verificável');page.locator('#interface').fill('Azul marinho, ciano e painéis técnicos')
   page.locator('#attachments').set_input_files([str(d/'frente.png'),str(d/'lateral.png'),str(d/'movimento.webm')])
   page.get_by_text('3 referências identificadas',exact=False).wait_for()
   page.locator('#queue').click()
   manifest=json.loads(page.locator('#result').inner_text())
   assert manifest['status']=='queued' and len(manifest['attachments'])==3 and manifest['targetFile']=='emotion35.html'
   page.locator('#nav button[data-view=home]').click()
   page.get_by_role('button',name='Preparar dossiê multimídia').click()
   assert json.loads(page.locator('#result').inner_text())==manifest
   for f in manifest['attachments']:
    import hashlib
    assert f['sha256']==hashlib.sha256((d/f['name']).read_bytes()).hexdigest()
   with page.expect_download() as dl: page.locator('#receipt').click()
   dl.value.save_as(out/'emotion-redesign-r1.rip-receipt.json')
   (out/'emotion-redesign-r1.rip-brief.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2))
   page.screenshot(path=str(out/'intake.png'),full_page=True)
   assert not errors,errors
   browser.close()
   print('Dossiê RIP: 3 anexos sintéticos com hashes verificados e recibo queued; nenhum executor acionado.')
 finally: server.terminate();server.wait()
