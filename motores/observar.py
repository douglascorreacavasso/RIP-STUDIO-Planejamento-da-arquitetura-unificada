import cv2, numpy as np, json, sys
from ota.surface_observation import inspect_surface
from contour_observation import observe_shape

def scan(rgb):
    h,w=rgb.shape[:2]
    if not (24<=min(h,w) and max(h,w)<=4096): raise ValueError("24 a 4096 px")
    # Região visual selecionada pelo operador, sem inferir material ou escala.
    roi=[0,0,min(w,512),min(h,512)]
    _,surface=inspect_surface(rgb,roi,confirmed=True)
    shape=observe_shape(rgb,'plane')
    gray=(shape['gray']*255).round().astype('uint8')
    edges=cv2.Canny(gray,45,130)
    boxes=[]
    for c in sorted(cv2.findContours(edges,cv2.RETR_LIST,cv2.CHAIN_APPROX_SIMPLE)[0],key=cv2.contourArea,reverse=True)[:2000]:
        x,y,a,b=cv2.boundingRect(c)
        if a<24 or b<12 or a*b>w*h*.85 or len(cv2.approxPolyDP(c,0.025*cv2.arcLength(c,True),True))!=4: continue
        if any(max(abs(i-j) for i,j in zip((x,y,a,b),r))<6 for r in boxes): continue
        boxes.append([x,y,a,b])
        if len(boxes)==60: break
    return dict(ota=surface,ocrota=shape['segmentation'],boxes=boxes)
if __name__=='__main__':
    print(json.dumps(scan(cv2.cvtColor(cv2.imdecode(np.frombuffer(sys.stdin.buffer.read(),np.uint8),1),cv2.COLOR_BGR2RGB))))
