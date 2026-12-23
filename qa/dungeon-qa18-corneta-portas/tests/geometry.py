"""Offline geometry comparison of actual authorized room anatomy JSON (not bundled).
Usage: python -B geometry.py rip-salas.json
No Unity, no installation, no asset extraction; clearance grid and conservative circle/box intersection.
"""
import json, math, collections, sys
with open(sys.argv[1], encoding='utf-8-sig') as f:
    a=next(x['anatomia'] for x in json.load(f) if x['id']==910005)
Lx,Lz=a['tam']; center=a['portas'][0]['centro']
def test(W,D,r):
    def X(x):
        cut=math.floor(center*W/Lx)+.5
        return .05+(cut-.05)*x/center if x<=center else cut+(W-.05-cut)*(x-center)/(Lx-center)
    def Z(z):return .05+(D-.1)*z/Lz
    blocks=[(X(u*Lx),Z(v*Lz),X((u+w)*Lx),Z((v+h)*Lz)) for u,v,w,h in a['bloqueios']]
    seats=[(X(s['pos'][0]),Z(s['pos'][2])) for s in a['assentos']]
    step=.05
    def xy(i):return i[0]*step,i[1]*step
    def clear(i):
        x,z=xy(i)
        return r<=x<=W-r and r<=z<=D-r and all(math.hypot(max(lo-x,0,x-hi),max(lz-z,0,z-hz))>=r for lo,lz,hi,hz in blocks)
    door=(round(X(center)/step),math.ceil(r/step)); visited=set();q=collections.deque([door]) if clear(door) else collections.deque()
    while q:
        k=q.popleft()
        if k in visited:continue
        visited.add(k)
        for dx,dz in ((1,0),(-1,0),(0,1),(0,-1)):
            nxt=(k[0]+dx,k[1]+dz)
            if nxt not in visited and clear(nxt):q.append(nxt)
    approaches=[]
    for seat in seats:
        candidates=sorted((math.dist(xy(k),seat),k) for k in visited if .2<=math.dist(xy(k),seat)<=1.7)
        k=next((k for _,k in candidates if all(math.dist(xy(k),xy(j))>=2*r for j in approaches)),None)
        if k is not None: approaches.append(k)
    return dict(W=W,D=D,radius=r,door_clear=clear(door),reachable_cells=len(visited),seat_min_dist=round(min(math.dist(x,y) for i,x in enumerate(seats) for y in seats[i+1:]),3),seats_approached=len(approaches),approach_min_dist=round(min((math.dist(xy(x),xy(y)) for i,x in enumerate(approaches) for y in approaches[i+1:]),default=0),3))
for W,D in ((3,3),(7,5)):
    for radius in (.25,.35,.45):
        result=test(W,D,radius)
        print(json.dumps(result))
        if W==7: assert result['door_clear'] and result['seats_approached']==4
