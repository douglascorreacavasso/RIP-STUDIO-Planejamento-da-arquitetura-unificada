"""R2 research: canonical pair order, native VIGIA regional detail and calibrated subspace ensemble."""
import numpy as np,cv2
from neural_evidence import evidence,aligned,M,E,vig,vfields,clip,decision
def extended(a,b):
 # Deterministic order removes implicit original/variant orientation from training.
 if E.digest(a)>E.digest(b):a,b=b,a
 r=evidence(a,b);x,y,_=aligned(a,b,M.image_compare(a,b,strictness=3))
 xx,yy=(cv2.resize(z,(256,192),interpolation=cv2.INTER_AREA) for z in (x,y))
 tiles=[vfields(vig(xx[i:i+64,j:j+64],yy[i:i+64,j:j+64])) for i in (0,64,128) for j in (0,64,128,192)]
 a=np.asarray(tiles);top=a.max(axis=0);med=np.median(a,axis=0)
 r['extended']=r['new']+[clip(v) for v in top.tolist()+med.tolist()]+[float(np.mean(a[:,1]>.08)),float(np.mean(a[:,5]>.08))]
 r['local_max_r2']=max(r['local_max'],float(top[1]),float(top[5]))
 r['local_subspace']=r['new'][7:27]+r['extended'][-18:]
 return r
def ambiguous(r):return bool(r['decoded_equal'] or r['excerpt_only'])
def neutral(r,p):return .5 if ambiguous(r) else p
def review(r,p,threshold,local_limit):
 return decision({**r,'local_max':r['local_max_r2']},p,threshold,local_limit)
