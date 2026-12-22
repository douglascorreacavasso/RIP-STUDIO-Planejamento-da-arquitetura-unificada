"""Read-only Python/Tk trail extractor. Targets are parsed, never imported."""
import argparse
import ast
import hashlib
import json
from pathlib import Path
import sys
import tokenize

CAP = 180_000
WIDGETS = {"Button", "Checkbutton", "Radiobutton", "Scale", "Spinbox", "Menubutton"}
FNS = (ast.FunctionDef, ast.AsyncFunctionDef)
SCOPE = (*FNS, ast.ClassDef, ast.Lambda, ast.ListComp, ast.SetComp, ast.DictComp, ast.GeneratorExp)


class Scope:
    def __init__(self, parent=None, cls=None):
        self.parent, self.cls, self.bindings = parent, cls, {}

    def bind(self, name, value):
        self.bindings.setdefault(name, []).append(value)

    def get(self, name):
        if name in self.bindings:
            xs = self.bindings[name]
            return xs[0] if len(xs) == 1 else None
        return self.parent.get(name) if self.parent else None


def analyse(source, filename, selector, scope_hash):
    root = ast.parse(source, filename=filename)
    if sum(1 for _ in ast.walk(root)) > 24_000:
        raise ValueError("AST exceeds analysis budget")
    scopes, parents, widgets, dynamic = {}, {}, [], []
    linked_classes = {}

    def decl(n, s, parent=None):
        scopes[n], parents[n] = s, parent
        if isinstance(n, ast.ClassDef):
            s.bind(n.name, n)
            sub = Scope(s, n)
            linked_classes[n] = sub
            for child in n.body:
                decl(child, sub, n)
            return
        if isinstance(n, (*FNS, ast.Lambda)):
            if not isinstance(n, ast.Lambda):
                s.bind(n.name, n)
            body_parent = s.parent if isinstance(parent, ast.ClassDef) else s
            sub = Scope(body_parent, s.cls)
            args = n.args
            for a in [*args.posonlyargs, *args.args, *args.kwonlyargs, args.vararg, args.kwarg]:
                if a:
                    sub.bind(a.arg, None)
            for child in ([n.body] if isinstance(n, ast.Lambda) else n.body):
                decl(child, sub, n)
            return
        if isinstance(n, (ast.Import, ast.ImportFrom)):
            for a in n.names:
                prefix = n.module if isinstance(n, ast.ImportFrom) and not n.level else None
                value = ".".join([prefix, a.name]) if prefix else a.name
                if not prefix and isinstance(n, ast.ImportFrom):
                    value = None
                binding = a.asname or a.name.split(".")[0]
                if isinstance(n, ast.Import) and not a.asname:
                    value = a.name.split(".")[0]
                s.bind(binding, value)
        if isinstance(n, ast.Name) and isinstance(n.ctx, (ast.Store, ast.Del)):
            s.bind(n.id, None)
        if isinstance(n, ast.Call):
            widgets.append(n)
        if isinstance(n, (ast.Global, ast.Nonlocal)):
            for name in n.names:
                s.bind(name, None)
        if isinstance(n, (ast.ListComp, ast.SetComp, ast.DictComp, ast.GeneratorExp)):
            sub = Scope(s, s.cls)
            for child in ast.iter_child_nodes(n):
                decl(child, sub, n)
            return
        for child in ast.iter_child_nodes(n):
            decl(child, s, n)
    decl(root, Scope())

    def dotted(n, s):
        if isinstance(n, ast.Name):
            v = s.get(n.id)
            return v if isinstance(v, str) else ""
        if isinstance(n, ast.Attribute):
            left = dotted(n.value, s)
            return left + "." + n.attr if left else ""
        return ""

    def find_fn(n, s):
        if isinstance(n, ast.Name):
            target = s.get(n.id)
            return target if isinstance(target, ast.FunctionDef) and not target.decorator_list else None
        if isinstance(n, ast.Attribute) and isinstance(n.value, ast.Name) and n.value.id == "self" and s.cls:
            target = linked_classes[s.cls].bindings.get(n.attr, [])
            if len(target) == 1 and isinstance(target[0], ast.FunctionDef) and not target[0].decorator_list:
                cur = s.cls
                baseline = s.get("self")
                while cur in linked_classes:
                    shadow = [a for a in ast.walk(cur) if isinstance(a, ast.Attribute) and a.attr == n.attr
                              and isinstance(a.ctx, (ast.Store, ast.Del)) and isinstance(a.value, ast.Name)
                              and a.value.id == "self"]
                    if shadow or baseline is not None:
                        return None
                    break
                host = parents.get(n)
                while host is not None and not isinstance(host, FNS):
                    host = parents.get(host)
                if host is None or parents.get(host) is not s.cls:
                    return None
                step = parents.get(n)
                while step is not None and step is not host:
                    if isinstance(step, ast.Lambda) and any(a.arg == "self" for a in [*step.args.args, *step.args.posonlyargs, *step.args.kwonlyargs, step.args.vararg, step.args.kwarg] if a):
                        return None
                    step = parents.get(step)
                if any(isinstance(a, ast.Name) and a.id == "self" and isinstance(a.ctx, (ast.Store, ast.Del)) for a in body_nodes(host)):
                    return None
                args = [*host.args.posonlyargs, *host.args.args]
                if not args or args[0].arg != "self":
                    return None
                return target[0]
        return None

    def inner_direct(n):
        return [x for x in n.body if isinstance(x, FNS)]

    def body_nodes(n):
        def walk(x):
            yield x
            for y in ast.iter_child_nodes(x):
                if not isinstance(y, SCOPE):
                    yield from walk(y)
        for x in n.body:
            if not isinstance(x, SCOPE):
                yield from walk(x)

    def forwarding(n):
        if not isinstance(n, ast.FunctionDef) or n.decorator_list:
            return None
        args = n.args
        if len(args.posonlyargs + args.args) != 1 or args.kwonlyargs or args.vararg or args.kwarg:
            return None
        param = (args.posonlyargs + args.args)[0].arg
        rets = [x for x in body_nodes(n) if isinstance(x, ast.Return)]
        if len(rets) != 1 or not isinstance(rets[0].value, ast.Name):
            return None
        fn = [x for x in inner_direct(n) if x.name == rets[0].value.id]
        if len(fn) != 1 or scopes[rets[0]].get(rets[0].value.id) is not fn[0]:
            return None
        matches = [x for x in body_nodes(fn[0]) if isinstance(x, ast.Call) and isinstance(x.func, ast.Name)
                   and x.func.id == param and not (x.args or x.keywords)]
        shadows = [x for x in body_nodes(fn[0]) if isinstance(x, ast.Name) and x.id == param
                   and isinstance(x.ctx, (ast.Store, ast.Del))]
        if len(matches) != 1 or shadows:
            return None
        nested = fn[0].args
        if nested.posonlyargs or nested.args or nested.kwonlyargs or nested.vararg or nested.kwarg:
            return None
        return fn[0]

    def resolve(n, s, remaining=5):
        if not remaining:
            return None
        if isinstance(n, ast.Lambda):
            if isinstance(n.body, ast.Call):
                inner = find_fn(n.body.func, scopes[n.body])
                if inner:
                    return inner, [("lambda", n)]
                return None
            if any(isinstance(x, ast.Call) for x in ast.walk(n.body)):
                return None
            return n, [("lambda-corpo", n)]
        fn = find_fn(n, s)
        if fn:
            return fn, []
        if not isinstance(n, ast.Call):
            return None
        if dotted(n.func, s) == "functools.partial" and n.args and not any(isinstance(a, ast.Starred) for a in n.args) and all(k.arg for k in n.keywords):
            target = resolve(n.args[0], s, remaining-1)
            return (target[0], [("partial", n), *target[1]]) if target else None
        wrapper = find_fn(n.func, s)
        callback = forwarding(wrapper)
        if callback and len(n.args) == 1 and not n.keywords:
            target = resolve(n.args[0], s, remaining-1)
            return (target[0], [("wrapper", callback), *target[1]]) if target else None
        return None

    def pos(n):
        return {"file": filename, "line": n.lineno, "column": n.col_offset + 1}

    def binding(n):
        n = parents.get(n)
        if isinstance(n, ast.Assign) and len(n.targets) == 1:
            n = n.targets[0]
        elif isinstance(n, ast.AnnAssign):
            n = n.target
        else:
            return ""
        return n.id if isinstance(n, ast.Name) else ("self."+n.attr if isinstance(n, ast.Attribute)
            and isinstance(n.value, ast.Name) and n.value.id == "self" else "")

    matches = []
    for n in widgets:
        d = dotted(n.func, scopes[n])
        parts = d.split(".")
        if not (parts[-1] in WIDGETS and ".".join(parts[:-1]) in {"tkinter", "tkinter.ttk"}):
            continue
        words = {k.arg: k for k in n.keywords}
        for key in ["text", "name"]:
            if key in words and not isinstance(words[key].value, ast.Constant):
                dynamic.append(n)
                break
        else:
            if binding(n) != selector and not any(isinstance(k.value, ast.Constant) and k.value.value == selector
                for k in n.keywords if k.arg in {"text", "name"}):
                continue
            matches.append((n, words.get("command"), any(k.arg is None for k in n.keywords)))
            continue
        if binding(n) == selector:
            matches.append((n, words.get("command"), any(k.arg is None for k in n.keywords)))
    empty = {"schema": "rip-trilha-tk/1", "status": "abster", "semExecucao": True, "candidates": []}
    if len(matches) != 1:
        return {**empty, "reason": "Controle ausente, ambiguo ou definido com texto dinamico."}
    widget, command, dynamic_args = matches[0]
    if not command or dynamic_args:
        return {**empty, "reason": "Declaracao command ausente ou parametros dinamicos."}
    target = resolve(command.value, scopes[widget])
    if not target:
        return {**empty, "reason": "Callback nao resolvido sem importar ou executar o aplicativo."}
    impl, stages = target
    trace = {"event": "command", "control": pos(widget), "handler": pos(command.value),
             "implementation": {**pos(impl), "name": getattr(impl, "name", "<lambda>")},
             "stages": [{"type": k, **pos(n)} for k, n in stages]}
    # A review cannot survive source edits, selector changes or crossing a project boundary.
    material = [scope_hash, selector, trace, hashlib.sha256(source.encode("utf-8")).hexdigest()]
    trace["reviewId"] = hashlib.sha256(json.dumps(material, sort_keys=True, ensure_ascii=True).encode()).hexdigest()[:32]
    trace["limit"] = "Trajeto sintatico; nao comprova execucao, resultado ou chamadas de runtime."
    return {**empty, "status": "candidatos", "candidates": [trace]}


def main():
    cli = argparse.ArgumentParser()
    cli.add_argument("root")
    cli.add_argument("file")
    cli.add_argument("selector")
    a = cli.parse_args()
    try:
        root = Path(a.root).resolve(strict=True)
        rel = Path(a.file)
        if (not a.selector or len(a.selector) > 100 or rel.is_absolute()
            or any(x in {".", "..", ".git"} or x.startswith(".") for x in rel.parts) or rel.suffix.lower() != ".py"):
            raise ValueError("Selecione um arquivo .py relativo e um controle literal.")
        f = (root / rel).resolve(strict=True)
        if not f.is_relative_to(root) or not f.is_file() or f.stat().st_size > CAP:
            raise ValueError("Arquivo fora da raiz ou do limite de analise.")
        with f.open("rb") as reader:
            raw = reader.read(CAP+1)
        if len(raw) > CAP:
            raise ValueError("Fonte acima do limite de leitura.")
        import io
        encoding, _ = tokenize.detect_encoding(io.BytesIO(raw).readline)
        source = raw.decode(encoding)
        digest = hashlib.sha256(str(root).casefold().encode("utf-8")).hexdigest()
        result = analyse(source, rel.as_posix(), a.selector, digest)
    except (OSError, UnicodeError, SyntaxError, ValueError, RecursionError):
        return 2
    print(json.dumps(result, ensure_ascii=True))
    return 0


if __name__ == "__main__":
    sys.exit(main())
