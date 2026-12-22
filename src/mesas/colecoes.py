# RIP: acha listas de fichas (lista ou dicionario de dicionarios) num fonte Python, sem executar.
import ast,sys,json
sys.stdin.reconfigure(encoding="utf-8"); s=sys.stdin.read(); t=ast.parse(s)
ls=[0]
for l in s.splitlines(True): ls.append(ls[-1]+len(l))
raw=s.splitlines(True)
def pos(l,c): return ls[l-1]+len(raw[l-1].encode()[:c].decode())
def u16(i): return len(s[:i].encode("utf-16-le"))//2
def faixa(n): return [u16(pos(n.lineno,n.col_offset)),u16(pos(n.end_lineno,n.end_col_offset))]
def ficha(d):
    o=[]
    for k,v in zip(d.keys,d.values):
        if not isinstance(k,ast.Constant): continue
        val=v
        neg=isinstance(v,ast.UnaryOp) and isinstance(v.op,ast.USub) and isinstance(v.operand,ast.Constant)
        tipo="texto" if isinstance(v,ast.Constant) and isinstance(v.value,str) else "numero" if neg or isinstance(v,ast.Constant) and isinstance(v.value,(int,float)) and not isinstance(v.value,bool) else "outro"
        o.append({"chave":str(k.value),"faixa":faixa(v),"tipo":tipo,"valor":(-v.operand.value if neg else v.value) if tipo!="outro" else None})
    return o
out=[]
for n in ast.walk(t):
    if isinstance(n,(ast.Assign,ast.AnnAssign)):
        a=n.targets[0] if isinstance(n,ast.Assign) else n.target; nome=a.id if isinstance(a,ast.Name) else a.attr if isinstance(a,ast.Attribute) else ""
        v=n.value
        if isinstance(v,ast.List) and len(v.elts)>1 and all(isinstance(x,ast.Dict) for x in v.elts): out.append({"nome":nome,"forma":"lista","itens":[{"faixa":faixa(x),"props":ficha(x)} for x in v.elts]})
        if isinstance(v,ast.Dict) and len(v.values)>1 and all(isinstance(x,ast.Dict) for x in v.values) and all(isinstance(k,ast.Constant) for k in v.keys): out.append({"nome":nome,"forma":"mapa","itens":[{"faixa":[faixa(k)[0],faixa(x)[1]],"chaveFaixa":faixa(k),"chave":str(k.value),"props":ficha(x)} for k,x in zip(v.keys,v.values)]})
print(json.dumps(out))
