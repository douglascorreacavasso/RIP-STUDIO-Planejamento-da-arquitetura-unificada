"""Raster-only integration QA for FUSÃO using existing native MOTRIZ visual metric.
The reference is hardcoded independently, not generated from the proposed layout.
No browser screenshot or real UI fidelity assertion.
"""
from pathlib import Path
import sys,json,hashlib
ROOT=Path(__file__).resolve().parent;BASE=ROOT.parents[2]
sys.path[:0]=[str(BASE/'deps-numpy-audit'),str(BASE/'fonte-motriz-050')]
import numpy as np
from motriz import contrato as C
def raster(nodes):
    a=np.full((100,100,3),[249,251,254],np.uint8)
    for n in nodes:
        x,y,w,h=n['box'];x0,y0,x1,y1=[int(round(v*100)) for v in (x,y,x+w,y+h)]
        c=tuple(int(n['color'][i:i+2],16) for i in (1,3,5));a[y0:y1,x0:x1]=c
    return a
def main():
    r=json.loads((ROOT/'fixture-layouts.json').read_text(encoding='utf8'))
    expected=[
      {'box':[.05,.05,.9,.12],'color':'#dce9f9'},
      {'box':[.05,.23,.55,.10],'color':'#ffffff'},
      {'box':[.65,.23,.30,.10],'color':'#7ed3ac'},
      {'box':[.05,.39,.58,.32],'color':'#e3ecfa'},
      {'box':[.66,.39,.29,.13],'color':'#c6dbf4'},
      {'box':[.66,.56,.29,.13],'color':'#b9d1fb'},
      {'box':[.66,.73,.29,.13],'color':'#f4dfaa'}]
    ref=raster(expected);old=raster(r['baseline']);new=raster(r['merged'])
    p=BASE/'L2-14-image-numpy-011'/'perfil'/'motores'/'medidor-de-imagem'/'0.1.1'
    pin={q.name:hashlib.sha256(q.read_bytes()).hexdigest() for q in p.glob('*.py')}
    q=C.rodar(str(p),[{'entrada':{'original':ref.tolist(),'reconstruida':v.tolist()},'parametros':{}} for v in (old,new)])
    rows=q.get('resultados',[]);assert len(rows)==2 and all(x.get('ok') for x in rows)
    a,b=[x['saida'] for x in rows]
    checks={'native_actual_measurements':not a.get('erro') and not b.get('erro'),'independent_raster_identity':bool(np.array_equal(ref,new)),'base_raster_differs':bool(not np.array_equal(ref,old)),'native_mae_gain':a['mae']>0 and b['mae']==0,'native_delta_e_gain':a['delta_e_media']>0 and b['delta_e_media']==0}
    rec={'checks':checks,'gate':all(checks.values()),'baseline':{'mae':a['mae'],'delta_e_media':a['delta_e_media'],'changed_pixels':int(np.count_nonzero(np.any(ref!=old,axis=-1)))},'candidate':{'mae':b['mae'],'delta_e_media':b['delta_e_media'],'changed_pixels':int(np.count_nonzero(np.any(ref!=new,axis=-1)))},'source_hashes':pin,'scope':'actual native MOTRIZ medidor imagem 0.1.1 on new deterministic layout raster, not browser screenshot or GUI fidelity'}
    (ROOT/'receipt-fusion-motriz.json').write_bytes(json.dumps(rec,indent=2).encode())
    print(json.dumps(rec))
if __name__=='__main__':main()
