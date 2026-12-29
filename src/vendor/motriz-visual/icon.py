"""Opt-in 256px logo palette audit. No dispatch, edits, recognition or biometric work."""
import base64,collections,hashlib,json,struct,sys,zlib
from pathlib import Path
ROOT=Path(__file__).resolve().parent
sys.path.insert(0,str(ROOT))
import identity
SHA='42b6cce6fb626e6cc994ad8a4358a7f41fbbbe218024bc4430133fcda77fa378'
def paeth(a,b,c):
    p=a+b-c
    aa,bb,cc=abs(p-a),abs(p-b),abs(p-c)
    return a if aa<=bb and aa<=cc else b if bb<=cc else c
def count_pixels(b):
    if len(b)>2_000_000 or b[:8]!=b'\x89PNG\r\n\x1a\n':raise ValueError('PNG invalido ou acima de 2 MB')
    pos=8;hdr=None;idata=[];ended=False;seen=False;after_idat=False
    while pos<len(b):
        if pos+12>len(b):raise ValueError('PNG truncado')
        n=struct.unpack_from('>I',b,pos)[0];tag=b[pos+4:pos+8]
        if pos+12+n>len(b):raise ValueError('PNG chunk truncado')
        v=b[pos+8:pos+8+n];crc=struct.unpack_from('>I',b,pos+8+n)[0]
        if zlib.crc32(tag+v)&0xffffffff!=crc:raise ValueError('PNG CRC invalido')
        pos+=n+12
        if hdr is None and tag!=b'IHDR':raise ValueError('PNG sem IHDR inicial')
        if tag==b'IHDR':
            if hdr is not None or n!=13:raise ValueError('PNG IHDR invalido')
            hdr=struct.unpack('>IIBBBBB',v)
            w,h,depth,ct,comp,fi,inter=hdr
            if (w,h)!=(256,256) or depth!=8 or ct not in (2,6) or (comp,fi,inter)!=(0,0,0):raise ValueError('Use PNG RGB/RGBA 256x256 8 bits sem entrelacamento')
        elif tag==b'IDAT':
            if after_idat:raise ValueError('PNG IDAT nao consecutivo')
            seen=True;idata.append(v)
        elif tag==b'IEND':
            if n or not seen or pos!=len(b):raise ValueError('PNG IEND invalido')
            ended=True;break
        else:
            if seen:after_idat=True
            if tag==b'tRNS' or (not(tag[0]&32) and tag!=b'PLTE'):raise ValueError('PNG transparencia/estrutura nao suportada')
    if not ended:raise ValueError('PNG sem terminador')
    channels=3 if hdr[3]==2 else 4;stride=256*channels;size=256*(stride+1)
    dec=zlib.decompressobj();raw=dec.decompress(b''.join(idata),size+1)
    if len(raw)!=size or not dec.eof or dec.unconsumed_tail or dec.unused_data:raise ValueError('PNG dados expandidos invalidos')
    counts=collections.Counter();prev=bytearray(stride)
    for y in range(256):
        start=y*(stride+1);mode=raw[start];row=bytearray(raw[start+1:start+stride+1])
        if mode>4:raise ValueError('PNG filtro invalido')
        for x in range(stride):
            a=row[x-channels] if x>=channels else 0;up=prev[x];c=prev[x-channels] if x>=channels else 0
            f=(0,a,up,(a+up)//2,paeth(a,up,c))[mode]
            row[x]=(row[x]+f)&255
        for i in range(0,stride,channels):
            if channels==3 or row[i+3]==255:counts['#'+row[i:i+3].hex().upper()]+=1
        prev=row
    return counts
def evaluate(x):
    if hashlib.sha256((ROOT/'identity.py').read_bytes()).hexdigest()!=SHA:raise ValueError('motor identidade diverge')
    q=x['bundle']
    if not isinstance(q,dict) or set(q)-{'scope','profile','profile_sha256','min_locked_pixels'} or q.get('scope')!='icon-exact-palette' or not {'profile','profile_sha256'}.issubset(q):raise ValueError('perfil de logo requer scope icon-exact-palette, profile e profile_sha256')
    k=q.get('min_locked_pixels',16)
    if type(k) is not int or not 1<=k<=65536:raise ValueError('min_locked_pixels invalido')
    r=identity.executar({'dados':{'operation':'profile','profile':q['profile'],'profile_sha256':q['profile_sha256']}})
    if 'erro' in r:raise ValueError(r['erro'])
    p=r['resultado']['profile'];locks=p['locked_tokens']
    if not locks or any(not s.startswith('palette.') or s.count('.')!=1 for s in locks):raise ValueError('logo exige pelo menos um lock cromatico e nenhum lock de geometria/tipografia')
    b=base64.b64decode(x['png'],validate=True);counts=count_pixels(b)
    expected={s:p['palette'][s.split('.')[1]] for s in locks}
    actual={s:counts[c] for s,c in expected.items()};ok=all(n>=k for n in actual.values())
    return {'accepted':ok,'profile_sha256':r['resultado']['profile_sha256'],'png_sha256':hashlib.sha256(b).hexdigest(),'counts':actual,'minimum_pixels':k,'scope':'exact fully opaque RGB pixel presence; no layout/geometry/typography/brand authentication'}
if __name__=='__main__':
    try:print(json.dumps(evaluate(json.load(sys.stdin)),ensure_ascii=False))
    except Exception as e:print(json.dumps({'erro':str(e)[:250]}))
