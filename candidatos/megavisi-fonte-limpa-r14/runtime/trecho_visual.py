"""P12: bounded selected-pair excerpt evidence; no selection or action authority."""
from pathlib import Path
import re, difflib, math
import numpy as np
import cv2
from PIL import Image, ImageOps, ImageDraw
from media_engines import document_text, dhash
from engine import safe
SCOPE='Evidencia de trecho; nao prova identidade de arquivo nem autoriza mover.'
def result(state, **kw):return dict(schema='megavisi.excerpt-evidence/1',state=state,scope=SCOPE,authorized_to_move=False,**kw)
def signature(p):
    s=safe(p)
    return (s.st_size,s.st_mtime_ns,f'{s.st_dev}:{s.st_ino}')
def indexed(index,path):
    p=Path(path).absolute()
    if index.root_for(p) is None:raise ValueError('outside root')
    row=index.db.execute('SELECT size,mtime,identity FROM photos WHERE path=? AND error IS NULL',(str(p),)).fetchone()
    if row is None:raise ValueError('not indexed')
    p=index._validate_path(p)
    if signature(p)!=row:raise ValueError('file changed; rescan required')
    return p,row
def bounded_image(path):
    with Image.open(path) as raw:
        if raw.width*raw.height>50_000_000:raise ValueError('image exceeds pixel budget')
        im=ImageOps.exif_transpose(raw).convert('RGB')
        im.thumbnail((384,384),Image.Resampling.LANCZOS)
        return np.asarray(im)
def image_match(a,b):
    x,y=bounded_image(a),bounded_image(b)
    outcomes=[]
    for label,outer,part in [('A',x,y),('B',y,x)]:
        h,w=outer.shape[:2]; g=cv2.cvtColor(outer,cv2.COLOR_RGB2GRAY)
        for factor in (.35,.45,.55,.65,.75,.85,1.,1.15,1.3):
            tw,th=round(part.shape[1]*factor),round(part.shape[0]*factor)
            if min(tw,th)<16 or tw>w or th>h or tw*th>.92*w*h:continue
            pat=cv2.resize(part,(tw,th),interpolation=cv2.INTER_AREA if factor<1 else cv2.INTER_LINEAR)
            gray=cv2.cvtColor(pat,cv2.COLOR_RGB2GRAY)
            if gray.std()<12 or np.mean(np.abs(cv2.Sobel(gray,cv2.CV_32F,1,0)))<5:continue
            m=cv2.matchTemplate(g,gray,cv2.TM_CCOEFF_NORMED)
            _,score,_,(px,py)=cv2.minMaxLoc(m)
            if not math.isfinite(score):continue
            roi=outer[py:py+th,px:px+tw]
            mae=float(np.abs(roi.astype(np.float32)-pat.astype(np.float32)).mean()/255)
            exclusion=m.copy();exclusion[max(0,py-th//2):py+th//2+1,max(0,px-tw//2):px+tw//2+1]=-1
            margin=score-float(exclusion.max())
            outcomes.append(dict(container=label,rect=[round(px/w,5),round(py/h,5),round(tw/w,5),round(th/h,5)],correlation=round(score,5),color_mae=round(mae,5),spatial_margin=round(margin,5),rank=score-mae))
    if not outcomes:return result('inconclusivo',motivo='Sem detalhe ou escala suficiente',metodo='multiescala limitado')
    best=max(outcomes,key=lambda q:q.pop('rank'))
    state='candidato_trecho' if best['correlation']>=.96 and best['color_mae']<=.10 and best['spatial_margin']>=.035 else 'inconclusivo'
    return result(state,metodo='localizacao espacial multiescala, sem rotacao e sem varredura global',**best)
def sample_video(path):
    cap=cv2.VideoCapture(str(path))
    try:
        n=int(cap.get(cv2.CAP_PROP_FRAME_COUNT));fps=float(cap.get(cv2.CAP_PROP_FPS))
        if not cap.isOpened() or n<1 or not math.isfinite(fps) or fps<2 or n/fps>120:raise ValueError('video fora do limite 2 fps/120 s')
        samples=[]
        for i in range(int(n/fps*2)):
            frame=int(i*fps/2);cap.set(cv2.CAP_PROP_POS_FRAMES,frame);ok,im=cap.read()
            if not ok or im is None or im.shape[0]*im.shape[1]>50_000_000:raise ValueError('incomplete video samples')
            rgb=cv2.cvtColor(cv2.resize(im,(32,24),interpolation=cv2.INTER_AREA),cv2.COLOR_BGR2RGB)
            samples.append((int(dhash(rgb),16),rgb))
        return samples
    finally:cap.release()
def video_match(a,b):
    x,y=sample_video(a),sample_video(b)
    if len(x)<len(y):x,y=y,x;container='B'
    else:container='A'
    if len(y)<6 or len(x)<=len(y):return result('inconclusivo',motivo='Trecho minimo 3 s e duracoes diferentes')
    # Sufficient changes distinguish clips from repeated static/blank frames.
    if len({q[0] for q in y})<3:return result('inconclusivo',motivo='Pouca variacao temporal')
    runs=[]
    for offset in range(len(x)-len(y)+1):
        ds=[(u[0]^v[0]).bit_count() for u,v in zip(x[offset:],y)]
        color=float(np.mean([np.abs(u[1].astype(np.float32)-v[1].astype(np.float32)).mean()/255 for u,v in zip(x[offset:],y)]))
        runs.append((sum(ds)/len(ds)+64*color,offset,float(np.mean(ds)),color,max(ds)))
    score,offset,mean,color,worst=min(runs)
    rival=min((r[0] for r in runs if abs(r[1]-offset)>1),default=999)
    state='candidato_trecho' if mean<=4 and worst<=10 and color<=.07 and rival-score>=1.5 else 'inconclusivo'
    return result(state,metodo='amostras ordenadas 2/s, maximo 120s, sem audio',container=container,inicio_s=offset/2,amostras=len(y),distancia_media=mean,cor_mae=color,distancia_maxima=worst,margem=rival-score)
def text_match(a,b):
    aa,bb=[re.findall(r'\w+',document_text(p))[:4000] for p in (a,b)]
    if min(len(aa),len(bb))<12:return result('inconclusivo',motivo='Minimo 12 tokens')
    block=difflib.SequenceMatcher(None,aa,bb,autojunk=True).find_longest_match()
    coverage=block.size/min(len(aa),len(bb))
    return result('candidato_trecho' if block.size>=12 and coverage>=.8 and len(aa)!=len(bb) else 'inconclusivo',metodo='bloco contiguo normalizado, primeiros 4000 tokens; sem OCR',inicio_token_a=block.a,inicio_token_b=block.b,tokens=block.size,cobertura=coverage)
def compare_indexed(index,a,b):
    a,sa=indexed(index,a);b,sb=indexed(index,b)
    if a==b or sa[2]==sb[2]:raise ValueError('same physical file')
    ev={'images':image_match,'videos':video_match,'documents':text_match}[index.kind](a,b)
    if signature(a)!=sa or signature(b)!=sb:raise ValueError('file changed; rescan required')
    return ev
def previews(index,a,b,ev):
    # Display fixture or authorized selected files only; recheck membership and stable metadata.
    a,sa=indexed(index,a);b,sb=indexed(index,b);out=[]
    for key,p in [('A',a),('B',b)]:
        if index.kind=='documents':out.append(document_text(p)[:450]);continue
        if index.kind=='images':
            im=Image.fromarray(bounded_image(p))
            if ev.get('container')==key and ev.get('state')=='candidato_trecho' and 'rect' in ev:
                x,y,w,h=ev['rect'];iw,ih=im.size
                ImageDraw.Draw(im).rectangle((round(x*iw),round(y*ih),round((x+w)*iw)-1,round((y+h)*ih)-1),outline='#b5fb36',width=3)
        else:
            cap=cv2.VideoCapture(str(p))
            try:
                t=ev.get('inicio_s',0) if ev.get('container')==key else 0
                cap.set(cv2.CAP_PROP_POS_MSEC,t*1000);ok,fr=cap.read()
                if not ok or fr is None or fr.shape[0]*fr.shape[1]>50_000_000:raise ValueError('incomplete video samples')
                im=Image.fromarray(cv2.cvtColor(fr,cv2.COLOR_BGR2RGB))
            finally:cap.release()
        im.thumbnail((300,230));out.append(im)
    if signature(a)!=sa or signature(b)!=sb:raise ValueError('file changed; rescan required')
    return out

