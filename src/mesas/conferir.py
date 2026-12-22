# RIP: confere fontes Python SEM executar nada do programa (so le a arvore do codigo).
# entrada (stdin): {"arquivos":[{"nome":..., "texto":...}]}  saida: lista de listas de erros
import ast, sys, json, builtins, difflib, importlib.util
def instalado(m):
    try: return importlib.util.find_spec(m) is not None
    except Exception: return True
sys.stdout.reconfigure(encoding="utf-8"); sys.stdin.reconfigure(encoding="utf-8")
def nomes(t):
    decl=set(dir(builtins))|{"__file__","__name__","__doc__","__path__","__annotations__","unicode","basestring","long","file"}; estrela=False
    for n in ast.walk(t):
        if isinstance(n,(ast.FunctionDef,ast.AsyncFunctionDef,ast.ClassDef)): decl.add(n.name)
        if isinstance(n,ast.arg): decl.add(n.arg)
        if isinstance(n,ast.Name) and isinstance(n.ctx,(ast.Store,ast.Del)): decl.add(n.id)
        if isinstance(n,ast.ExceptHandler) and n.name: decl.add(n.name)
        if isinstance(n,(ast.Global,ast.Nonlocal)): decl.update(n.names)
        if isinstance(n,(ast.MatchAs,ast.MatchStar)) and n.name: decl.add(n.name)
        if isinstance(n,(ast.Import,ast.ImportFrom)):
            for a in n.names:
                if a.name=="*": estrela=True
                decl.add((a.asname or a.name).split(".")[0])
    return decl,estrela
def topo(t):
    s,_=nomes(t); return s
def conferir(arqs):
    arv={}; out=[]
    for a in arqs:
        try: arv[a["nome"]]=ast.parse(a["texto"].lstrip("\ufeff"))
        except (SyntaxError,ValueError): pass
    mods={k[:-3].replace("/","."):topo(v) for k,v in arv.items() if k.endswith(".py")}
    for a in arqs:
        e=[]; s=a["texto"].lstrip("\ufeff")
        try: t=ast.parse(s)
        except SyntaxError as x:
            out.append([{"tipo":"sintaxe","linha":x.lineno or 1,"col":max(0,(x.offset or 1)-1),"msg":x.msg}]); continue
        except ValueError as x:
            out.append([{"tipo":"sintaxe","linha":1,"col":0,"msg":str(x)}]); continue
        decl,estrela=nomes(t)
        alias={}
        for n in ast.walk(t):
            if isinstance(n,ast.Import):
                for m in n.names: alias[m.asname or m.name]=m.name
        guard={id(y) for n in ast.walk(t) if isinstance(n,ast.Try) and any('NameError' in ast.dump(h.type) if h.type else False for h in n.handlers) for b in n.body for y in ast.walk(b)}
        if not estrela:
            for n in ast.walk(t):
                if isinstance(n,ast.Name) and isinstance(n.ctx,ast.Load) and n.id not in decl and id(n) not in guard:
                    e.append({"tipo":"nome","nome":n.id,"linha":n.lineno,"col":len(s.split("\n")[n.lineno-1].encode()[:n.col_offset].decode(errors="ignore")),"msg":"nome '%s' nunca foi definido"%n.id,"perto":difflib.get_close_matches(n.id,sorted(decl),4,.6)})
        protegidos={id(y) for n in ast.walk(t) if isinstance(n,(ast.Try,ast.If)) for y in ast.walk(n)}
        for n in ast.walk(t):
            if isinstance(n,ast.Attribute) and isinstance(n.value,ast.Name) and alias.get(n.value.id) in mods and n.attr not in mods[alias[n.value.id]]:
                m=mods[alias[n.value.id]]
                e.append({"tipo":"membro","nome":n.attr,"linha":n.end_lineno,"col":n.end_col_offset-len(n.attr),"msg":"'%s' nao existe em %s"%(n.attr,alias[n.value.id]),"perto":difflib.get_close_matches(n.attr,sorted(m),4,.6)})
            if isinstance(n,ast.ImportFrom) and n.level==0 and n.module in mods:
                for x in n.names:
                    if x.name!="*" and x.name not in mods[n.module] and (n.module+"."+x.name) not in mods:
                        e.append({"tipo":"nome","nome":x.name,"linha":n.lineno,"col":-1,"msg":"'%s' nao existe em %s"%(x.name,n.module),"perto":difflib.get_close_matches(x.name,sorted(mods[n.module]),4,.6)})
            nome=n.module if isinstance(n,ast.ImportFrom) and n.level==0 else None
            for m in ([nome] if nome else [x.name for x in n.names] if isinstance(n,ast.Import) else []):
                r=m.split(".")[0]
                if id(n) not in protegidos and "." not in m and m not in mods and r not in sys.stdlib_module_names and not any(k==r or k.startswith(r+".") for k in mods):
                    p=[x for x in difflib.get_close_matches(m,sorted(set(mods)|set(sys.stdlib_module_names)),3,.75) if abs(len(x)-len(m))<3]
                    if p and not instalado(m): e.append({"tipo":"modulo","nome":m,"linha":n.lineno,"col":-1,"msg":"modulo '%s' nao encontrado"%m,"perto":p})
        out.append(e)
    return out
d=json.loads(sys.stdin.read())
if "lotes" in d: print(json.dumps([conferir(l) for l in d["lotes"]]))
else: print(json.dumps(conferir(d["arquivos"])))
