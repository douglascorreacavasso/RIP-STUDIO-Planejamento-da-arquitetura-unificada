"""Multiclass neural online learner; JSON state owned by caller, no I/O."""
from math import exp, log, tanh, isfinite, sqrt
from random import Random
from copy import deepcopy
from hashlib import sha256
from json import dumps
from collections import Counter, defaultdict

def digest(obj):
    return sha256(dumps(obj, sort_keys=True, separators=(',', ':'), allow_nan=False).encode()).hexdigest()

def need(ok, message):
    if not ok:
        raise ValueError(message)

def number(x, limit=1e6):
    return type(x) in (int,float) and abs(x)<=limit

def integer(x, lo, hi):
    return type(x) is int and lo<=x<=hi

def init(a):
    d,h,k,cap,seed=(a.get(n,v) for n,v in [('dim',2),('hidden',8),('classes',3),('capacity',64),('seed',17)])
    need(integer(d,1,64) and integer(h,2,64) and integer(k,2,16) and integer(cap,4,256) and integer(seed,0,2**32-1),'dimensões/replay/semente fora dos limites')
    scope=a.get('scope')
    need(isinstance(scope,str) and 0<len(scope)<=128,'scope obrigatório')
    r=Random(seed)
    return {'schema':1,'scope':scope,'d':d,'h':h,'k':k,'cap':cap,'seed':seed,'step':0,
            'w1':[[r.uniform(-1,1)/sqrt(d) for _ in range(d+1)] for _ in range(h)],
            'w2':[[r.uniform(-1,1)/sqrt(h) for _ in range(h+1)] for _ in range(k)],
            'replay':[],'losses':[],'temperature':1.0}

def vector(v,n):
    need(isinstance(v,list) and len(v)==n and all(number(x,100) for x in v),'vetor inválido; dimensão/limite ±100')
    return v

def example(e,d,k):
    need(isinstance(e,dict) and integer(e.get('y'),0,k-1),'classe inválida')
    return {'x':vector(e.get('x'),d),'y':e['y']}

def state(s,scope):
    need(isinstance(s,dict) and s.get('schema')==1 and s.get('scope')==scope and isinstance(scope,str),'estado/escopo incompatível')
    d,h,k,cap,seed,step=(s.get(n) for n in ['d','h','k','cap','seed','step'])
    need(integer(d,1,64) and integer(h,2,64) and integer(k,2,16) and integer(cap,4,256) and integer(seed,0,2**32-1) and integer(step,0,10**9),'estado fora dos limites')
    for name,count,width in [('w1',h,d+1),('w2',k,h+1)]:
        rows=s.get(name)
        need(isinstance(rows,list) and len(rows)==count and all(isinstance(r,list) and len(r)==width and all(number(v,1e3) for v in r) for r in rows),'pesos inválidos')
    need(isinstance(s.get('replay'),list) and len(s['replay'])<=cap,'memória inválida')
    for e in s['replay']: example(e,d,k)
    need(isinstance(s.get('losses'),list) and len(s['losses'])<=64 and all(number(v,100) and v>=0 for v in s['losses']),'histórico inválido')
    need(number(s.get('temperature'),10) and .25<=s['temperature']<=4,'temperatura inválida')
    clean=deepcopy({key:s[key] for key in ['schema','scope','d','h','k','cap','seed','step','w1','w2','losses','temperature']})
    clean['replay']=[deepcopy(example(e,d,k)) for e in s['replay']]
    return clean

def dot(a,b):
    return sum(x*y for x,y in zip(a,b))

def forward(s,x,temp=None):
    z=[tanh(dot(row,x+[1])) for row in s['w1']]
    t=s['temperature'] if temp is None else temp
    logits=[dot(row,z+[1])/t for row in s['w2']]
    m=max(logits)
    probs=[exp(x-m) for x in logits]
    total=sum(probs)
    return z,[p/total for p in probs]

def update(s,e,lr):
    x,y=e['x'],e['y']
    z,p=forward(s,x,1)
    err=[v-(i==y) for i,v in enumerate(p)]
    hidden=[(1-a*a)*sum(err[j]*s['w2'][j][i] for j in range(s['k'])) for i,a in enumerate(z)]
    for j,b in enumerate(err):
        for i,a in enumerate(z+[1]):
            s['w2'][j][i]=max(-100,min(100,s['w2'][j][i]-lr*b*a))
    for j,b in enumerate(hidden):
        for i,a in enumerate(x+[1]):
            s['w1'][j][i]=max(-100,min(100,s['w1'][j][i]-lr*max(-10,min(10,b*a))))

def score(s,rows,temp=None):
    losses=[]; acc=0; brier=0
    for e in rows:
        _,p=forward(s,e['x'],temp)
        losses.append(-log(max(p[e['y']],1e-15)))
        acc+=max(range(s['k']),key=p.__getitem__)==e['y']
        brier+=sum((v-(i==e['y']))**2 for i,v in enumerate(p))
    n=len(rows)
    return {'accuracy':round(acc/n,9),'log_loss':round(sum(losses)/n,9),'brier':round(brier/n,9),'count':n}

def rows(a,s,key='examples',maxn=256):
    es=a.get(key)
    need(isinstance(es,list) and 0<len(es)<=maxn,'lote vazio ou excede limite')
    return [example(e,s['d'],s['k']) for e in es]

def drift(s):
    l=s['losses']
    if len(l)<32:return {'ready':False,'alert':False}
    old,new=l[-32:-16],l[-16:]
    delta=sum(new)/16-sum(old)/16
    return {'ready':True,'alert':delta>.30,'mean_loss_increase':round(delta,9)}


def guarded(a,s):
    # Explicit novel API. The existing fit/compare remain unchanged.
    raw=rows(a,s);val=a.get('holdout')
    need(isinstance(val,list) and 1<=len(val)<=256,'holdout agrupado obrigatório')
    min_train=a.get('min_train_per_class',4);min_group=a.get('min_group',8)
    tol_acc=a.get('group_accuracy_tolerance',.02);tol_loss=a.get('group_loss_tolerance',.05)
    need(integer(min_train,1,32) and integer(min_group,2,128) and number(tol_acc,.2) and 0<=tol_acc<=.2 and number(tol_loss,1) and 0<=tol_loss<=1,'limites do guard inválidos')
    h=digest(s)
    def reject(reason,**e):return {'accepted':False,'reason':reason,'state':s,'hash':h,'parent_hash':h,**e}
    # Numeric vector equality is stricter than JSON hash equality (1 == 1.0).
    xkey=lambda e:tuple(float(v) for v in e['x'])
    train={}
    for e in raw:
        key=xkey(e)
        if key in train and train[key]['y']!=e['y']:return reject('conflicting_training_labels')
        train[key]=e
    for e in s['replay']:
        key=xkey(e)
        if key in train and train[key]['y']!=e['y']:return reject('conflict_with_retained_replay')
    counts=Counter(e['y'] for e in train.values())
    if any(counts[i]<min_train for i in range(s['k'])):return reject('insufficient_unique_training_labels',class_counts=dict(counts))
    groups=defaultdict(list);seen={}
    memory={xkey(e) for e in s['replay']}
    for r in val:
        need(isinstance(r,dict) and isinstance(r.get('group'),str) and 0<len(r['group'])<=64,'grupo de holdout inválido')
        e=example(r,s['d'],s['k']);key=xkey(e)
        if key in train or key in memory:return reject('holdout_leakage')
        if key in seen:
            if seen[key]!=e['y']:return reject('conflicting_holdout_labels')
            return reject('duplicate_holdout_vector')
        seen[key]=e['y'];groups[r['group']].append(e)
    need(len(groups)<=16,'até 16 grupos de holdout')
    for g,es in groups.items():
        if len(es)<min_group or len({e['y'] for e in es})<s['k']:
            return reject('insufficient_group_support',group=g,count=len(es))
    trainrows=list(train.values())
    fitted=execute(dict(a,op='fit',state=s,examples=trainrows))
    other=fitted['state'];allval=[e for es in groups.values() for e in es]
    old,new=score(s,allval),score(other,allval)
    subgroup={};bad=[]
    for g,es in sorted(groups.items()):
        b,c=score(s,es),score(other,es)
        subgroup[g]={'baseline':b,'candidate':c}
        if c['accuracy']+tol_acc<b['accuracy'] or c['log_loss']>b['log_loss']+tol_loss:bad.append(g)
    evidence={'baseline':old,'candidate':new,'groups':subgroup,'regressed_groups':bad,'unique_training':len(trainrows),'drift':fitted['drift']}
    if bad:return reject('subgroup_regression',**evidence)
    if new['log_loss']>=old['log_loss'] or new['accuracy']<old['accuracy']:return reject('no_independent_gain',**evidence)
    return {'accepted':True,'reason':'independent_gain','state':other,'hash':digest(other),'parent_hash':h,**evidence}

def execute(a):
    need(isinstance(a,dict),'entrada inválida')
    op=a.get('op')
    if op=='init':
        s=init(a);return {'state':s,'hash':digest(s),'step':0}
    s=state(a.get('state'),a.get('scope'))
    if op=='guarded_fit':return guarded(a,s)
    if op=='predict':
        _,p=forward(s,vector(a.get('x'),s['d']))
        return {'probabilities':p,'class':max(range(s['k']),key=p.__getitem__),'hash':digest(s)}
    if op=='evaluate': return {'metrics':score(s,rows(a,s)),'hash':digest(s)}
    if op=='fit':
        es=rows(a,s); lr=a.get('lr',.08); repeat=a.get('epochs',1); replay=a.get('replay_count',2)
        need(number(lr,1) and .0001<=lr<=1 and integer(repeat,1,8) and integer(replay,0,8),'parâmetros de treino inválidos')
        need(s['step']+len(es)*repeat<=10**9,'limite de passos atingido')
        need(len(es)*repeat*(replay+1)*s['h']*(s['d']+s['k'])<=2_000_000,'orçamento computacional excedido')
        before=digest(s)
        for _ in range(repeat):
            for e in es:
                _,p=forward(s,e['x'],1)
                s['losses']=(s['losses']+[-log(max(p[e['y']],1e-15))])[-64:]
                update(s,e,lr)
                rng=Random(s['seed']+s['step'])
                for old in rng.sample(s['replay'],min(replay,len(s['replay']))):
                    update(s,old,lr*.25)
                s['step']+=1
                if len(s['replay'])<s['cap']:s['replay'].append(e)
                else:
                    j=rng.randrange(s['step'])
                    if j<s['cap']:s['replay'][j]=e
        s['temperature']=1.0
        return {'state':s,'hash':digest(s),'parent_hash':before,'drift':drift(s),'step':s['step']}
    if op=='calibrate':
        es=rows(a,s)
        need(len({digest(e) for e in es})>=16,'calibração precisa de 16 exemplos distintos do treino')
        # Caller must provide independent labels; duplicates with retained replay are rejected.
        replay={digest(e) for e in s['replay']}
        need(not any(digest(e) in replay for e in es),'calibração sobre replay proibida')
        current=score(s,es)
        t=min([s['temperature'],.25,.5,.75,1,1.5,2,3,4],key=lambda t:score(s,es,t)['log_loss'])
        before=digest(s);s['temperature']=t
        return {'state':s,'parent_hash':before,'hash':digest(s),'before':current,'after':score(s,es)}
    if op=='compare':
        other=state(a.get('candidate'),a['scope'])
        need((other['d'],other['k'])==(s['d'],s['k']),'incompatibilidade de dimensões')
        es=rows(a,s)
        seen={digest(e) for e in s['replay']+other['replay']}
        need(not any(digest(e) in seen for e in es),'comparação sobre replay proibida')
        old,new=score(s,es),score(other,es)
        accepted=new['log_loss']<old['log_loss'] and new['accuracy']>=old['accuracy']
        chosen=other if accepted else s
        return {'accepted':accepted,'baseline':old,'candidate':new,'state':chosen,'hash':digest(chosen)}
    raise ValueError('op desconhecida')

def executar(entrada,parametros=None):
    try:return execute(entrada)
    except (ValueError,TypeError,KeyError,OverflowError) as e:return {'erro':str(e)}
