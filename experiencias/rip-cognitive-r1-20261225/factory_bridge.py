"""Bounded local bridge. Canonical user-owned factory source only, no arbitrary code."""
import json,sys,hashlib,sqlite3
from pathlib import Path
ROOT=Path(__file__).resolve().parent
PIN=ROOT/'factory-pins.json'
REF='18fbd39ecd97fb684c78e3feb5fbd5a5120da4033e0907d592718a4f16771578'
assert hashlib.sha256(PIN.read_bytes()).hexdigest()==REF
P=json.loads(PIN.read_text())
for s in P['sources']:
 raw=(ROOT/s['name']).read_bytes()
 assert hashlib.sha256(raw).hexdigest()==s['sha256']
for k in ['receita','formula','regras','meta']:sys.path.insert(0,str(ROOT/'factories'/k))
from receitas_v32 import grafo_receita
from receitas_v31 import conformidade
from engine import compile_expr,metrics
from mre import MotorRegras,Regra,Observacao,valor_fato,Verdade
import evolucao as meta
def gate(action,facts):
 r=Regra('rip-'+action,(tuple((k,True) for k in sorted(facts)),),f'permitir:{action}',1,'validado')
 m=MotorRegras();m.autorizar(r);obs=[Observacao(k,v,'rip-candidate') for k,v in facts.items()]
 return m.decidir([r],obs,action)
def pre(q):
 if set(q)!={'phase','steps','edges','formulas','facts'}:raise ValueError('schema')
 plan=meta.choose_recipe(limited=True)
 if not meta.validate(plan['escolhida']['passos'])[0]:raise ValueError('plan invalid')
 decision=gate('admit',q['facts'])
 if decision!='permitido':raise ValueError('admission denied '+decision)
 formulas=[]
 for row in q['formulas']:
  if row['op'] not in ('add','multiply','subtract','divide'):raise ValueError('unsupported formula')
  expr={'add':'a+b','multiply':'a*b','subtract':'a-b','divide':'a/b'}[row['op']]
  fn=compile_expr(expr,['a','b']);v=fn([row['inputs']]);m=metrics(v,[row['expected']],1e-12,1e-12)
  if m['acerto']!=1 or m['invalidos']!=0:raise ValueError('formula disagreement')
  formulas.append({'id':row['id'],'expr':expr,'metrics':m})
 g=grafo_receita({'nos':q['steps'],'arestas':q['edges']})
 return {'revision':P['factory_revision'],'plan':plan,'rule':decision,'formula':formulas if formulas else {'status':'skipped','reason':'non-scalar text operation'},'graph':g,'order':['metacognition_plan','rule_gate','formula_evaluate_or_skip','recipe_graph']}
def final(q):
 if set(q)!={'phase','recipe','trace','facts','proof','profile'}:raise ValueError('schema')
 profile=Path(q['profile']).resolve()
 if (ROOT/'profiles').resolve() not in profile.parents:raise ValueError('disposable profile only')
 cf=conformidade({'variantes':[q['recipe']],'observado':q['trace']})
 facts={**q['facts'],'conformity':cf['conforme']}
 decision=gate('audit',facts)
 profile.mkdir(parents=True,exist_ok=True)
 with sqlite3.connect(profile/'factory-audit.sqlite') as db:
  meta.setup(db)
  if decision=='permitido':a=meta.assertion(db,q['proof'],'native_graph_verified',True,0,None,'native-RIP')
  else:a=meta.reflect(db,'receita','rip-cognitive-r1',{'proof':q['proof'],'decision':decision})
 return {'approved':decision=='permitido','revision':P['factory_revision'],'recipe':cf,'rule':decision,'meta':a,'order':['recipe_conformity','rule_gate','metacognition_assertion_or_reflect']}
q=json.load(sys.stdin)
out=pre(q) if q.get('phase')=='preflight' else final(q) if q.get('phase')=='final' else None
if out is None:raise ValueError('phase')
json.dump(out,sys.stdout,ensure_ascii=False,allow_nan=False)
