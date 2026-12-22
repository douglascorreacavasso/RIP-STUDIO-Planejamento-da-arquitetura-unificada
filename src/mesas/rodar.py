# RIP: roda um script Python numa COPIA, escondido e com freios: sem rede, sem abrir outros programas,
# sem gravar fora da copia; janelas do tkinter ficam ocultas, cada botao e apertado uma vez e tudo fecha sozinho.
import sys, os, json, traceback, runpy, threading, time, tempfile
alvo, limite = sys.argv[1], float(sys.argv[2]); raiz=os.path.realpath(os.getcwd()); erros=[]; info={"tk":False,"botoes":0}
tmp=os.path.realpath(tempfile.gettempdir())
class Bloqueado(PermissionError): pass
def registrar(t,v,tb):
    if isinstance(v,(Bloqueado,SystemExit,KeyboardInterrupt)) or "RIP bloqueou" in str(v): return
    q=[f for f in traceback.extract_tb(tb) if os.path.realpath(f.filename).startswith(raiz)]
    f=q[-1] if q else None; perto=[]
    try:
        l=list(traceback.TracebackException(t,v,tb,compact=True).format_exception_only())[-1]
        import re
        m=re.search(r"Did you mean: '([^']+)'",l); perto=[m.group(1)] if m else []
    except Exception: l=str(v)
    e={"classe":t.__name__,"msg":str(v)[:300],"linha":f.lineno if f else 0,"arquivo":os.path.relpath(f.filename,raiz).replace(os.sep,"/") if f else "","perto":perto,"nome":getattr(v,"name",None)}
    if e not in erros: erros.append(e)
def fim(cod=0):
    sys.stdout.flush(); sys.__stdout__.write("\n@@RIP@@"+json.dumps({"erros":erros,**info})+"\n"); sys.__stdout__.flush(); os._exit(cod)
def vigia(ev,args):
    if ev in ("socket.connect","socket.bind","subprocess.Popen","os.system","os.startfile","webbrowser.open","os.exec","os.spawn"): raise Bloqueado("RIP bloqueou "+ev+" durante o teste")
    alvo_=None
    if ev=="open" and args and isinstance(args[0],str) and (isinstance(args[1],str) and any(c in args[1] for c in "wax+") or (args[1] is None and isinstance(args[2],int) and args[2]&(os.O_WRONLY|os.O_RDWR))): alvo_=args[0]
    elif ev in ("os.remove","os.rmdir","os.rename","os.mkdir","shutil.rmtree","shutil.move") and args and isinstance(args[0],(str,bytes)): alvo_=os.fsdecode(args[0])
    if alvo_ and alvo_ not in ("nul","NUL","/dev/null"):
        r=os.path.realpath(alvo_)
        if not (r.startswith(raiz) or r.startswith(tmp)): raise Bloqueado("RIP bloqueou gravar em "+alvo_)
import builtins; builtins.input=lambda *a:""
try:
    import tkinter as tk
    from tkinter import messagebox, filedialog, simpledialog
    for m in (messagebox,filedialog,simpledialog):
        for n in dir(m):
            if n.startswith(("show","ask")): setattr(m,n,(lambda *a,**k:"" ) if m is filedialog else (lambda *a,**k:None if m is simpledialog else False))
    tk.Tk.report_callback_exception=lambda self,t,v,tb:registrar(t,v,tb)
    _i=tk.Tk.__init__
    def init(self,*a,**k): _i(self,*a,**k); info["tk"]=True; self.withdraw(); self.deiconify=lambda:None
    tk.Tk.__init__=init
    _tl=tk.Toplevel.__init__
    def tl(self,*a,**k): _tl(self,*a,**k); self.withdraw(); self.deiconify=lambda:None
    tk.Toplevel.__init__=tl; tk.Misc.wait_window=lambda *a,**k:None; tk.Misc.grab_set=lambda *a,**k:None
    def loop(self,n=0):
        t0=time.time(); vistos=set()
        def todos(w):
            yield w
            for c in w.winfo_children(): yield from todos(c)
        while time.time()-t0<max(1.5,limite*.5):
            try:
                self.update()
                b=next((w for w in todos(self) if w.winfo_class() in ("Button","TButton","Checkbutton","TCheckbutton") and str(w) not in vistos),None)
                if b is None:
                    if time.time()-t0>1.2: break
                    time.sleep(.02); continue
                vistos.add(str(b)); info["botoes"]+=1; b.invoke()
            except tk.TclError: break
    tk.Misc.mainloop=loop; tk.mainloop=lambda n=0: loop(tk._default_root) if tk._default_root else None
except Exception: pass
threading.excepthook=lambda a: registrar(a.exc_type,a.exc_value,a.exc_traceback)
threading.Timer(limite,lambda:(info.update(tempo=True),fim())).start()
sys.argv=[alvo]; sys.path.insert(0,os.path.dirname(os.path.abspath(alvo)) or raiz)
sys.addaudithook(vigia)
try: runpy.run_path(alvo,run_name="__main__")
except SystemExit: pass
except BaseException: registrar(*sys.exc_info())
fim()
