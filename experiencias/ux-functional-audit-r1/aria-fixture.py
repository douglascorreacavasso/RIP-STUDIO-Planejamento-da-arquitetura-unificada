from pathlib import Path
import os,json
from playwright.sync_api import sync_playwright
B=Path(__file__).resolve().parent
with sync_playwright() as p:
 options={'headless':True,'args':['--disable-gpu']}
 if os.environ.get('RIP_EDGE_EXE'):options['executable_path']=os.environ['RIP_EDGE_EXE']
 else:options['channel']='msedge'
 browser=p.chromium.launch(**options);page=browser.new_page();page.route('**/*',lambda route:route.abort());out={}
 for mode in ['good','bad']:
  labels=['Abrir painel','Criar ficha','Alternar visual'] if mode=='good' else ['Abrir','Abrir',None]
  footer='<button aria-label="Alternar visual">◐</button>' if labels[2] else '<button>◐</button>'
  page.set_content('<header><button aria-label="'+labels[0]+'">&gt;</button><button aria-label="'+labels[1]+'">+</button></header><main><article><button>Editar</button></article><article><button>Editar</button></article></main><footer>'+footer+'</footer>')
  out[mode]=page.locator('body').aria_snapshot()
 browser.close()
(B/'ARIA-FIXTURES-LIVE.json').write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding='utf8')
