# RIP · modelo 3D → formato do mod (rmodelo.json + texturas PNG). Lê .gltf/.glb (e .blend via Blender/bpy).
# Converte o sistema de coordenadas do glTF (mão direita) para o da Unity (mão esquerda).
import json,base64,struct,sys,os,math
def ler(arq):
    if arq.lower().endswith('.glb'):
        b=open(arq,'rb').read();assert b[:4]==b'glTF'
        off=12;js=None;binc=b''
        while off<len(b):
            ln,tp=struct.unpack('<II',b[off:off+8]);ch=b[off+8:off+8+ln];off+=8+ln
            if tp==0x4E4F534A:js=json.loads(ch)
            elif tp==0x004E4942:binc=ch
        bufs=[binc]
    else:
        js=json.load(open(arq,encoding='utf-8'));bufs=[]
        for bf in js['buffers']:
            u=bf['uri'];bufs.append(base64.b64decode(u.split(',',1)[1]) if u.startswith('data:') else open(os.path.join(os.path.dirname(arq),u),'rb').read())
    return js,bufs
TIPO={5120:'b',5121:'B',5122:'h',5123:'H',5125:'I',5126:'f'};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def acc(js,bufs,i):
    a=js['accessors'][i];bv=js['bufferViews'][a['bufferView']];t=TIPO[a['componentType']];n=NC[a['type']];sz=struct.calcsize(t)
    base=bv.get('byteOffset',0)+a.get('byteOffset',0);stride=bv.get('byteStride',sz*n);buf=bufs[bv.get('buffer',0)];out=[]
    for k in range(a['count']):
        o=base+k*stride;v=struct.unpack_from('<'+t*n,buf,o)
        if a.get('normalized'):v=[x/{'b':127,'B':255,'h':32767,'H':65535}[t] for x in v]
        out.append(v)
    return out
def r5(x):return round(x,5)
def converter(arq,saida,nome,pixel=True):
    js,bufs=ler(arq);os.makedirs(saida,exist_ok=True)
    texs=[]
    for i,img in enumerate(js.get('images',[])):
        if 'uri' in img and img['uri'].startswith('data:'):dados=base64.b64decode(img['uri'].split(',',1)[1])
        elif 'bufferView' in img:bv=js['bufferViews'][img['bufferView']];dados=bufs[bv.get('buffer',0)][bv.get('byteOffset',0):bv.get('byteOffset',0)+bv['byteLength']]
        else:dados=open(os.path.join(os.path.dirname(arq),img['uri']),'rb').read()
        ext='.png' if dados[:4]==b'\x89PNG' else '.jpg';f=f'{nome}_tex{i}{ext}';open(os.path.join(saida,f),'wb').write(dados);texs.append(f)
    mats=[]
    for m in js.get('materials',[]):
        p=m.get('pbrMetallicRoughness',{});t=p.get('baseColorTexture')
        tex=texs[js['textures'][t['index']]['source']] if t is not None else None
        mats.append({'nome':m.get('name',''),'tex':tex,'cor':[r5(x) for x in p.get('baseColorFactor',[1,1,1,1])],'corte':m.get('alphaCutoff',0.5) if m.get('alphaMode')=='MASK' else None,'transp':m.get('alphaMode')=='BLEND','duplo':bool(m.get('doubleSided')),
                     'emissao':[r5(x) for x in m.get('emissiveFactor',[0,0,0])]})
    if not mats:mats=[{'tex':None,'cor':[1,1,1,1],'corte':None,'transp':False,'duplo':False,'emissao':[0,0,0]}]
    malhas=[]
    for me in js['meshes']:
        prims=[]
        for pr in me['primitives']:
            at=pr['attributes'];P=acc(js,bufs,at['POSITION']);N=acc(js,bufs,at['NORMAL']) if 'NORMAL' in at else None;UV=acc(js,bufs,at['TEXCOORD_0']) if 'TEXCOORD_0' in at else None
            I=[x[0] for x in acc(js,bufs,pr['indices'])] if 'indices' in pr else list(range(len(P)))
            tri=[];[tri.extend((I[k],I[k+2],I[k+1])) for k in range(0,len(I)-2,3)]  # inverte o sentido (mão esquerda)
            prims.append({'v':[r5(c) for p in P for c in (-p[0],p[1],p[2])],'n':[r5(c) for p in N for c in (-p[0],p[1],p[2])] if N else [],
                          'uv':[r5(c) for p in UV for c in (p[0],1-p[1])] if UV else [],'i':tri,'mat':pr.get('material',0)})
        malhas.append(prims)
    pais={}
    for i,n in enumerate(js['nodes']):
        for c in n.get('children',[]):pais[c]=i
    def trs(n):
        if 'matrix' in n:
            m=n['matrix'];t=[m[12],m[13],m[14]];sx=math.sqrt(m[0]**2+m[1]**2+m[2]**2);sy=math.sqrt(m[4]**2+m[5]**2+m[6]**2);sz=math.sqrt(m[8]**2+m[9]**2+m[10]**2)
            r=[[m[0]/sx,m[4]/sy,m[8]/sz],[m[1]/sx,m[5]/sy,m[9]/sz],[m[2]/sx,m[6]/sy,m[10]/sz]];tr=r[0][0]+r[1][1]+r[2][2]
            if tr>0:s=math.sqrt(tr+1)*2;q=[(r[2][1]-r[1][2])/s,(r[0][2]-r[2][0])/s,(r[1][0]-r[0][1])/s,s/4]
            elif r[0][0]>r[1][1] and r[0][0]>r[2][2]:s=math.sqrt(1+r[0][0]-r[1][1]-r[2][2])*2;q=[s/4,(r[0][1]+r[1][0])/s,(r[0][2]+r[2][0])/s,(r[2][1]-r[1][2])/s]
            elif r[1][1]>r[2][2]:s=math.sqrt(1+r[1][1]-r[0][0]-r[2][2])*2;q=[(r[0][1]+r[1][0])/s,s/4,(r[1][2]+r[2][1])/s,(r[0][2]-r[2][0])/s]
            else:s=math.sqrt(1+r[2][2]-r[0][0]-r[1][1])*2;q=[(r[0][2]+r[2][0])/s,(r[1][2]+r[2][1])/s,s/4,(r[1][0]-r[0][1])/s]
            return t,q,[sx,sy,sz]
        return n.get('translation',[0,0,0]),n.get('rotation',[0,0,0,1]),n.get('scale',[1,1,1])
    nos=[]
    for i,n in enumerate(js['nodes']):
        t,q,s=trs(n);nos.append({'nome':n.get('name',f'no{i}'),'pai':pais.get(i,-1),'t':[r5(-t[0]),r5(t[1]),r5(t[2])],'r':[r5(q[0]),r5(-q[1]),r5(-q[2]),r5(q[3])],'s':[r5(x) for x in s],'malha':n.get('mesh',-1)})
    cena=js['scenes'][js.get('scene',0)]['nodes'] if js.get('scenes') else [i for i in range(len(nos)) if nos[i]['pai']==-1]
    anims=[]
    for a in js.get('animations',[]):
        canais=[];dur=0
        for c in a['channels']:
            sm=a['samplers'][c['sampler']];T=[x[0] for x in acc(js,bufs,sm['input'])];V=acc(js,bufs,sm['output']);path=c['target']['path']
            if path=='weights':continue
            dur=max(dur,T[-1] if T else 0)
            if path=='translation':V=[(-v[0],v[1],v[2]) for v in V]
            elif path=='rotation':V=[(v[0],-v[1],-v[2],v[3]) for v in V]
            if sm.get('interpolation')=='CUBICSPLINE':V=V[1::3]
            canais.append({'no':c['target']['node'],'tipo':path[0],'tempos':[r5(x) for x in T],'valores':[r5(x) for v in V for x in v],'passo':sm.get('interpolation')=='STEP'})
        anims.append({'nome':a.get('name','anim'),'dur':r5(dur),'canais':canais})
    out={'formato':'rip-modelo/1','nome':nome,'pixel':pixel,'origem':os.path.basename(arq),'raizes':cena,'nos':nos,'malhas':malhas,'mats':mats,'anims':anims}
    f=os.path.join(saida,nome+'.rmodelo.json');json.dump(out,open(f,'w'),separators=(',',':'))
    return f,sum(len(p['v'])//3 for m in malhas for p in m),len(anims),texs
if __name__=='__main__':
    print(converter(sys.argv[1],sys.argv[2],sys.argv[3],len(sys.argv)<5 or sys.argv[4]!='suave'))
