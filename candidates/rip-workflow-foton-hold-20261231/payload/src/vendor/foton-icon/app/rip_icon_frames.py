"""FOTON nativo: prévia de recoloração da seleção cromática, PNG/ICO multiframe."""
import base64,hashlib,io,json,re,struct,sys
from PIL import Image
from . import fotografia,effects
def sha(b):return hashlib.sha256(b).hexdigest()
def parse_ico(raw):
    if len(raw)<22 or raw[:4]!=b"\x00\x00\x01\x00":raise ValueError("ICO inválido")
    n=struct.unpack_from("<H",raw,4)[0]
    if not 1<=n<=32 or len(raw)<6+16*n:raise ValueError("diretório ICO inválido")
    entries=[];spans=[]
    for i in range(n):
        off=6+16*i
        w,h,colors,res,planes,bpp,size,start=struct.unpack_from("<BBBBHHII",raw,off)
        if res or not size or start<6+16*n or start+size>len(raw):raise ValueError("entrada ICO inválida")
        entries.append((w or 256,h or 256,colors,planes,bpp,raw[start:start+size]));spans.append((start,start+size))
    spans.sort()
    if any(a[1]>b[0] for a,b in zip(spans,spans[1:])):raise ValueError("entradas ICO sobrepostas")
    return entries
def decode_png(raw,dims=None):
    if raw[:8]!=b"\x89PNG\r\n\x1a\n":raise ValueError("PNG inválido")
    with Image.open(io.BytesIO(raw)) as im:
        if im.format!="PNG" or not all(1<=x<=256 for x in im.size) or dims is not None and im.size!=dims or getattr(im,"n_frames",1)!=1:raise ValueError("PNG estático <=256px e dimensões declaradas")
        im.verify()
    with Image.open(io.BytesIO(raw)) as im:im.load();return im.convert("RGBA")
def decode_entry(entry):
    w,h,colors,planes,bpp,data=entry
    if data[:8]==b"\x89PNG\r\n\x1a\n":return decode_png(data,(w,h))
    # Encapsular uma única entrada para conservar a identidade/ordem inclusive tamanhos repetidos.
    mini=b"\x00\x00\x01\x00\x01\x00"+struct.pack("<BBBBHHII",w%256,h%256,colors,0,planes,bpp,len(data),22)+data
    with Image.open(io.BytesIO(mini)) as im:
        im.load()
        if im.size!=(w,h):raise ValueError("DIB ICO diverge do diretório")
        return im.convert("RGBA")
def png(im):
    b=io.BytesIO();im.save(b,"PNG");return b.getvalue()
def build_ico(frames):
    n=len(frames);offset=6+16*n;directory=[];payload=[]
    for w,h,b in frames:
        directory.append(struct.pack("<BBBBHHII",w%256,h%256,0,0,1,32,len(b),offset));payload.append(b);offset+=len(b)
    return struct.pack("<HHH",0,1,n)+b"".join(directory+payload)
def recolor(im,source,tolerance):
    # Seleção explícita: distância máxima RGB da cor selecionada, somente pixels visíveis.
    raw=im.tobytes();pixels=[tuple(raw[i:i+4]) for i in range(0,len(raw),4)]
    mask=Image.new("L",im.size)
    selected=bytes(255 if a and max(abs(r-source[0]),abs(g-source[1]),abs(b-source[2]))<=tolerance else 0 for r,g,b,a in pixels)
    mask.frombytes(selected)
    grey=effects.aplicar(im,[{"op":"saturacao","valor":0}])
    lut=[[round(i*v/255) for i in range(256)] for v in (185,255,37)]
    tint=fotografia.aplicar_lut(grey,fotografia.receita(lut,100))
    out=Image.composite(tint,im,mask);dest=out.tobytes()
    if out.size!=im.size or dest[3::4]!=raw[3::4] or im.tobytes()!=raw:raise ValueError("geometria/alpha/origem divergentes")
    changed=0
    for k,s in enumerate(selected):
        i=k*4
        if raw[i:i+4]!=dest[i:i+4]:
            if not s:raise ValueError("mudança fora da seleção")
            changed+=1
    return out,changed,selected.count(255),sha(raw[3::4])
def avaliar(d):
    fields={"authorized","source_asset","source_sha256","source_color","tolerance","verde_limao"}
    if not isinstance(d,dict) or set(d)!=fields or d["authorized"] is not True or d["verde_limao"]!="#B9FF25":raise ValueError("escopo/autorização/cor")
    if not isinstance(d["source_color"],str) or not re.fullmatch("#[0-9A-Fa-f]{6}",d["source_color"]) or type(d["tolerance"]) is not int or not 0<=d["tolerance"]<=80:raise ValueError("seleção cromática inválida")
    if not isinstance(d["source_asset"],str) or len(d["source_asset"])>2800000 or not isinstance(d["source_sha256"],str) or re.fullmatch("[0-9a-f]{64}",d["source_sha256"]) is None:raise ValueError("fonte inválida")
    src=base64.b64decode(d["source_asset"],validate=True)
    if len(src)>2_000_000 or sha(src)!=d["source_sha256"]:raise ValueError("SHA da fonte divergente")
    if src[:4]==b"\x00\x00\x01\x00":
        kind="ICO";entries=parse_ico(src);ims=[decode_entry(x) for x in entries]
    else:kind="PNG";ims=[decode_png(src)]
    color=tuple(bytes.fromhex(d["source_color"][1:]));frames=[];source_frames=[];receipt=[]
    for i,im in enumerate(ims):
        out,changed,selected,alpha=recolor(im,color,d["tolerance"]);raw=png(out);original=png(im);source_frames.append(original)
        # Reler PNG interno antes de montar; verifica que a serialização preservou pixels/alpha.
        if decode_png(raw,im.size).tobytes()!=out.tobytes():raise ValueError("PNG serializado diverge")
        frames.append((im.width,im.height,raw));receipt.append({"indice":i,"dimensoes":[im.width,im.height],"pixels_alterados":changed,"pixels_selecionados":selected,"alpha_sha256":alpha,"png_sha256":sha(raw),"original_png_sha256":sha(original)})
    if not any(x["pixels_alterados"] for x in receipt):raise ValueError("sem alteração cromática; revise a seleção")
    ico=build_ico(frames);decoded=parse_ico(ico)
    if len(decoded)!=len(frames) or any((a[0],a[1],a[5])!=b for a,b in zip(decoded,frames)):raise ValueError("releitura ICO diverge")
    if len(ico)>4_000_000 or sum(map(len,source_frames))>4_000_000:raise ValueError("ICO/quadros candidatos acima do limite")
    return {"origem_formato":kind,"source_sha256":sha(src),"frames":receipt,"source_frames":[base64.b64encode(x).decode() for x in source_frames],"preview_frames":[base64.b64encode(x[2]).decode() for x in frames],"ico_preview":base64.b64encode(ico).decode(),"ico_sha256":sha(ico),"requer_confirmacao":True,"autoriza_aplicar":False,"geometria_preservada":True,"alpha_preservado":True,"fora_selecao_preservado":True,"engine":"FOTON: effects.aplicar + fotografia.aplicar_lut"}
if __name__=="__main__":
    try:
        raw=sys.stdin.buffer.read(2_850_001)
        if len(raw)>2_850_000:raise ValueError("entrada acima do limite")
        print(json.dumps(avaliar(json.loads(raw)),separators=(",",":")))
    except (ValueError,TypeError,KeyError,OverflowError,OSError,struct.error) as e:
        print(json.dumps({"erro":str(e)[:250]},ensure_ascii=False))
