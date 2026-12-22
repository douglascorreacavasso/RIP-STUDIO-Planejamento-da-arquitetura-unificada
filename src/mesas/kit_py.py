"""Peças acrescentadas pelo RIP Studio (mesa Melhorias). Pode editar à vontade.
As novidades ficam em novidades.json; as contas têm prova em provar()."""
import json, os, random, time, math, datetime, tkinter as tk
from tkinter import ttk

AQUI = os.path.dirname(os.path.abspath(__file__))
def _novidades():
    with open(os.path.join(AQUI, "novidades.json"), encoding="utf-8") as f: return json.load(f)

class Guarda:
    """Guarda os dados da pessoa fora do programa; se não der, vale só enquanto a janela está aberta."""
    def __init__(self, slug):
        self.arq = os.path.join(os.path.expanduser("~"), ".rip-melhorias", slug + ".json"); self.d = {}
        try:
            with open(self.arq, encoding="utf-8") as f: self.d = json.load(f)
        except (OSError, ValueError): pass
    def ler(self, k, padrao): return self.d.get(k, padrao)
    def gravar(self, k, v):
        self.d[k] = v
        try:
            os.makedirs(os.path.dirname(self.arq), exist_ok=True)
            with open(self.arq, "w", encoding="utf-8") as f: json.dump(self.d, f, ensure_ascii=False)
        except OSError: pass

# ---------- contas (sem tela, para dar para testar) ----------
def palavras(t): return len(t.split())
def restam(l): return sum(1 for x in l if not x["feita"])
def tempo(s): return "%02d:%04.1f" % (int(s) // 60, math.floor(s * 10) / 10 % 60)
def conta(txt):
    """Faz a conta sem usar eval: soma, subtração, multiplicação, divisão, parênteses e porcentagem."""
    import re
    s = re.sub(r"%\s*de\s*", "%*", txt.replace(",", ".").replace("×", "*").replace("÷", "/").replace("−", "-"), flags=re.I).replace(" ", ""); i = 0
    def num():
        nonlocal i
        if s[i:i+1] == "-": i += 1; return -num()
        if s[i:i+1] == "(":
            i += 1; r = soma()
            if s[i:i+1] != ")": raise ValueError("falta fechar )")
            i += 1
        else:
            m = re.match(r"\d+(\.\d+)?|\.\d+", s[i:])
            if not m: raise ValueError("conta incompleta")
            i += m.end(); r = float(m.group())
        while s[i:i+1] == "%": i += 1; r /= 100
        return r
    def vezes():
        nonlocal i
        r = num()
        while s[i:i+1] in ("*", "/") and i < len(s):
            o = s[i]; i += 1; n = num()
            if o == "/" and n == 0: raise ValueError("divisão por zero")
            r = r * n if o == "*" else r / n
        return r
    def soma():
        nonlocal i
        r = vezes()
        while s[i:i+1] in ("+", "-") and i < len(s):
            o = s[i]; i += 1; n = vezes(); r = r + n if o == "+" else r - n
        return r
    r = soma()
    if i < len(s): raise ValueError("conta incompleta")
    return round(r, 10)
MEDIDAS = {"mm": ("m", .001), "cm": ("m", .01), "m": ("m", 1), "km": ("m", 1000), "pol": ("m", .0254), "g": ("g", 1), "kg": ("g", 1000), "lb": ("g", 453.59237), "ml": ("l", .001), "l": ("l", 1), "°C": ("t", 0), "°F": ("t", 0)}
def converte(v, a, b):
    x, y = MEDIDAS[a], MEDIDAS[b]
    if x[0] != y[0]: return None
    if x[0] == "t": return v if a == b else v * 9 / 5 + 32 if a == "°C" else (v - 32) * 5 / 9
    return v * x[1] / y[1]
def simples(t):
    import unicodedata
    return "".join(c for c in unicodedata.normalize("NFD", str(t)) if not unicodedata.combining(c)).lower()
def filtra(l, q): return [r for r in l if any(simples(q) in simples(c) for c in r)]
def ordem(v):
    try: return (0, float(str(v).replace(",", ".")), "")
    except ValueError: return (1, 0, simples(v))
def pares(t):
    o = []
    for l in t.splitlines():
        for s in ":=;":
            if s in l:
                n, v = l.split(s, 1)
                try: o.append((n.strip(), float(v.strip().replace(",", "."))))
                except ValueError: pass
                break
    return o
def sorteia(l, n): return random.SystemRandom().sample(l, min(n, len(l)))
def csv_texto(l): return "\r\n".join(";".join('"' + str(c).replace('"', '""') + '"' for c in r) for r in l)

# ---------- peças de tela ----------
class Tela:
    def __init__(self, pai, c, guarda, info): self.f, self.c, self.g, self.i = pai, c, guarda, info
    def texto(self, t="", grande=False, pai=None):
        w = tk.Label(pai or self.f, text=t, bg=self.c["painel"], fg=self.c["texto"], font=("Segoe UI", 22 if grande else 10), anchor="w", justify="left"); w.pack(anchor="w", pady=4, **({"side": "left", "padx": 4} if pai else {})); return w
    def linha(self): w = tk.Frame(self.f, bg=self.c["painel"]); w.pack(fill="x", pady=4); return w
    def campo(self, pai=None, largura=18):
        w = tk.Entry(pai or self.f, bg=self.c["fundo"], fg=self.c["texto"], insertbackground=self.c["texto"], relief="flat", highlightthickness=1, highlightbackground=self.c["borda"], highlightcolor=self.c["destaque"], font=("Segoe UI", 11), width=largura)
        w.pack(**({"side": "left", "padx": 3, "expand": True, "fill": "x"} if pai else {"fill": "x", "pady": 4}), ipady=5); return w
    def area(self, alto=6):
        w = tk.Text(self.f, height=alto, width=40, wrap="word", bg=self.c["fundo"], fg=self.c["texto"], insertbackground=self.c["texto"], relief="flat", highlightthickness=1, highlightbackground=self.c["borda"], font=("Segoe UI", 11), padx=8, pady=6); w.pack(fill="both", expand=True, pady=4); return w
    def botao(self, t, fn, pai=None, forte=False):
        w = tk.Button(pai or self.f, text=t, command=fn, bg=self.c["destaque"] if forte else self.c["fundo"], fg=self.c["sobre"] if forte else self.c["texto"], activebackground=self.c["borda"], activeforeground=self.c["texto"], relief="flat", padx=12, pady=5, cursor="hand2", font=("Segoe UI", 10)); w.pack(**({"side": "left", "padx": 3} if pai else {"anchor": "w", "pady": 4})); return w
    def lista(self, alto=8):
        w = tk.Listbox(self.f, height=alto, bg=self.c["fundo"], fg=self.c["texto"], selectbackground=self.c["destaque"], selectforeground=self.c["sobre"], relief="flat", highlightthickness=1, highlightbackground=self.c["borda"], font=("Segoe UI", 11), activestyle="none"); w.pack(fill="both", expand=True, pady=4); return w

def notas(t):
    a = t.area(10); n = t.texto(); a.insert("1.0", t.g.ler("notas", ""))
    def muda(e=None): x = a.get("1.0", "end-1c"); n.config(text="%d palavras" % palavras(x)); t.g.gravar("notas", x)
    a.bind("<KeyRelease>", muda); n.config(text="%d palavras" % palavras(a.get("1.0", "end-1c")))
def tarefas(t):
    l = t.g.ler("tarefas", []); ln = t.linha(); c = t.campo(ln); lb = t.lista(); info = t.texto()
    def mostra():
        lb.delete(0, "end")
        for x in l: lb.insert("end", ("✔ " if x["feita"] else "○ ") + x["texto"])
        info.config(text="%d por fazer de %d" % (restam(l), len(l)))
    def salva(): t.g.gravar("tarefas", l); mostra()
    def por(e=None):
        if c.get().strip(): l.append({"texto": c.get().strip(), "feita": False}); c.delete(0, "end"); salva()
    def marca(e=None):
        for i in lb.curselection(): l[i]["feita"] = not l[i]["feita"]; salva(); break
    def tira():
        for i in lb.curselection(): l.pop(i); salva(); break
    c.bind("<Return>", por); lb.bind("<Double-1>", marca); t.botao("Adicionar", por, ln, True); q = t.linha(); t.botao("Marcar como feita", marca, q); t.botao("Tirar", tira, q); mostra()
def contador(t):
    n = [t.g.ler("contador", 0)]; v = t.texto(str(n[0]), True); q = t.linha()
    def muda(k): n[0] = 0 if k is None else n[0] + k; v.config(text=str(n[0])); t.g.gravar("contador", n[0])
    t.botao("− 1", lambda: muda(-1), q); t.botao("+ 1", lambda: muda(1), q, True); t.botao("Zerar", lambda: muda(None), q)
def cronometro(t):
    e = {"ini": None, "soma": 0.0}; v = t.texto("00:00.0", True); q = t.linha(); agora = lambda: e["soma"] + (time.time() - e["ini"] if e["ini"] else 0)
    def passo():
        if not v.winfo_exists(): return
        v.config(text=tempo(agora()))
        if e["ini"]: v.after(100, passo)
    def troca():
        if e["ini"]: e["soma"] = agora(); e["ini"] = None
        else: e["ini"] = time.time()
        b.config(text="Pausar" if e["ini"] else "Continuar"); passo()
    def zera(): e.update(ini=None, soma=0.0); b.config(text="Iniciar"); passo()
    b = t.botao("Iniciar", troca, q, True); t.botao("Zerar", zera, q)
def calculadora(t):
    c = t.campo(); r = t.texto("0", True)
    def faz(e=None):
        try: r.config(text=("%g" % conta(c.get())).replace(".", ",") if c.get().strip() else "0")
        except ValueError as x: r.config(text=str(x))
    c.bind("<KeyRelease>", faz); g = tk.Frame(t.f, bg=t.c["painel"]); g.pack(fill="x")
    def tecla(k):
        if k == "C": c.delete(0, "end")
        elif k != "=": c.insert("end", k)
        faz()
    for i, k in enumerate(["7", "8", "9", "÷", "4", "5", "6", "×", "1", "2", "3", "−", "0", ",", "(", ")", "C", "%", "=", "+"]):
        tk.Button(g, text=k, command=lambda k=k: tecla(k), bg=t.c["destaque"] if k == "=" else t.c["fundo"], fg=t.c["sobre"] if k == "=" else t.c["texto"], relief="flat", font=("Segoe UI", 12), width=4).grid(row=i // 4, column=i % 4, sticky="nsew", padx=2, pady=2)
    for i in range(4): g.columnconfigure(i, weight=1)
def conversor(t):
    q = t.linha(); v = t.campo(q, 10); v.insert(0, "1"); a = ttk.Combobox(q, values=list(MEDIDAS), width=6, state="readonly"); a.set("m"); a.pack(side="left"); t.texto("para", pai=q); b = ttk.Combobox(q, values=list(MEDIDAS), width=6, state="readonly"); b.set("cm"); b.pack(side="left"); r = t.texto("", True)
    def faz(e=None):
        try: x = converte(float(v.get().replace(",", ".")), a.get(), b.get()); r.config(text="Não combinam" if x is None else ("%g %s" % (round(x, 6), b.get())).replace(".", ","))
        except ValueError: r.config(text="Digite um número")
    v.bind("<KeyRelease>", faz); a.bind("<<ComboboxSelected>>", faz); b.bind("<<ComboboxSelected>>", faz); faz()
def cadastro(t):
    campos = t.i.get("campos") or ["Nome", "Detalhe"]; l = t.g.ler("cadastro", []); fs = []; edita = [None]
    for i, n in enumerate(campos):
        if i % 3 == 0: q = t.linha()
        t.texto(n, pai=q); fs.append(t.campo(q, 12))
    q = t.linha(); t.texto("Buscar", pai=q); busca = t.campo(q); tv = ttk.Treeview(t.f, columns=campos, show="headings", height=8); info = t.texto()
    def mostra(e=None):
        tv.delete(*tv.get_children())
        for r in filtra(l, busca.get()): tv.insert("", "end", iid=str(l.index(r)) if l.count(r) == 1 else None, values=r)
        info.config(text="%d de %d registros" % (len(tv.get_children()), len(l)))
    def salva(): t.g.gravar("cadastro", l); mostra()
    def ord_(k): l.sort(key=lambda r: ordem(r[k])); salva()
    for k, n in enumerate(campos): tv.heading(n, text=n, command=lambda k=k: ord_(k)); tv.column(n, width=110)
    tv.pack(fill="both", expand=True, before=info)
    def por(e=None):
        r = [f.get().strip() for f in fs]
        if not r[0]: fs[0].focus_set(); return
        if edita[0] is None: l.append(r)
        else: l[edita[0]] = r; edita[0] = None
        for f in fs: f.delete(0, "end")
        fs[0].focus_set(); salva()
    def escolhido(): s = tv.selection(); return next((i for i, r in enumerate(l) if [str(x) for x in tv.item(s[0], "values")] == r), None) if s else None
    def tira():
        i = escolhido()
        if i is not None: l.pop(i); salva()
    def ed():
        i = escolhido()
        if i is None: return
        edita[0] = i
        for f, v in zip(fs, l[i]): f.delete(0, "end"); f.insert(0, v)
    for f in fs: f.bind("<Return>", por)
    busca.bind("<KeyRelease>", mostra); q = t.linha(); t.botao("Salvar", por, q, True); t.botao("Editar", ed, q); t.botao("Tirar", tira, q); t.botao("Salvar planilha", lambda: _csv(t, [campos] + l), q); mostra()
def _csv(t, l):
    from tkinter import filedialog
    f = filedialog.asksaveasfilename(defaultextension=".csv", initialfile=t.i["nome"] + ".csv", filetypes=[("Planilha CSV", "*.csv")])
    if f:
        with open(f, "w", encoding="utf-8-sig", newline="") as a: a.write(csv_texto(l))
def _todos(w):
    yield w
    for c in w.winfo_children(): yield from _todos(c)
def exportar(t):
    def acha(): return [w for w in _todos(t.i["_janela"]) if isinstance(w, ttk.Treeview) and w.winfo_exists()]
    r = t.texto("Salva a primeira tabela aberta no programa em uma planilha CSV.")
    def faz():
        l = acha()
        if not l: r.config(text="Nenhuma tabela aberta agora."); return
        tv = l[0]; _csv(t, [[tv.heading(c)["text"] for c in tv["columns"]]] + [list(tv.item(i, "values")) for i in tv.get_children()])
    t.botao("Salvar tabela em planilha", faz, forte=True)
def busca(t):
    c = t.campo(); lb = t.lista(); ws = []
    def faz(e=None):
        lb.delete(0, "end"); ws.clear(); q = simples(c.get().strip())
        if len(q) < 2: return
        for w in _todos(t.i["_janela"]):
            try: x = str(w.cget("text"))
            except tk.TclError: continue
            if x and q in simples(x) and not str(w).startswith(str(t.f.winfo_toplevel())): ws.append(w); lb.insert("end", x[:80])
    def vai(e=None):
        for i in lb.curselection():
            try: ws[i].winfo_toplevel().lift(); ws[i].focus_set()
            except tk.TclError: pass
    c.bind("<KeyRelease>", faz); lb.bind("<<ListboxSelect>>", vai)
def sorteio(t):
    t.texto("Um nome por linha:"); a = t.area(6); a.insert("1.0", t.g.ler("sorteio", "")); q = t.linha(); t.texto("Quantos?", pai=q); n = t.campo(q, 4); n.insert(0, "1"); r = t.texto("", True)
    def faz():
        x = a.get("1.0", "end-1c"); t.g.gravar("sorteio", x); l = [y.strip() for y in x.splitlines() if y.strip()]
        r.config(text=", ".join(sorteia(l, int(n.get()) if n.get().isdigit() and int(n.get()) else 1)) if l else "Escreva os nomes primeiro.")
    t.botao("Sortear", faz, q, True)
def relogio(t):
    h = t.texto("", True); d = t.texto()
    def m():
        if h.winfo_exists(): a = datetime.datetime.now(); h.config(text=a.strftime("%H:%M:%S")); d.config(text=a.strftime("%d/%m/%Y")); h.after(500, m)
    m()
def desenho(t):
    from tkinter import colorchooser
    cor = [t.c["destaque"]]; q = t.linha(); esp = tk.Scale(q, from_=1, to=30, orient="horizontal", bg=t.c["painel"], fg=t.c["texto"], highlightthickness=0); esp.set(4); esp.pack(side="left"); cv = tk.Canvas(t.f, width=480, height=280, bg="white", highlightthickness=0, cursor="crosshair"); cv.pack(fill="both", expand=True); p = [None]
    def ini(e): p[0] = (e.x, e.y)
    def mov(e):
        if p[0]: cv.create_line(*p[0], e.x, e.y, fill=cor[0], width=esp.get(), capstyle="round"); p[0] = (e.x, e.y)
    def muda(): c = colorchooser.askcolor(cor[0]); cor[0] = c[1] if c and c[1] else cor[0]
    cv.bind("<Button-1>", ini); cv.bind("<B1-Motion>", mov); t.botao("Cor", muda, q); t.botao("Limpar", lambda: cv.delete("all"), q)
def grafico(t):
    a = t.area(5); a.insert("1.0", t.g.ler("grafico", "Janeiro: 12\nFevereiro: 19\nMarço: 8")); cv = tk.Canvas(t.f, width=460, height=220, bg=t.c["painel"], highlightthickness=0); cv.pack(fill="both", expand=True)
    def faz(e=None):
        x = a.get("1.0", "end-1c"); t.g.gravar("grafico", x); cv.delete("all"); l = pares(x)[:12]; m = max([v for _, v in l] + [1])
        for i, (n, v) in enumerate(l): y = 8 + i * 26; cv.create_text(4, y + 9, text=n[:14], anchor="w", fill=t.c["texto"]); cv.create_rectangle(110, y, 110 + max(0, v / m * 270), y + 18, fill=t.c["destaque"], width=0); cv.create_text(118 + max(0, v / m * 270), y + 9, text="%g" % v, anchor="w", fill=t.c["texto"])
    a.bind("<KeyRelease>", faz); faz()
def tema(t):
    claro = {"fundo": "#f6f8fa", "texto": "#18202a"}; escuro = {"fundo": "#18202a", "texto": "#e8eef4"}
    def poe(p, nome):
        t.g.gravar("tema", nome)
        for w in _todos(t.i["_janela"]):
            for k, v in (("bg", p["fundo"]), ("fg", p["texto"]), ("insertbackground", p["texto"])):
                try: w.configure(**{k: v})
                except tk.TclError: pass
    q = t.linha(); t.botao("Tema claro", lambda: poe(claro, "claro"), q); t.botao("Tema escuro", lambda: poe(escuro, "escuro"), q, True)
PECAS = {"notas": ("Bloco de notas", notas), "tarefas": ("Lista de tarefas", tarefas), "contador": ("Contador", contador), "cronometro": ("Cronômetro", cronometro), "calculadora": ("Calculadora", calculadora), "conversor": ("Conversor de medidas", conversor), "cadastro": ("Cadastro", cadastro), "busca": ("Busca na janela", busca), "sorteio": ("Sorteio", sorteio), "relogio": ("Relógio", relogio), "desenho": ("Área de desenho", desenho), "tema": ("Tema claro e escuro", tema), "exportar": ("Exportar planilha", exportar), "grafico": ("Gráfico de barras", grafico)}

def abrir(janela, n):
    j = tk.Toplevel(janela); j.title(n["nome"]); c = n["cores"]; j.configure(bg=c["fundo"]); tk.Label(j, text=n["nome"], bg=c["fundo"], fg=c["texto"], font=("Segoe UI", 16, "bold")).grid(row=0, column=0, columnspan=2, sticky="w", padx=16, pady=(14, 4)); g = Guarda(n["slug"]); ps = n["pecas"]
    for i, k in enumerate(ps):
        cx = tk.LabelFrame(j, text=PECAS[k][0], bg=c["painel"], fg=c["fraco"], relief="flat", highlightthickness=1, highlightbackground=c["borda"], padx=14, pady=10, font=("Segoe UI", 10)); largo = len(ps) == 1 or k == "cadastro"
        cx.grid(row=1 + i, column=0, columnspan=2, sticky="nsew", padx=14, pady=8) if largo else cx.grid(row=1 + i // 2, column=i % 2, sticky="nsew", padx=14, pady=8)
        PECAS[k][1](Tela(cx, c, g, {**n, "_janela": janela})); j.rowconfigure(1 + (i if largo else i // 2), weight=1)
    if not ps: tk.Label(j, text="Área pronta para receber conteúdo.", bg=c["fundo"], fg=c["texto"]).grid(row=1, column=0, padx=16, pady=20)
    j.columnconfigure(0, weight=1); j.columnconfigure(1, weight=1 if len(ps) > 1 else 0); j.minsize(420, 260); j.bind("<Escape>", lambda e: j.destroy()); return j

def personagem(janela, n):
    """O desenho passeia na parte de baixo da janela; um clique faz pular."""
    img = tk.PhotoImage(master=janela, file=os.path.join(AQUI, n["imagem"]))
    try: bg = janela.cget("bg")
    except tk.TclError: bg = n["cores"]["fundo"]
    w = tk.Label(janela, image=img, bd=0, bg=bg, cursor="hand2"); w.imagem = img; e = {"x": 10.0, "d": 1, "p": 0.0}
    def passo():
        if not w.winfo_exists(): return
        m = max(20, janela.winfo_width() - img.width() - 6)
        if not n.get("parado"): e["x"] += e["d"] * 2.2; e["d"] = -1 if e["x"] > m else 1 if e["x"] < 4 else e["d"]
        e["p"] = max(0, e["p"] - .06); w.place(x=e["x"] if not n.get("parado") else m, rely=1.0, y=-4 - math.sin(e["p"] * math.pi) * 60, anchor="sw"); w.after(40, passo)
    w.bind("<Button-1>", lambda ev: e.update(p=1.0)); passo(); return w

def ligar(janela):
    """Chamado logo antes do mainloop: põe as novidades no menu da janela."""
    ns = _novidades(); m = None; feitos = []
    for n in ns:
        if n["tipo"] == "personagem": feitos.append(personagem(janela, n)); continue
        if m is None:
            try: m = janela.nametowidget(janela.cget("menu")) if janela.cget("menu") else None
            except (tk.TclError, KeyError): m = None
            if m is None: m = tk.Menu(janela); janela.configure(menu=m)
        m.add_command(label=n["nome"], command=lambda n=n: abrir(janela, n)); feitos.append(n["nome"])
    return feitos

def provar():
    """Provas que o RIP roda antes de entregar: contas certas e cada tela abrindo de verdade."""
    r = []; ok = lambda nome, c: r.append({"nome": nome, "ok": bool(c)})
    def erra(t):
        try: conta(t); return False
        except ValueError: return True
    ok("calculadora", conta("2+3*4") == 14 and conta("(2+3)×4") == 20 and conta("15% de 80") == 12 and conta("-3+5") == 2 and erra("2+") and erra("1/0"))
    ok("conversor", converte(2, "m", "cm") == 200 and converte(100, "°C", "°F") == 212 and converte(1, "kg", "cm") is None)
    ok("contas de lista", restam([{"feita": True}, {"feita": False}]) == 1 and palavras(" um dois ") == 2 and tempo(65.3) == "01:05.3" and filtra([["Ana"], ["Beto"]], "bé") == [["Beto"]] and ordem("2") < ordem("10") < ordem("a") and csv_texto([['a"b', 1]]) == '"a""b";"1"' and pares("a: 2\nlixo") == [("a", 2.0)] and len(set(sorteia(["a", "b", "c"], 2))) == 2)
    jan = tk.Tk(); jan.withdraw(); falhas = []; jan.report_callback_exception = lambda *a: falhas.append(str(a[1]))
    nomes = ligar(jan); ns = _novidades(); ok("entradas criadas", len(nomes) == len(ns)); m = [n for n in ns if n["tipo"] != "personagem"]
    if m: menu = jan.nametowidget(jan.cget("menu")); fim = menu.index("end"); rot = [menu.entrycget(i, "label") for i in range(fim + 1) if menu.type(i) == "command"]; ok("menu mostra as novidades", all(n["nome"] in rot for n in m))
    for n in m:
        j = abrir(jan, n); j.withdraw(); jan.update(); ok("tela abre: " + n["nome"], sum(isinstance(w, tk.LabelFrame) for w in j.winfo_children()) == len(n["pecas"])); j.destroy(); jan.update()
    for n in ns:
        if n["tipo"] == "personagem": ok("desenho carrega: " + n["nome"], any(isinstance(w, tk.Label) and getattr(w, "imagem", None) and w.imagem.width() > 20 for w in jan.winfo_children()))
    jan.update(); jan.destroy(); ok("nenhum erro nas telas" + (": " + falhas[0] if falhas else ""), not falhas); return r
