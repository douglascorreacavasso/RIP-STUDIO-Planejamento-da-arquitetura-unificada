'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),p=require('node:path'),os=require('node:os')
const deps={acorn:require('acorn'),A:require('../src/core/ast.js'),M:require('../src/core/architecture.js'),C:require('../src/cain-architecture.cjs'),V:require('../src/mesas/provas.cjs'),TX:require('../src/mesas/transacao.cjs')}
const cases=[['integracao-contrato','rip.integration-contract/1',false],['integracao-async-contrato','rip.integration-async-contract/1',true]]
let n=0
function check(name,fn){fn();console.log('PASS '+(++n)+' '+name)}
const tmp=fs.mkdtempSync(p.join(os.tmpdir(),'rip-reconcile-contract-'));
try{
 for(const [module,schema,asyncMode] of cases){
  const I=require('../src/mesas/'+module+'.cjs').create(deps)
  const root=p.join(tmp,module),backup=p.join(tmp,module+'-backup');fs.mkdirSync(root)
  const a=asyncMode?'export async function quote(units) { return units + 1; }\n':'export function quote(units) { return units + 1; }\n'
  const b=asyncMode?'export async function estimate(quantity) { return {value: quantity * 2, units: quantity}; }\n':'export function estimate(quantity) { return quantity * 2; }\n'
  const consumer=p.join(root,'quote.mjs'),provider=p.join(root,'estimate.mjs')
  fs.writeFileSync(consumer,a);fs.writeFileSync(provider,b)
  const contract={schema,...(asyncMode?{field:'value'}:{}),objective:'Integrar cotacao de material com estimativa declarada',consumer:{file:'quote.mjs',export:'quote'},provider:{file:'estimate.mjs',export:'estimate'},arguments:['units'],proofSource:'fixture acceptance cases specified before implementation: expected table',tests:[{inputs:[1],before:2,after:2},{inputs:[3],before:4,after:6},{inputs:[5],before:6,after:10}]};
  let plan=I.prepare(root,contract)
  check(module+' plan accepts controlled fixture',()=>assert.ok(plan.pode,plan.recusa))
  check(module+' planning unchanged',()=>{assert.equal(fs.readFileSync(consumer,'utf8'),a);assert.equal(fs.readFileSync(provider,'utf8'),b);assert.equal(fs.existsSync(backup),false)})
  check(module+' module-map resolves one relationship',()=>{assert.equal(plan.analise.estrutura.antes.resolved,0);assert.equal(plan.analise.estrutura.depois.resolved,1)})
  check(module+' two changes and one stable outcome',()=>{assert.equal(plan.analise.semantica.casos.filter(x=>x.changed).length,2);assert.ok(plan.analise.semantica.casos.every(x=>x.ok))})
  check(module+' no evidence abstention',()=>assert.equal(I.prepare(root,{...contract,tests:[]}).pode,false))
  check(module+' false expectation abstention',()=>assert.equal(I.prepare(root,{...contract,tests:contract.tests.map(t=>({...t,after:99}))}).pode,false))
  check(module+' outside root blocked',()=>assert.equal(I.prepare(root,{...contract,provider:{file:'../estimate.mjs',export:'estimate'}}).pode,false))
  check(module+' explicit approval required',()=>assert.throws(()=>I.execute(root,contract,{token:plan.token,itens:plan.itens,base:backup})))
  check(module+' stale token blocked',()=>assert.throws(()=>I.execute(root,contract,{approved:true,token:'fake',itens:plan.itens,base:backup})))
  fs.writeFileSync(provider,b.replace('* 2','* 3'))
  check(module+' provider drift blocked',()=>assert.throws(()=>I.execute(root,contract,{approved:true,token:plan.token,itens:plan.itens,base:backup})))
  fs.writeFileSync(provider,b)
  let result=I.execute(root,contract,{approved:true,token:plan.token,itens:plan.itens,base:backup})
  check(module+' real transaction and five proofs',()=>{assert.equal(result.situacao,'feito');assert.equal(result.provas.length,5);assert.ok(result.provas.every(x=>x.ok));assert.equal(deps.TX.historico(backup).find(x=>x.id===result.recibo).desfeito,false)})
  check(module+' provider and backup preserved',()=>{assert.equal(fs.readFileSync(provider,'utf8'),b);assert.equal(fs.readFileSync(p.join(backup,result.recibo,'0.antes'),'utf8'),a)})
  deps.TX.desfazer(backup,result.recibo)
  check(module+' native rollback exact',()=>{assert.equal(fs.readFileSync(consumer,'utf8'),a);assert.equal(deps.TX.historico(backup).find(x=>x.id===result.recibo).desfeito,true)})
 }
 console.log('TOTAL '+n)
}finally{fs.rmSync(tmp,{recursive:true,force:true})}
