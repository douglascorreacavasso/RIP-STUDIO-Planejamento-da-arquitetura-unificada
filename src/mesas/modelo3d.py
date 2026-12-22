"""RIP · importa um modelo 3D (.blend, .fbx, .gltf, .glb, .obj) para o formato rip-modelo/1.
Uso dentro do Blender:  blender -b --python modelo3d.py -- entrada saida_dir nome [max_triangulos] [lado_textura]
ou com o pacote bpy:    python modelo3d.py entrada saida_dir nome ...
Só geometria, cor e imagem de cor: nenhum script do arquivo é executado."""
import json, os, re, sys
import bpy
import numpy as np

COR = re.compile(r"(diffuse|albedo|basecolor|base_color|_c$|_color|_col$)", re.I)
NAO = re.compile(r"(normal|rough|metal|_ao|occlusion|gloss|spec|emiss|_n$|_r$|_m$|_e$|height|bump)", re.I)
limpo = lambda s: re.sub(r"[^a-z0-9]", "", s.lower())


def abrir(arq):
    ext = os.path.splitext(arq)[1].lower()
    if ext == ".blend":
        bpy.ops.wm.open_mainfile(filepath=arq, load_ui=False, use_scripts=False)
        return
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if ext == ".fbx":
        import addon_utils
        addon_utils.enable("io_scene_fbx")
        from io_scene_fbx import import_fbx
        # as luzes do arquivo não interessam, e o leitor de luz quebra em algumas versões do Blender
        import_fbx.blen_read_light = lambda t, o, s: bpy.data.lights.new("luz", "POINT")
        bpy.ops.import_scene.fbx(filepath=arq)
    elif ext in (".gltf", ".glb"):
        bpy.ops.import_scene.gltf(filepath=arq)
    elif ext == ".obj":
        bpy.ops.wm.obj_import(filepath=arq)
    else:
        raise SystemExit("formato não aceito: " + ext)


def imagens_da_pasta(arq):
    base = os.path.dirname(os.path.abspath(arq))
    achadas = []
    for raiz in {base, os.path.dirname(base)}:
        for d, _, fs in os.walk(raiz):
            achadas += [os.path.join(d, f) for f in fs if re.search(r"\.(png|jpe?g|tga)$", f, re.I)]
    return sorted(set(achadas))


def entrada_cor(mat):
    if not mat or not mat.node_tree:
        return None, (list(mat.diffuse_color) if mat else [0.8, 0.8, 0.8, 1])
    for n in mat.node_tree.nodes:
        for nome in ("Base Color", "Color", "Diffuse"):
            s = n.inputs.get(nome) if n.type.startswith("BSDF") else None
            if not s:
                continue
            cor = list(s.default_value)
            fila, vistos = [l.from_node for l in s.links], set()
            while fila:
                x = fila.pop(0)
                if x in vistos:
                    continue
                vistos.add(x)
                if x.type == "TEX_IMAGE" and x.image:
                    return x.image, [1, 1, 1, 1]
                if x.type == "RGB":
                    cor = list(x.outputs[0].default_value)
                fila += [l.from_node for i in x.inputs for l in i.links]
            return None, cor
    return None, list(mat.diffuse_color)


def emissao(mat):
    if not mat or not mat.node_tree:
        return [0, 0, 0]
    for n in mat.node_tree.nodes:
        if n.type == "EMISSION":
            f = min(1.0, n.inputs["Strength"].default_value)
            return [c * f for c in list(n.inputs["Color"].default_value)[:3]]
        if n.type == "BSDF_PRINCIPLED" and n.inputs.get("Emission Strength"):
            f = min(1.0, n.inputs["Emission Strength"].default_value)
            e = n.inputs["Emission Color"]
            if e.links:
                return [0, 0, 0]
            return [c * f for c in list(e.default_value)[:3]]
    return [0, 0, 0]


def textura(img, pasta, mat, saida, nome, i, lado):
    """Grava a imagem de cor reduzida. Se o arquivo original sumiu, procura na pasta pelo nome."""
    ok = False
    if img:
        try:
            ok = img.size[0] > 0 and len(img.pixels) > 0
        except Exception:
            ok = False
    if not ok:
        alvo = limpo(os.path.splitext(os.path.basename(img.filepath or img.name))[0]) if img else ""
        nm = limpo(re.sub(r"\.\d+$", "", mat.name)) if mat else ""
        def nota(f):
            b = os.path.splitext(os.path.basename(f))[0]
            if NAO.search(b):
                return 0
            k = limpo(b)
            if alvo and k == alvo:
                return 100
            p = limpo(COR.sub("", b))
            if len(p) < 3 or len(nm) < 3:
                return 0
            return 50 + len(p) if (p == nm or p in nm or nm in p) else 0
        cand = sorted(((nota(f), f) for f in pasta), reverse=True)
        if not cand or cand[0][0] == 0:
            return None
        img = bpy.data.images.load(cand[0][1])
    img = img.copy()
    w, h = img.size
    f = min(1.0, lado / max(w, h, 1))
    if f < 1:
        img.scale(max(1, int(w * f)), max(1, int(h * f)))
    arq = "%s_tex%d.png" % (nome, i)
    img.filepath_raw = os.path.join(saida, arq)
    img.file_format = "PNG"
    img.save()
    return arq


def malhas(dg, maximo):
    objs = [o for o in bpy.context.scene.objects if o.type in ("MESH", "CURVE", "FONT", "SURFACE", "META") and o.visible_get()]
    total, lista = 0, []
    for o in objs:
        me = o.evaluated_get(dg).to_mesh()
        me.calc_loop_triangles()
        total += len(me.loop_triangles)
        lista.append(o)
    razao = min(1.0, maximo / max(1, total))
    if razao < 1:
        for o in lista:
            if o.type == "MESH" and len(o.data.polygons) > 60:
                m = o.modifiers.new("RIP", "DECIMATE")
                m.ratio = max(razao, 0.05)
        dg.update()
    return lista, total


def main(arq, saida, nome, maximo=60000, lado=512):
    os.makedirs(saida, exist_ok=True)
    abrir(arq)
    dg = bpy.context.evaluated_depsgraph_get()
    pasta = imagens_da_pasta(arq)
    objs, antes = malhas(dg, maximo)
    dg = bpy.context.evaluated_depsgraph_get()
    mats, idx, nos, ms = [], {}, [], []

    def material(m):
        k = m.name if m else ""
        if k not in idx:
            img, cor = entrada_cor(m)
            t = textura(img, pasta, m, saida, nome, len(mats), lado)
            blend = bool(m and getattr(m, "surface_render_method", "") == "BLENDED")
            idx[k] = len(mats)
            mats.append({"nome": k or "sem material", "cor": [1, 1, 1, 1] if t else [round(float(c), 4) for c in cor[:3]] + [1],
                         "tex": t, "emissao": emissao(m), "corte": 0.5 if blend and t else None, "duplo": True})
        return idx[k]

    for o in objs:
        oe = o.evaluated_get(dg)
        me = oe.to_mesh()
        me.calc_loop_triangles()
        n = len(me.loop_triangles)
        if not n:
            continue
        mw = np.array(o.matrix_world)
        co = np.empty(len(me.vertices) * 3); me.vertices.foreach_get("co", co); co = co.reshape(-1, 3)
        co = co @ mw[:3, :3].T + mw[:3, 3]
        lv = np.empty(len(me.loops), int); me.loops.foreach_get("vertex_index", lv)
        no = np.empty(len(me.loops) * 3); me.corner_normals.foreach_get("vector", no); no = no.reshape(-1, 3)
        no = no @ np.linalg.pinv(mw[:3, :3])
        no /= np.maximum(np.linalg.norm(no, axis=1, keepdims=True), 1e-9)
        uv = np.zeros((len(me.loops), 2))
        if me.uv_layers.active:
            u = np.empty(len(me.loops) * 2); me.uv_layers.active.uv.foreach_get("vector", u); uv = u.reshape(-1, 2)
        tl = np.empty(n * 3, int); me.loop_triangles.foreach_get("loops", tl); tl = tl.reshape(-1, 3)
        tm = np.empty(n, int); me.loop_triangles.foreach_get("material_index", tm)
        slots = [s.material for s in oe.material_slots] or [None]
        prims = []
        for s in sorted(set(tm.tolist())):
            loops = tl[tm == s]
            # cada vértice único = posição + normal + uv; Blender (z para cima) vira Unity (y para cima)
            ch = np.hstack([co[lv[loops.ravel()]], no[loops.ravel()], uv[loops.ravel()]]).round(4)
            un, inv = np.unique(ch, axis=0, return_inverse=True)
            tri = inv.reshape(-1, 3)
            if np.linalg.det(mw[:3, :3]) > 0:
                tri = tri[:, [0, 2, 1]]
            prims.append({"mat": material(slots[min(s, len(slots) - 1)]), "v": un[:, [0, 2, 1]].ravel().round(4).tolist(),
                          "n": un[:, [3, 5, 4]].ravel().round(3).tolist(), "uv": un[:, 6:8].ravel().round(4).tolist(), "i": tri.ravel().tolist()})
        nos.append({"nome": o.name, "pai": -1, "t": [0, 0, 0], "r": [0, 0, 0, 1], "s": [1, 1, 1], "malha": len(ms)})
        ms.append(prims)
    tris = sum(len(p["i"]) // 3 for m in ms for p in m)
    j = {"formato": "rip-modelo/1", "nome": nome, "pixel": False, "origem": os.path.basename(arq), "raizes": list(range(len(nos))),
         "nos": nos, "malhas": ms, "mats": mats, "anims": []}
    with open(os.path.join(saida, nome + ".rmodelo.json"), "w", encoding="utf-8") as f:
        json.dump(j, f, separators=(",", ":"))
    print("RIP-MODELO " + json.dumps({"nome": nome, "pecas": len(nos), "triangulos": tris, "antes": antes, "materiais": len(mats), "texturas": sum(1 for m in mats if m["tex"])}))


if __name__ == "__main__":
    a = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
    main(a[0], a[1], a[2], *[int(x) for x in a[3:5]])
