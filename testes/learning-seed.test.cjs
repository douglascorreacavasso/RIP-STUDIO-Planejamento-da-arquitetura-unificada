'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),Module=require('node:module'),{pathToFileURL}=require('node:url')
const root=path.resolve(__dirname,'../src/learning-seeds/20261230'),seed=require('../src/learning-seed.cjs'),LG=require('../src/core/learning-graph.js')()
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'rip-seed-test-')),cases=[]
const json=f=>JSON.parse(fs.readFileSync(f,'utf8')),save=(f,x)=>fs.writeFileSync(f,JSON.stringify(x))
let counter=0
const vault=()=>{const p=path.join(tmp,'profile-'+(++counter));fs.mkdirSync(p);return path.join(p,'biblioteca8.json')}
function check(name,fn){fn();cases.push(name)}
async function run(){
 check('perfil limpo, 321 registros, segunda carga idempotente',()=>{const v=vault();const a=seed.migrate(v,root);assert.equal(a.added,321);const b=fs.readFileSync(v);assert.equal(seed.migrate(v,root).added,0);assert.deepEqual(fs.readFileSync(v),b)})
 check('preserva 1118 registros locais e ordem',()=>{const v=vault(),old=Array.from({length:1118},(_,i)=>({id:'prior'+i,custom:{i}}));save(v,old);assert.equal(seed.migrate(v,root).after,1439);assert.deepEqual(json(v).slice(0,old.length),old)})
 check('dedup de símbolo local equivalente existente',()=>{const v=vault(),a=json(path.join(root,'seed.json')).records.find(x=>x.scope==='OctoPrint 2.0.3'),d=path.join(path.dirname(v),'OctoPrint');const f=path.join(d,a.source);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,'fixture');const old={id:'existing',root:d,file:a.source,line:a.sourceLine,name:a.name,type:a.type,origin:'OctoPrint'};save(v,[old]);const r=seed.migrate(v,root);assert.equal(r.added,320);assert.deepEqual(json(v)[0],old)})
 check('remoção deliberada não retorna na mesma versão',()=>{const v=vault();seed.migrate(v,root);const a=json(v);a.pop();save(v,a);assert.equal(seed.migrate(v,root).after,320)})
 check('migração entre locais de instalação sem duplicar ou sobrescrever locais',()=>{const v=vault(),other=path.join(tmp,'new-install');fs.mkdirSync(other);for(const f of ['seed.json','CONHECIMENTOS.md','learning-grafo.json'])fs.copyFileSync(path.join(root,f),path.join(other,f));save(v,[{id:'local',root:'keep-me',why:'personalizado'}]);seed.migrate(v,root);const r=seed.migrate(v,other);assert.equal(r.relocated,321);assert.equal(r.after,322);assert.equal(json(v)[0].root,'keep-me');assert(json(v).slice(1).every(x=>x.root===other))})
 check('biblioteca corrompida intocada',()=>{const v=vault();fs.writeFileSync(v,'bad JSON');assert.throws(()=>seed.migrate(v,root));assert.equal(fs.readFileSync(v,'utf8'),'bad JSON')})
 check('recibo inválido não sobrescrito',()=>{const v=vault();save(v,[{id:'keep'}]);const rec=path.join(path.dirname(v),'learning-seeds-applied.json');save(rec,{schema:'errado'});assert.throws(()=>seed.migrate(v,root));assert.deepEqual(json(v),[{id:'keep'}])})
 check('grafo nativo mescla sem duplicatas e preserva nó anterior',()=>{let before=LG.empty();before.nodes.push({id:'tema:anterior',type:'tema',label:'anterior',count:1,last:1});const g=seed.packagedGraph(root).grafo;const a=LG.merge(before,g);assert.equal(a.novos,25);assert.equal(a.grafo.nodes.length,26);assert.equal(a.grafo.edges.length,23);assert.equal(a.grafo.events.length,2);const b=LG.merge(a.grafo,g);assert.equal(b.novos,0);assert.deepEqual(b.grafo,a.grafo)})
 const copied=()=>{const dest=path.join(tmp,'seed-'+(++counter));fs.mkdirSync(dest);for(const f of ['seed.json','CONHECIMENTOS.md','learning-grafo.json'])fs.copyFileSync(path.join(root,f),path.join(dest,f));return dest}
 check('origem divergente no Markdown impede migração sem tocar dados locais',()=>{const v=vault(),d=copied(),a=json(path.join(d,'seed.json'));save(v,[{id:'keep'}]);a.records[0].sourceLine++;save(path.join(d,'seed.json'),a);assert.throws(()=>seed.migrate(v,d),/divergente/);assert.deepEqual(json(v),[{id:'keep'}]);assert(!fs.existsSync(path.join(path.dirname(v),'learning-seeds-applied.json')))})
 check('linha de evidência duplicada e origem negativa recusadas',()=>{const v=vault(),d=copied(),a=json(path.join(d,'seed.json'));a.records[1].line=a.records[0].line;save(path.join(d,'seed.json'),a);assert.throws(()=>seed.migrate(v,d),/inválido/);a.records[1].line=8;a.records[0].sourceLine=0;save(path.join(d,'seed.json'),a);assert.throws(()=>seed.migrate(v,d),/inválido/);assert(!fs.existsSync(v))})
 check('ID local conflitante não descarta conhecimento nem grava recibo',()=>{const v=vault(),id=json(path.join(root,'seed.json')).records[0].id,old=[{id,why:'local'}];save(v,old);assert.throws(()=>seed.migrate(v,root),/conflita/);assert.deepEqual(json(v),old);assert(!fs.existsSync(path.join(path.dirname(v),'learning-seeds-applied.json')))})
 check('grafo com aresta pendente ou evento repetido recusado',()=>{const d=copied(),f=path.join(d,'learning-grafo.json'),g=json(f);g.edges[0].to='tema:ausente';save(f,g);assert.throws(()=>seed.packagedGraph(d),/Aresta/);const valid=json(path.join(root,'learning-grafo.json'));valid.events.push({...valid.events[0]});save(f,valid);assert.throws(()=>seed.packagedGraph(d),/duplicados/)})
 // Actual native IPC registration, fake Electron and filesystem only inside temporary profile.
 const v=vault(),userData=path.dirname(v),handlers=new Map(),frame={url:'file:///test.html'},wc={mainFrame:frame},win={webContents:wc};
 const orig=Module._load,stub={'./dialogo-ipc.cjs':{},'./oficina.cjs':{},'./foto.cjs':{},'./estudo.cjs':{},'./casos.cjs':{},'./cain-mesas.cjs':{create:()=>({})},'./lab9.cjs':{},'./biblioteca.cjs':{catalog:()=>[{id:'baseline',root:'baseline',name:'baseline'}]},'./project-icon.cjs':{}}
 Module._load=function(id,parent,isMain){if(id==='electron')return {ipcMain:{handle:(k,f)=>handlers.set(k,f)},app:{getPath:()=>userData}};if(Object.hasOwn(stub,id)&&(parent?.filename.endsWith('mesa-ipc.cjs')||parent?.filename.endsWith('grafo-ipc.cjs')))return stub[id];return orig.apply(this,arguments)}
 try{
  require('../src/mesa-ipc.cjs')(win)
  let a=await handlers.get('rip:mesa')({sender:wc,senderFrame:frame},'acervo',{})
  assert.equal(a.length,322);assert.equal(a[0].id,'baseline')
  a=await handlers.get('rip:mesa')({sender:wc,senderFrame:frame},'acervo',{})
  assert.equal(a.length,322)
  assert.equal(json(v).length,322)
  cases.push('IPC nativo acervo no perfil limpo, baseline e 321 seed persistidos')
  require('../src/grafo-ipc.cjs').registerGrafo();
  const gf={url:pathToFileURL(path.resolve(__dirname,'../src/interface/app.html')).href}
  const gg=await handlers.get('rip:grafo-fontes')({sender:{mainFrame:gf},senderFrame:gf})
  assert(gg.fontes.some(x=>x.grafo.nodes.length===25&&x.grafo.edges.length===23))
  cases.push('IPC nativo grafo entrega seed consultivo')
 }finally{Module._load=orig}
 console.log(JSON.stringify({passed:cases.length,cases,seed:321,graph:{nodes:25,edges:23,events:2},physical:false}))
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{
 const resolved=path.resolve(tmp),base=path.resolve(os.tmpdir());if(path.dirname(resolved)===base&&path.basename(resolved).startsWith('rip-seed-test-'))fs.rmSync(resolved,{recursive:true,force:true})
})
