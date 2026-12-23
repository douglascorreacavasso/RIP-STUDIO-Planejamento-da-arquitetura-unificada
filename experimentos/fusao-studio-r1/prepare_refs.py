"""Prepare own FUSÃO reference layouts through the actual CIS hierarchy source."""
from pathlib import Path
import sys,json,hashlib
ROOT=Path(__file__).resolve().parent
src=Path(sys.argv[1]).resolve()
PINS={'hierarquia_ui.py':'9432924144a508337571ca025aaefe499475a3e9','interface_modern.py':'5779210ca5d82ebeea3e48d702f592eb88923283'}
def gitblob(p):
 b=p.read_bytes();return hashlib.sha1(('blob '+str(len(b))+'\0').encode()+b).hexdigest()
assert all(gitblob(src/n)==v for n,v in PINS.items())
sys.path.insert(0,str(src))
from hierarquia_ui import estrutura
def n(id,t,text,box,color):return {'id':id,'tipo':t,'texto':text,'caixa':box,'color':color,'manual':True}
fixtures=[
('A','Referência A · acervo editorial',[
 n('title','texto','Acervo',[.05,.05,.9,.12],'#dce9f9'),
 n('search','campo','Buscar',[.05,.23,.55,.10],'#ffffff'),
 n('save','botao','Salvar',[.65,.23,.30,.10],'#7ed3ac'),
 n('docs','cartao','Documentos',[.05,.39,.58,.32],'#e3ecfa'),
 n('history','botao','Histórico',[.66,.39,.29,.13],'#c6dbf4')]),
('B','Referência B · ferramentas',[
 n('title','texto','Acervo',[.05,.05,.9,.12],'#dce9f9'),
 n('search','campo','Buscar',[.05,.23,.50,.10],'#f7fbff'),
 n('save','botao','Salvar',[.60,.23,.35,.10],'#ace8be'),
 n('export','botao','Exportar',[.66,.56,.29,.13],'#b9d1fb'),
 n('help','botao','Ajuda',[.66,.73,.29,.13],'#f4dfaa')])]
out=[]
for id,name,els in fixtures:
 before=json.dumps(els,sort_keys=True);r=estrutura(els);assert len(r['nos'])==len(els) and before==json.dumps(els,sort_keys=True)
 by={x['id']:x for x in els}
 out.append({'schema':'fusion.source/1','id':id,'name':name,'nodes':[{'id':q['id'],'role':q['papel'],'text':q['texto'],'box':q['caixa'],'color':by[q['id']]['color'],'parent':q['pai']} for q in r['nos']]})
(ROOT/'fixtures.js').write_bytes(('globalThis.FUSION_FIXTURES = '+json.dumps(out,ensure_ascii=False,indent=2)+';\n').encode('utf8'))
(ROOT/'source-manifest.json').write_bytes(json.dumps({'cis_blobs':PINS,'rip_core_blob':'31e11a6c05346b9ee18c15709e33dcf18715f675','fixture_scope':'own declared geometry, not OCR or screenshots','motrix_candidate':'JANUS 0.1.2 / medidor imagem 0.1.1 pending runtime raster review'},indent=2).encode())
print(json.dumps({'sources':len(out),'nodes':[len(x['nodes']) for x in out],'roles':[q['role'] for q in out[0]['nodes']]}))
