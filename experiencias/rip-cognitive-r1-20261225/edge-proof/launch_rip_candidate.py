from pathlib import Path
import subprocess, json, sys, os
root=Path(__file__).resolve().parent
env=os.environ.copy()
venv=root.parent.parent.parent/'venv'
env['PATH']=str(venv/'Scripts')+os.pathsep+env['PATH']
edge=Path(r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe')
if not edge.is_file(): raise SystemExit('Edge local não encontrado.')
server=subprocess.Popen(['node',str(root/'candidate_server.cjs'),'desktop-preview-r1'],cwd=root,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,env=env)
try:
    info=json.loads(server.stdout.readline())
    url='http://127.0.0.1:'+str(info['port'])+'/src/interface/app.html'
    print('RIP candidato isolado, sem alterar instalação principal. '+url)
    browser=subprocess.Popen([str(edge),'--user-data-dir='+str(root/'profiles'/'edge-user-preview-r1'),'--no-first-run','--app='+url])
    browser.wait()
finally:
    server.terminate()
    try: server.wait(timeout=5)
    except subprocess.TimeoutExpired: server.kill();server.wait()
