"""Consultive evidence composition; native GÊMEO/OTA/OCROTA/ESPELHO/VIGIA, no file actions."""
from pathlib import Path
import json,hashlib,sys,math
import numpy as np,cv2
D=Path(__file__).parent
def native_imports():
 import media_engines as M,feedback as F,engine as E,trecho_visual as T,neurona_010 as N0,neurona_011 as N1,vigia_010 as V0,vigia_011 as V1
 for module in (M,F,E,T,N0,N1,V0,V1):
  if Path(module.__file__).resolve().parent!=D.resolve():raise ValueError('unexpected native module')
 return M,F,E,T,N0,N1,V0,V1
M,F,E,T,N0,N1,V0,V1=native_imports()
cv2.setNumThreads(1)
def clip(x):return min(1.,max(0.,float(x)))
def vig(a,b,chrom=True):
 r=V1.executar({'imagem_a':a.tolist(),'imagem_b':b.tolist(),'chromatic_mode':chrom,'chromatic_threshold':.12,'chromatic_concentration':4,'chromatic_global_limit':.12})
 if 'erro' in r:raise ValueError(r['erro'])
 assert r['autoriza_exclusao'] is False
 return r
def vfields(v):
 c=v['chromatic'];return [clip(v['global_residual']),clip(v['local_excess']),clip(v['local_peak']),clip(v['concentration']/12),clip(c['global_residual']),clip(c['local_excess']),clip(c['local_peak']),clip(c['concentration']/12)]
def aligned(a,b,e):
 x,y=M.image_rgb(a),M.image_rgb(b);ang=e['espelho_angular'];t=ang.get('destaque')
 # Use only unique native orientation hypothesis, no inferred reconstruction.
 if isinstance(t,str) and t.startswith(('rotacao_','espelho_horizontal_rotacao_')):
  if t.startswith('espelho'):x=np.fliplr(x)
  degrees=int(t.rsplit('_',1)[1]);x=np.rot90(x,-degrees//90)
  transformed=t!='rotacao_0'
 else:transformed=False
 return np.ascontiguousarray(x),np.ascontiguousarray(y),transformed
def evidence(a,b):
 e=M.image_compare(a,b,strictness=3);x,y,transformed=aligned(a,b,e);g=e['gemeo_visual'];base=F.features(e,'images')
 # Baseline uses raw, unaligned thumbnail; candidate reuses verified VIGIA on five bounded regions, 64x64 each.
 rawx=M.image_rgb(a);rawy=M.image_rgb(b)
 resize=lambda z,n:cv2.resize(z,(n,n),interpolation=cv2.INTER_AREA)
 va=vig(resize(rawx,64),resize(rawy,64))
 full=vig(resize(x,64),resize(y,64));xx,yy=resize(x,128),resize(y,128)
 coords=((0,0),(0,64),(64,0),(64,64),(32,32))
 tiles=[vig(xx[i:i+64,j:j+64],yy[i:i+64,j:j+64]) for i,j in coords]
 tv=[vfields(t) for t in tiles];worst=[max(q[k] for q in tv) for k in range(len(tv[0]))]
 # Crop is only excerpt evidence, never same-file identity. Query native matcher only when suspicious geometry and MAE.
 da,db=M.actual_dimensions(a),M.actual_dimensions(b);area=min(da[0]*da[1],db[0]*db[1])/max(da[0]*da[1],db[0]*db[1]);aspect=min(da[0]/da[1],db[0]/db[1])/max(da[0]/da[1],db[0]/db[1])
 crop={'state':'not_requested'}
 if e['normalized_pixel_mae']>.035 and (area<.92 or aspect<.94):crop=T.image_match(a,b)
 coverage=crop.get('rect',[0,0,0,0]);coverage=coverage[2]*coverage[3]
 excerpt=crop.get('state')=='candidato_trecho' and coverage<.90
 orientations=sorted(q['distancia'] for q in e['espelho_angular']['orientacoes'] if q['aspecto_compativel']);best=orientations[0] if orientations else 1.;margin=orientations[1]-best if len(orientations)>1 else 0.
 new=base+[g['distancia_estrutural'],g['mae_normalizado'],g['distancia_cdf'],1-g['razao_aspectos']]+vfields(full)+worst+[float(transformed),clip(best),clip(margin),float(e['espelho_angular']['estado']=='orientacao_ambigua'),float(excerpt),clip(crop.get('correlation',0)),clip(coverage),clip(crop.get('spatial_margin',0))]
 return {'old':base,'new':[clip(v) for v in new],'dhash':(int(E.fingerprint(a),16)^int(E.fingerprint(b),16)).bit_count(),'gemeo':bool(g['candidato_visual']),'vigia_baseline_abstain':bool(va['abstain']),'local_max':max(worst[1],worst[5]),'excerpt_only':excerpt,'decoded_equal':bool(e['decoded_rgba_identical']),'same_bytes':E.digest(a)==E.digest(b),'orientation':e['espelho_angular']['estado'],'crop':{k:crop[k] for k in ('state','rect','correlation','color_mae','spatial_margin') if k in crop},'autoriza_exclusao':False}
def decision(ev,probability,threshold,local_limit):
 if ev['same_bytes']:return {'state':'sha_exact_requires_native_revalidation','review_candidate':False,'autoriza_exclusao':False}
 if ev['decoded_equal']:why='decoded_pixels_ambiguity'
 elif ev['excerpt_only']:why='excerpt_only_review'
 elif ev['local_max']>local_limit:why='localized_difference_abstain'
 elif probability<threshold:why='uncertain'
 else:return {'state':'consultive_review_candidate','review_candidate':True,'autoriza_exclusao':False}
 return {'state':why,'review_candidate':False,'autoriza_exclusao':False}
