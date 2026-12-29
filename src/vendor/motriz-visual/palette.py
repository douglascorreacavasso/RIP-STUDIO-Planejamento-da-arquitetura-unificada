"""RIP: calls actual MOTRIZ visual identity and critique motors for optional palette planning."""
import sys,json,hashlib,copy,math
from pathlib import Path
ROOT=Path(__file__).resolve().parent
sys.path.insert(0,str(ROOT))
import identity,critique
ROLES=('fundo','painel','borda','texto','fraco','destaque','sobre')
def digest(v):return hashlib.sha256(json.dumps(v,sort_keys=True,ensure_ascii=False,separators=(',',':'),allow_nan=False).encode()).hexdigest()
def validcolor(x):
    return isinstance(x,str) and len(x)==7 and x[0]=='#' and all(c in '0123456789abcdefABCDEF' for c in x[1:])
def checkvendor():
    for f,x in json.loads((ROOT/'MANIFEST.json').read_text('utf8')).items():
        if hashlib.sha256((ROOT/f).read_bytes()).hexdigest()!=x['sha256']:raise ValueError('motor MOTRIZ diverge do manifesto')
def contrast(a,b):return critique.contrast(a,b)
def roles(p,r):
    if not isinstance(r,dict):raise ValueError('role_map MOTRIZ deve ser objeto')
    r={k:r.get(k,k) for k in p['palette']}
    if any(x not in ROLES for x in r.values()) or len(set(r.values()))!=len(r):raise ValueError('role_map deve mapear cada papel para campo RIP distinto (fundo,painel,borda,texto,fraco,destaque,sobre)')
    return r
def evaluate(bundle,baseline):
    if not isinstance(bundle,dict) or not {'profile','profile_sha256'}.issubset(bundle) or set(bundle)-{'profile','profile_sha256','role_map'}:raise ValueError('perfil MOTRIZ requer profile e profile_sha256, role_map opcional')
    a=identity.executar({'dados':{'operation':'profile','profile':bundle['profile'],'profile_sha256':bundle['profile_sha256']}})
    if 'erro' in a:raise ValueError(a['erro'])
    rr=a['resultado'];p,h=rr['profile'],rr['profile_sha256']
    if any(not k.startswith('palette.') or k.count('.')!=1 for k in p['locked_tokens']):raise ValueError('locks nao cromaticos exigem auditoria tipografica/geometrica separada; mesa de paleta absteve-se')
    rm=roles(p,bundle.get('role_map',{})); fixed=set(rm.values())
    if not isinstance(baseline,list) or not 1<=len(baseline)<=3:raise ValueError('paletas RIP invalidas')
    for b in baseline:
        if any(not validcolor(b.get(k)) for k in ROLES):raise ValueError('paleta RIP invalida')
    proposed=copy.deepcopy(baseline[0]);proposed['id']='perfil'
    for k,role in rm.items():proposed[role]=p['palette'][k]
    # Repair only undeclared roles, not palette roles of identity. Existing candidate geometry/type not observed.
    for role,bgs in [('texto',['fundo','painel']),('fraco',['painel']),('sobre',['destaque'])]:
        if role in fixed:continue
        if min(contrast(proposed[role],proposed[bg]) for bg in bgs)<4.5:
            best=max(['#000000','#FFFFFF'],key=lambda co:min(contrast(co,proposed[bg]) for bg in bgs));proposed[role]=best
    rows=[proposed]+copy.deepcopy(baseline);vs=[];cs=[]
    for i,s in enumerate(rows):
        id_='p'+str(i)
        pal={k:s[r].upper() for k,r in rm.items()}
        vs.append({'id':id_,'identity_id':p['identity_id'],'source_sha256':digest({'source':h,'palette':pal}),'palette':pal})
        # Abstract text pairing only: boxes are disjoint synthetic proxies, not measured UI geometry.
        cs.append({'id':id_,'background':s['fundo'],'palette':[s[k] for k in ROLES],'elements':[
             {'id':'fundo','role':'text','box':[0,0,.2,.1],'foreground':s['texto'],'background':s['fundo']},
             {'id':'painel','role':'text','box':[.3,0,.2,.1],'foreground':s['texto'],'background':s['painel']},
             {'id':'fraco','role':'text','box':[0,.3,.2,.1],'foreground':s['fraco'],'background':s['painel']},
             {'id':'sobre','role':'text','box':[.3,.3,.2,.1],'foreground':s['sobre'],'background':s['destaque']}]})
    ir=identity.executar({'dados':{'operation':'compare','profile':p,'profile_sha256':h,'variants':vs}})
    cr=critique.executar({'dados':{'candidates':cs,'context':{'required_roles':['text'],'weights':{'contrast':1,'separation':0,'palette_fit':0,'complexity_fit':0}}}})
    if 'erro' in ir or 'erro' in cr:raise ValueError('falha no contrato MOTRIZ')
    ii={v['id']:v for v in ir['resultado']['variants']};cc={v['id']:v for v in cr['resultado']['candidates']}
    passed=[];receipt=[]
    for i,s in enumerate(rows):
        id_='p'+str(i);ig=ii[id_]['gates'];cg=cc[id_]['gates'];ok=all(ig.get(x) is True for x in ('identity_id','locked_tokens','palette')) and cg.get('contrast') is True
        receipt.append({'id':id_,'color_gates':{k:ig[k] for k in ('identity_id','locked_tokens','palette')},'typography_geometry_not_observed':True,'text_contrast_gate':cg['contrast'],'minimum_contrast':cc[id_]['diagnostics']['minimum_text_contrast'],'accepted':ok})
        if ok:
            q={k:s[k] for k in ROLES};q['id']='motriz-'+h[:12]+'-'+id_;q['nome']='Perfil MOTRIZ' if i==0 else 'Opção RIP validada por MOTRIZ'
            q['porque']='Identidade cromática/contraste declarados; tipografia e geometria não observadas.'
            q['contraste']=round(cc[id_]['diagnostics']['minimum_text_contrast'],1);passed.append(q)
    # Preserve candidate order and eliminate repeated colors.
    seen=set();keep=[]
    for p0 in passed:
        colors=tuple(p0[k].upper() for k in ROLES)
        if colors not in seen:seen.add(colors);keep.append(p0)
    return {'paletas':keep,'receipt':{'profile_sha256':h,'checks':receipt,'scope':'cromatic identity and declared contrasting text pairs; not full brand or layout proof'}}
def main():
    checkvendor()
    o=json.load(sys.stdin);r=evaluate(o['bundle'],o['baseline']);print(json.dumps(r,ensure_ascii=False,separators=(',',':')))
if __name__=='__main__':
    try:main()
    except Exception as e:print(json.dumps({'erro':str(e)[:400]},ensure_ascii=False))
