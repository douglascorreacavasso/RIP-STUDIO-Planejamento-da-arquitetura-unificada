"""R3 opt-in page ordering only. Never writes index, creates marks, or moves a file."""
from pathlib import Path
import hashlib,json,math,statistics,sqlite3,os,stat
D=Path(__file__).parent
PIN_SHA='f2087f64cee1c400f504404b5df7bf6bc88fd0ae3328d3e2a8e401ad0d18934e'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def check():
 p=D/'rank-pins.json'
 if sha(p)!=PIN_SHA:raise ValueError('manifest pin mismatch')
 m=json.loads(p.read_text(encoding='utf8'))
 for n,digest in m.items():
  if Path(n).name!=n or sha(D/n)!=digest:raise ValueError('dependency pin mismatch')
 return True
def fallback(rows,why):return {'state':'fallback','reason':why,'rows':[(r,None,'ordem original') for r in rows],'auto_select':False,'autoriza_exclusao':False}
def canonical_pair(a,b):
 return tuple(sorted(os.path.normcase(str(Path(x).absolute())) for x in (a,b)))
def valid_rows(rows):
 if not isinstance(rows,(list,tuple)) or not 1<=len(rows)<=24:return False
 seen=set()
 for r in rows:
  if type(r) is not tuple or len(r)!=4:return False
  a,b,d,sim=r
  if not all(type(x) is str and 0<len(x)<=32767 and chr(0) not in x and Path(x).is_absolute() and '..' not in Path(x).parts for x in (a,b)) or type(d) is not int or not 0<=d<=7 or sim is not True:return False
  key=canonical_pair(a,b)
  if key[0]==key[1] or key in seen:return False
  seen.add(key)
 return True
REASONS={'ordem original','SHA exata: fluxo separado','pixels iguais: origem incerta','trecho: identidade incerta','ordem consultiva experimental','sem evidencia valida; reindexe se necessario'}
def validated_permutation(original,scored,restore=False):
 if not valid_rows(original) or type(scored) is not list or len(scored)!=len(original):return False
 new=[]
 for x in scored:
  if type(x) not in (tuple,list) or len(x)!=3:return False
  row,score,reason=x
  if not valid_rows([row]) or type(reason) is not str or reason not in REASONS:return False
  if restore:
   if score is not None or reason!='ordem original':return False
  elif score is None:
   if reason in ('ordem original','ordem consultiva experimental'):return False
  elif type(score) not in (int,float) or not math.isfinite(score) or not 0<=score<=1 or reason!='ordem consultiva experimental':return False
  new.append(row)
 return valid_rows(new) and set(new)==set(original)
SCHEMA_COLUMNS={'meta':('k','v'),'dirs':('path','state','error'),'photos':('path','size','mtime','identity','sha','ph','error'),'bands':('b','v','path'),'similar':('a','b','d'),'paired':('path','threshold'),'quarantine':('id','original','destination','keeper','sha','state'),'saturated':('path','n'),'selection':('copy','keeper','sha','state','reason'),'loader_filtered':('path','reason')}
def readonly_context(db,roots,opts,rows):
 from engine import safe
 if not valid_rows(rows) or type(opts) not in (tuple,list) or len(opts)!=4 or type(opts[0]) is not bool or type(opts[1]) is not int or type(opts[2]) is not int or type(opts[3]) is not bool or opts[1]<0 or opts[2]<0 or (opts[2] and opts[1]>opts[2]):raise ValueError('invalid page context')
 raw=list(roots) if type(roots) in (list,tuple) else [roots]
 ordered=sorted(set(Path(x).absolute() for x in raw),key=lambda x:(len(x.parts),str(x).casefold()));actual=[]
 for p in ordered:
  if '..' in p.parts or not p.is_dir():raise ValueError('invalid root')
  for a in (p,*p.parents):safe(a)
  if not opts[0] or not any(p.is_relative_to(y) for y in actual):actual.append(p)
 if not actual:raise ValueError('missing root')
 db=Path(db).absolute()
 for p in (db,*db.parents):safe(p)
 if not stat.S_ISREG(safe(db).st_mode):raise ValueError('not regular database')
 c=sqlite3.connect(db.as_uri()+'?mode=ro',uri=True,timeout=5)
 try:
  c.execute('PRAGMA query_only=ON')
  for name,columns in SCHEMA_COLUMNS.items():
   if tuple(x[1] for x in c.execute('PRAGMA table_info('+name+')'))!=columns:raise ValueError('checkpoint requires native migration')
  indices={x[0] for x in c.execute("SELECT name FROM sqlite_master WHERE type='index'")}
  if not {'sizes','hashes','photo_ph'}<=indices:raise ValueError('checkpoint index migration required')
  scope=json.dumps({'roots':[str(p) for p in actual],'recursive':opts[0],'min_px':opts[1],'max_px':opts[2],'rotate':opts[3]},sort_keys=True)
  meta=dict(c.execute("SELECT k,v FROM meta WHERE k IN ('scope','root','kind')"))
  if meta!={'scope':scope,'root':str(actual[0]),'kind':'images'}:raise ValueError('checkpoint scope mismatch or migration required')
  if any(not c.execute('SELECT 1 FROM dirs WHERE path=?',(str(p),)).fetchone() for p in actual):raise ValueError('checkpoint roots mismatch')
  for a,b,d,_ in rows:
   if not c.execute('SELECT 1 FROM similar WHERE ((a=? AND b=?) OR (a=? AND b=?)) AND d=?',(a,b,b,a,d)).fetchone():raise ValueError('page mismatch')
  return c,actual
 except Exception:
  c.close();raise
def readonly_marks(db,roots,opts,rows):
 c,_=readonly_context(db,roots,opts,rows)
 try:
  paths=[r[1] for r in rows]
  return {x[0] for x in c.execute("SELECT copy FROM selection WHERE state='selected' AND copy IN ("+','.join('?' for _ in paths)+")",paths)}
 finally:c.close()
def rank(rows,db,roots,opts,cancel=lambda:False):
 rows=list(rows) if type(rows) in (list,tuple) else []
 if not valid_rows(rows):return fallback(rows,'pagina nao elegivel')
 conn=None
 try:
  check()
  from neural_evidence_r2 import extended,ambiguous
  from neural_evidence import N1
  from engine import Index,digest
  from trecho_visual import indexed,signature
  class NativeReadIndex:
   root_for=Index.root_for
   _validate_path=Index._validate_path
  state=json.loads((D/'rank-state-research-only.json').read_text(encoding='utf8'))
  if state.get('approved') is not False or {x['key'] for x in state['ensemble']}!={'new','extended','local_subspace'}:raise ValueError('invalid frozen research state')
  st=state['ensemble']
  conn,actual=readonly_context(db,roots,opts,rows)
  idx=NativeReadIndex();idx.roots=actual;idx.recursive=opts[0];idx.kind='images';idx.db=conn
  results=[]
  for row in rows:
   if cancel():return fallback(rows,'cancelado')
   a,b,d,_=row
   try:
    if not conn.execute('SELECT 1 FROM similar WHERE ((a=? AND b=?) OR (a=? AND b=?)) AND d=?',(a,b,b,a,d)).fetchone():raise ValueError('pair not indexed')
    a,sa=indexed(idx,a);b,sb=indexed(idx,b)
    if a==b or sa[2]==sb[2] or sa[0]>64*1024*1024 or sb[0]>64*1024*1024:raise ValueError('identity or budget')
    before=(digest(a),digest(b))
    ev=extended(a,b)
    if (digest(a),digest(b))!=before or signature(a)!=sa or signature(b)!=sb:raise ValueError('file changed')
    score=None
    if ev['same_bytes']:why='SHA exata: fluxo separado'
    elif ev['decoded_equal']:why='pixels iguais: origem incerta'
    elif ev['excerpt_only']:why='trecho: identidade incerta'
    else:
     ps=[]
     for m in st:
      s=m['state'];r=N1.executar({'op':'predict','scope':s['scope'],'state':s,'x':ev[m['key']]});p=r['probabilities'][1]
      if not math.isfinite(p) or not 0<=p<=1:raise ValueError('invalid score')
      ps.append(p)
     score=statistics.mean(ps);why='ordem consultiva experimental'
    key=hashlib.sha256(''.join(sorted(before)).encode()).hexdigest()
    results.append((row,score,why,key))
   except Exception:results.append((row,None,'sem evidencia valida; reindexe se necessario',''))
  if cancel():return fallback(rows,'cancelado')
  check()
  scored=[x for x in results if x[1] is not None]
  if not scored:return fallback(rows,'nenhum escore valido')
  # Abstentions retain original relative order in final section.
  ordered=sorted(scored,key=lambda x:(x[1],x[3]),reverse=True)+[x for x in results if x[1] is None]
  return {'state':'ranked','rows':[x[:3] for x in ordered],'auto_select':False,'autoriza_exclusao':False}
 except Exception:return fallback(rows,'modelo ou dependencias indisponiveis')
 finally:
  if conn is not None:conn.close()
