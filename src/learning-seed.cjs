'use strict'
const fs=require('node:fs'), path=require('node:path'), crypto=require('node:crypto')
const SCHEMA='rip-learning-seed/1', RECEIPT='rip-learning-seed-receipts/1'
const read=(f,fallback)=>fs.existsSync(f)?JSON.parse(fs.readFileSync(f,'utf8')):fallback
function packagedText(root,name,max){
 const file=path.join(root,name),st=fs.lstatSync(file);if(!st.isFile()||st.size>max)throw Error('Evidência distribuída inválida ou acima do limite');return fs.readFileSync(file,'utf8')
}
const write=(f,data)=>{const t=f+'.'+crypto.randomUUID()+'.tmp';try{fs.writeFileSync(t,JSON.stringify(data));fs.renameSync(t,f)}finally{if(fs.existsSync(t))fs.unlinkSync(t)}}
const str=(a,max)=>typeof a==='string'&&a.length>0&&a.length<=max
function check(seed,root){
 if(seed?.schema!==SCHEMA||!str(seed.id,120)||!Number.isInteger(seed.version)||seed.version<1||!Array.isArray(seed.records)||seed.records.length>1000)throw Error('Seed de aprendizado inválido')
 const ids=new Set(),lines=new Set()
 for(const a of seed.records){
  if(!/^rip-seed-[a-f0-9]{24}$/.test(a.id)||ids.has(a.id)||!['Skills','Receitas','Motores','Ferramentas','Técnicas','Extensões'].includes(a.type)||!str(a.name,300)||!str(a.why,3000)||!str(a.origin,200)||a.file!=='CONHECIMENTOS.md'||!Number.isSafeInteger(a.line)||a.line<1||lines.has(a.line)||!str(a.source,500)||path.isAbsolute(a.source)||/[:\\]|(?:^|\/)\.\.(?:\/|$)/.test(a.source)||!Number.isSafeInteger(a.sourceLine)||a.sourceLine<1||!str(a.scope,80))throw Error('Registro de aprendizado inválido')
  ids.add(a.id);lines.add(a.line)
 }
 const rows=packagedText(root,'CONHECIMENTOS.md',2*1024*1024).split(/\r?\n/)
 if(seed.records.some(a=>rows[a.line-1]!==a.name+' — '+a.scope||rows[a.line]!=='Origem: '+a.source+':'+a.sourceLine||rows[a.line+1]!==a.why))throw Error('Evidência do seed ausente ou divergente')
 return seed
}
const normalize=s=>String(s||'').replace(/\\/g,'/').toLowerCase()
function equivalent(local,a){
 if(local.seedId)return false
 const home=normalize(local.origin)+' '+normalize(local.root)
 const group=a.scope.startsWith('OctoPrint')?'octoprint':'robodk'
 if(!home.includes(group)||normalize(local.file)!==normalize(a.source)||local.line!==a.sourceLine||local.name!==a.name||local.type!==a.type)return false
 return typeof local.root==='string'&&path.isAbsolute(local.root)&&fs.existsSync(path.resolve(local.root,local.file))
}
function migrate(vault,root,receipt=path.join(path.dirname(vault),'learning-seeds-applied.json')){
 const seed=check(JSON.parse(packagedText(root,'seed.json',2*1024*1024)),root)
 const old=read(vault,[])
 if(!Array.isArray(old)||old.some(x=>!x||typeof x!=='object'))throw Error('Biblioteca inválida; preservada')
 const rec=read(receipt,{schema:RECEIPT,versions:{}})
 if(rec?.schema!==RECEIPT||!rec.versions||typeof rec.versions!=='object'||Array.isArray(rec.versions))throw Error('Recibo inválido; preservado')
 const previous=rec.versions[seed.id];if(previous!==undefined&&(!Number.isInteger(previous)||previous<1))throw Error('Versão de recibo inválida')
 let relocated=0,added=0,matched=0
 const by=new Map(seed.records.map(a=>[a.id,a]))
 const out=old.map(a=>{if(a.seedId===seed.id&&by.has(a.id)&&a.root!==root){relocated++;return {...a,root}}return a})
 const existing=new Set(out.map(a=>a.id))
 if(out.some(a=>by.has(a.id)&&a.seedId!==seed.id))throw Error('ID do seed conflita com registro local; biblioteca preservada')
 if(previous===undefined||previous<seed.version){
  for(const a of seed.records){
   if(existing.has(a.id)){matched++;continue}
   if(out.some(x=>equivalent(x,a))){matched++;continue}
   out.push({...a,root,seedId:seed.id,seedVersion:seed.version});added++
  }
 }
 if(added||relocated||!fs.existsSync(vault))write(vault,out)
 if(previous===undefined||previous<seed.version)write(receipt,{...rec,versions:{...rec.versions,[seed.id]:seed.version}})
 return {id:seed.id,version:seed.version,before:old.length,after:out.length,added,matched,relocated,unchanged:!added&&!relocated}
}
function packagedGraph(root){
 const f=path.join(root,'learning-grafo.json'),g=JSON.parse(packagedText(root,'learning-grafo.json',2500000))
 // O motor nativo valida limites, nós, arestas e referências antes de entregar o grafo.
 const native=require('./core/learning-graph.js')().restore(g)
 if(new Set(native.events.map(e=>e.id)).size!==native.events.length)throw Error('Eventos duplicados no grafo do seed')
 return {arquivo:f,grafo:native}
}
module.exports={migrate,packagedGraph}
