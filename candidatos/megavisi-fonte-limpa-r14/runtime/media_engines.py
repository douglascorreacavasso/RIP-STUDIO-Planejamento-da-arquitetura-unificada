"""Bounded, local media comparison. Similarity evidence is never deletion permission."""
from pathlib import Path
import hashlib,json,re,zipfile,unicodedata
from collections import Counter
from xml.etree import ElementTree as ET
import numpy as np
import cv2
from PIL import Image,ImageOps
from engine import safe
from upstream_visual import compare as ota_compare,sharpness as ocrota_sharpness
from gemeo_visual import executar as gemeo_compare
from trilha_quadros import executar as trilha_compare
from eco_documental import executar as eco_compare
from espelho_angular import executar as angular_compare

EXTENSIONS={'images':{'.jpg','.jpeg','.png','.bmp','.webp','.gif','.tif','.tiff','.heic'},'videos':{'.mp4','.mkv','.mov','.avi','.webm','.m4v','.wmv','.mpeg','.mpg'},'documents':{'.txt','.md','.csv','.tsv','.pdf','.docx'}}
MAX_TEXT=2_000_000

def image_rgb(path):
    with Image.open(path) as im:
        if im.width*im.height>50_000_000:raise ValueError('image exceeds pixel budget')
        im=ImageOps.exif_transpose(im).convert('RGB');im.thumbnail((320,320));return np.array(im)

def dhash(rgb):
    gray=cv2.cvtColor(rgb,cv2.COLOR_RGB2GRAY);g=cv2.resize(gray,(9,8),interpolation=cv2.INTER_AREA);out=0
    for b in (g[:,:-1]>g[:,1:]).ravel():out=(out<<1)|int(b)
    return f'{out:016x}'

def describe(rgb):
    # Whole-image feature adapter using OTA's published comparison schema (not its ROI inference).
    if min(rgb.shape[:2])<16:raise ValueError('image too small for OTA/OCROTA')
    r=np.ascontiguousarray(rgb);g=cv2.cvtColor(r,cv2.COLOR_RGB2GRAY).astype(np.float32);gx=cv2.Sobel(g,cv2.CV_32F,1,0);gy=cv2.Sobel(g,cv2.CV_32F,0,1);mag=np.hypot(gx,gy);ang=np.mod(np.arctan2(gy,gx),np.pi);hist=np.histogram(ang,bins=8,range=(0,np.pi),weights=mag)[0];hist=hist/max(float(hist.sum()),1e-8)
    bands=[float(np.std(cv2.GaussianBlur(g,(0,0),a)-cv2.GaussianBlur(g,(0,0),b))) for a,b in ((.5,1.5),(1.5,3),(3,6))]
    return dict(median_rgb=np.median(r,axis=(0,1)).tolist(),detail_bands=bands,gradient_histogram=hist.tolist(),edge_p90=float(np.percentile(mag,90)))

def pixel_identity(path):
    with Image.open(path) as im:
        if im.width*im.height>10_000_000:return None,None
        im=ImageOps.exif_transpose(im);dims=im.size;rgba=im.convert('RGBA');h=hashlib.sha256(f'RGBA:{dims[0]}:{dims[1]}:'.encode())
        for y in range(0,dims[1],128):h.update(rgba.crop((0,y,dims[0],min(y+128,dims[1]))).tobytes())
        return h.hexdigest(),list(dims)

def actual_dimensions(path):
    with Image.open(path) as im:
        w,h=im.size
        if im.getexif().get(274) in (5,6,7,8):w,h=h,w
        return [int(w),int(h)]

def image_compare(a,b,strictness=3):
    x,y=image_rgb(a),image_rgb(b);ha,da=pixel_identity(a);hb,db=pixel_identity(b);angles=angular_compare({'imagem_a':{'pixels_rgb':cv2.resize(x,(8,8),interpolation=cv2.INTER_AREA).tolist(),'dimensoes_origem':actual_dimensions(a)},'imagem_b':{'pixels_rgb':cv2.resize(y,(8,8),interpolation=cv2.INTER_AREA).tolist(),'dimensoes_origem':actual_dimensions(b)}},{'distancia_max':.025+.015*min(7,max(0,strictness))});xx=cv2.resize(x,(128,128));yy=cv2.resize(y,(128,128));delta=abs(xx.astype(np.float32)-yy.astype(np.float32));return {'dhash_distance':(int(dhash(x),16)^int(dhash(y),16)).bit_count(),'normalized_pixel_mae':float(delta.mean()/255),'decoded_rgba_identical':None if ha is None or hb is None else ha==hb,'espelho_angular':angles,'ota_appearance':ota_compare(describe(x),describe(y)), 'gemeo_visual':gemeo_compare({'imagem_a':{'pixels_rgb':cv2.resize(x,(8,8),interpolation=cv2.INTER_AREA).tolist(),'dimensoes_origem':actual_dimensions(a)},'imagem_b':{'pixels_rgb':cv2.resize(y,(8,8),interpolation=cv2.INTER_AREA).tolist(),'dimensoes_origem':actual_dimensions(b)}}),'ocrota_sharpness':[ocrota_sharpness(x),ocrota_sharpness(y)],'scope':'visual evidence only; no physical identity or automatic removal'}

def video_signature(path):
    cap=cv2.VideoCapture(str(path))
    try:
        if not cap.isOpened():raise ValueError('video not decoded')
        n=int(cap.get(cv2.CAP_PROP_FRAME_COUNT));fps=float(cap.get(cv2.CAP_PROP_FPS))
        if n<1 or not np.isfinite(fps) or fps<=0:raise ValueError('invalid video metadata')
        samples=[];timeline=[];seen=set();mid=None
        for i,q in enumerate((.1,.3,.5,.7,.9)):
            pos=min(n-1,int((n-1)*q));cap.set(cv2.CAP_PROP_POS_FRAMES,pos);ok,frame=cap.read()
            if not ok or frame is None or frame.shape[0]*frame.shape[1]>50_000_000:raise ValueError('incomplete video samples')
            rgb=cv2.cvtColor(cv2.resize(frame,(256,144),interpolation=cv2.INTER_AREA),cv2.COLOR_BGR2RGB);samples.append(dhash(rgb))
            if pos not in seen:seen.add(pos);timeline.append({'tempo_s':pos/fps,'sha256_miniatura':hashlib.sha256(rgb.tobytes()).hexdigest()})
            if i==2:mid=rgb
        return samples[2],{'frames':n,'duration':n/fps,'fingerprints':samples,'timeline':timeline,'method':'five ordered samples; no audio comparison'},mid
    finally:cap.release()

def document_text(path):
    p=Path(path);ext=p.suffix.lower();s=safe(p)
    if s.st_size>100_000_000:raise ValueError('document exceeds file budget')
    if ext in ('.txt','.md','.csv','.tsv'):
        if s.st_size>MAX_TEXT:raise ValueError('text exceeds budget')
        b=p.read_bytes()
        try:t=b.decode('utf-8-sig')
        except UnicodeDecodeError:t=b.decode('cp1252',errors='strict')
    elif ext=='.docx':
        with zipfile.ZipFile(p) as z:
            info=z.getinfo('word/document.xml')
            if info.file_size>MAX_TEXT:raise ValueError('document XML exceeds budget')
            raw=z.read(info);
            if b'<!DOCTYPE' in raw.upper() or b'<!ENTITY' in raw.upper():raise ValueError('XML DTD forbidden')
            root=ET.fromstring(raw);t='\n'.join(x.text or '' for x in root.iter() if x.tag.endswith('}t'))
    elif ext=='.pdf':
        from pypdf import PdfReader
        rd=PdfReader(str(p),strict=True)
        if rd.is_encrypted or len(rd.pages)>100:raise ValueError('encrypted or large PDF; exact hash only')
        parts=[];total=0
        for page in rd.pages:
            st=page.get_contents()
            if st and len(st.get_data())>10_000_000:raise ValueError('PDF page stream exceeds budget')
            q=page.extract_text() or '';total+=len(q)
            if total>MAX_TEXT:raise ValueError('extracted text exceeds budget')
            parts.append(q)
        t='\n'.join(parts)
    else:raise ValueError('unsupported document')
    t=unicodedata.normalize('NFKC',t);t=' '.join(t.casefold().split());
    if not t:raise ValueError('no extractable text; no OCR claim')
    return t

def document_signature(path):
    t=document_text(path);words=re.findall(r'\w+',t,flags=re.UNICODE);c=Counter(words[:100_000]);v=[0]*64
    for token,weight in c.items():
        x=int.from_bytes(hashlib.blake2b(token.encode(),digest_size=8).digest(),'big')
        for i in range(64):v[i]+=weight if x>>i&1 else -weight
    h=sum(1<<i for i,w in enumerate(v) if w>0);return f'{h:016x}',{'text_sha256':hashlib.sha256(t.encode()).hexdigest(),'words':len(words),'method':'normalized text and token SimHash; layout/macro/image not compared'},None

def media_fingerprint(path,kind):
    if kind=='videos':return video_signature(path)[:2]
    if kind=='documents':return document_signature(path)[:2]
    raise ValueError('use original image engine')

def compare_pair(a,b,kind,strictness=3):
    if kind=='images':return image_compare(a,b,strictness)
    if kind=='videos':
        _,x,_=video_signature(a);_,y,_=video_signature(b);dist=[(int(i,16)^int(j,16)).bit_count() for i,j in zip(x['fingerprints'],y['fingerprints'])];return {'sample_distances':dist,'duration_seconds':[round(x['duration'],3),round(y['duration'],3)],'trilha_de_quadros':trilha_compare({'video_a':{'duracao_s':x['duration'],'amostras':x['timeline']},'video_b':{'duracao_s':y['duration'],'amostras':y['timeline']}}),'scope':'five sample comparisons; not full video, no audio'}
    x,xx,_=document_signature(a);y,yy,_=document_signature(b);ta,tb=document_text(a),document_text(b);eco=eco_compare({'doc_a':{'extracao_completa':Path(a).suffix.lower() in ('.txt','.md','.csv','.tsv'),'secoes':[{'titulo':'','texto':ta}]},'doc_b':{'extracao_completa':Path(b).suffix.lower() in ('.txt','.md','.csv','.tsv'),'secoes':[{'titulo':'','texto':tb}]}});return {'eco_documental':eco,'normalized_text_identical':xx['text_sha256']==yy['text_sha256'],'simhash_distance':(int(x,16)^int(y,16)).bit_count(),'words':[xx['words'],yy['words']],'scope':'text only; not byte identity'}

