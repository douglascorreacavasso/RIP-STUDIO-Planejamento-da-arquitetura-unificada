"""VIGIA LOCAL: multiscale localized visual discrepancy evidence, no deletion."""
from math import isfinite
from statistics import median

def require(ok,msg):
    if not ok:raise ValueError(msg)
def bounded(v,lo,hi):return type(v) in (int,float) and lo<=v<=hi
def pixels(x):
    require(isinstance(x,list) and 16<=len(x)<=64,'matriz deve ter 16 a 64 linhas')
    h=len(x);w=len(x[0]) if isinstance(x[0],list) else 0
    require(16<=w<=64 and all(isinstance(row,list) and len(row)==w for row in x),'matriz irregular ou fora do limite')
    require(all(isinstance(p,list) and len(p)==3 and all(type(v) is int and 0<=v<=255 for v in p) for row in x for p in row),'RGB deve conter triplas inteiras 0..255')
    return w,h,[(.299*p[0]+.587*p[1]+.114*p[2])/255 for row in x for p in row]
def quantile(x,f):return x[int((len(x)-1)*f)]
def align(a,b):
    aa=sorted(a);bb=sorted(b);pa=quantile(aa,.9)-quantile(aa,.1);pb=quantile(bb,.9)-quantile(bb,.1)
    gain=max(.4,min(2.5,pa/pb)) if pb>=.02 and pa>=.02 else 1.0
    offset=median(a)-gain*median(b)
    return [max(0,min(1,gain*v+offset)) for v in b],gain,offset
def integral(x,w,h):
    p=[0.0]*((w+1)*(h+1))
    for y in range(h):
        row=0
        for x0 in range(w):
            row+=x[y*w+x0];p[(y+1)*(w+1)+x0+1]=p[y*(w+1)+x0+1]+row
    return p
def region(p,w,x,y,s):
    stride=w+1;return (p[(y+s)*stride+x+s]-p[y*stride+x+s]-p[(y+s)*stride+x]+p[y*stride+x])/(s*s)
def edges(a,w,h):
    out=[]
    for y in range(h):
        for x in range(w):
            i=y*w+x
            dx=abs(a[i]-a[i+1]) if x+1<w else 0
            dy=abs(a[i]-a[i+w]) if y+1<h else 0
            out.append((dx+dy)/2)
    return out
def analyze(a,b):
    w,h,x=pixels(a);wb,hb,y=pixels(b)
    require((w,h)==(wb,hb),'matrizes devem estar alinhadas e ter dimensões iguais')
    corrected,gain,offset=align(x,y)
    residual=[abs(p-q) for p,q in zip(x,corrected)]
    ea=edges(x,w,h);eb=edges(corrected,w,h)
    edge=[abs(p-q) for p,q in zip(ea,eb)]
    combined=[.7*r+.3*e for r,e in zip(residual,edge)]
    g=sum(combined)/len(combined);ri=integral(residual,w,h);ei=integral(edge,w,h);ci=integral(combined,w,h)
    levels=[]
    for s in sorted({max(3,min(w,h)//12),max(4,min(w,h)//6),max(6,min(w,h)//4)}):
        stride=max(1,s//2)
        ys=sorted(set(range(0,h-s+1,stride))|{h-s})
        xs=sorted(set(range(0,w-s+1,stride))|{w-s})
        tiles=[(region(ci,w,i,j,s),i,j) for j in ys for i in xs]
        top=max(tiles,key=lambda v:(v[0],-v[2],-v[1]))
        med=median(v[0] for v in tiles)
        score=max(0,top[0]-med)
        levels.append({'size':s,'peak':top[0],'median':med,'excess':score,'residual_peak_tile':region(ri,w,top[1],top[2],s),
                       'edge_peak_tile':region(ei,w,top[1],top[2],s),'tile':[top[1],top[2],s,s]})
    best=max(levels,key=lambda z:(z['excess'],-z['size']))
    return {'global_residual':g,'global_luma_residual':sum(residual)/len(residual),'global_edge_residual':sum(edge)/len(edge),
            'local_peak':best['peak'],'local_excess':best['excess'],'concentration':best['peak']/max(.005,g),
            'edge_at_peak':best['edge_peak_tile'],'tile':best['tile'],'levels':levels,'gain':gain,'offset':offset,'shape':[w,h]}

def chromatic_evidence(a,b,w,h):
    # Opponent differences are invariant to equal RGB offsets.
    def opponents(p):
        return ([ (v[0]-v[1])/255 for row in p for v in row],
                [ (v[2]-v[1])/255 for row in p for v in row])
    ax,ay=opponents(a);bx,by=opponents(b)
    # Median offset per opponent removes a uniform color cast; then quantify local residual.
    dx=median(ax)-median(bx);dy=median(ay)-median(by)
    residual=[(abs(u-v-dx)+abs(x-y-dy))/4 for u,v,x,y in zip(ax,bx,ay,by)]
    g=sum(residual)/len(residual);ii=integral(residual,w,h);levels=[]
    for size in sorted({max(3,min(w,h)//12),max(4,min(w,h)//6),max(6,min(w,h)//4)}):
        stride=max(1,size//2)
        xs=sorted(set(range(0,w-size+1,stride))|{w-size});ys=sorted(set(range(0,h-size+1,stride))|{h-size})
        tiles=[(region(ii,w,x,y,size),x,y) for x in xs for y in ys]
        peak,x,y=max(tiles,key=lambda z:(z[0],-z[2],-z[1]));background=median(v[0] for v in tiles)
        levels.append({'size':size,'peak':peak,'median':background,'excess':max(0,peak-background),'tile':[x,y,size,size]})
    best=max(levels,key=lambda z:(z['excess'],-z['size']))
    return {'global_residual':g,'local_excess':best['excess'],'local_peak':best['peak'],
            'concentration':best['peak']/max(.005,g),'tile':best['tile'],'levels':levels,'opponent_offsets':[dx,dy]}

def executar(entrada,parametros=None):
    try:
        require(isinstance(entrada,dict),'entrada inválida')
        a=entrada;local=a.get('local_threshold',.16);concentration=a.get('concentration_threshold',2.0);global_limit=a.get('global_limit',.12)
        require(bounded(local,0,1) and bounded(concentration,1,100) and bounded(global_limit,0,1),'limiares inválidos')
        r=analyze(a.get('imagem_a'),a.get('imagem_b'))
        localized=r['local_excess']>=local and r['concentration']>=concentration
        diffuse=r['global_residual']>global_limit
        r.update(localized=localized,abstain=diffuse or localized,reason='localized_change' if localized else ('diffuse_change' if diffuse else 'no_local_evidence'),
                 exige_revisao_humana=True,autoriza_exclusao=False)
        color_mode=a.get('chromatic_mode',False);require(type(color_mode) is bool,'chromatic_mode inválido')
        if color_mode:
            ct=a.get('chromatic_threshold',.07);cc=a.get('chromatic_concentration',2.0);cg=a.get('chromatic_global_limit',.12)
            require(bounded(ct,0,1) and bounded(cc,1,100) and bounded(cg,0,1),'limiares cromáticos inválidos')
            e=chromatic_evidence(a['imagem_a'],a['imagem_b'],*r['shape'])
            loc=e['local_excess']>=ct and e['concentration']>=cc
            dif=e['global_residual']>cg
            e.update(localized=loc,diffuse=dif);r['chromatic']=e
            if loc or dif:r['abstain']=True;r['reason']='chromatic_localized' if loc else 'chromatic_diffuse'
        return r
    except (TypeError,ValueError,IndexError,OverflowError) as e:return {'erro':str(e)}
