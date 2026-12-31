'use strict';
// Main-only candidate, isolated. No shell, no network, no target require/import, no live IPC.
const fs=require('node:fs'),P=require('node:path'),C=require('node:crypto'),{createRequire}=require('node:module');
const W=require('./rip-typed-workflow-r2.cjs');
const PIN=Object.freeze({
  "src/estudo.cjs": "5028e8da36eb67f6f5dc4c78140e81a8b96a70aac1d29ced4569a26e3c429776",
  "src/oficina.cjs": "227e40735c8b3d6f70a36e9ad21b346fddc7f3cb8e2cfc43e94c51dabba0fae9",
  "src/core/architecture.js": "60e3f9a06ba1ee3e2163998aa341d90b824748a2d0bca41e616d0f771d7397d0",
  "src/core/ast.js": "53633f0b758c19d5a6ceb096c679402706fba650972a7b0863d7181fd5b24475",
  "src/core/core.js": "ff8d97a297174f1e7de9220f366e8bde1bb63d61ca7d135eccc255ad135d35f2",
  "node_modules/acorn/package.json": "9e422c8225c9cc4c774e9a9392d0ecac7f766b46122ef2db99db0fc4bbedc247",
  "node_modules/acorn/dist/acorn.js": "fdb08546776ec6228b03e8d02b40d4ab3255bae5f401adba7ff5dad927ac5c9c"
});
const hs=b=>C.createHash('sha256').update(b).digest('hex'), hex=/^[a-f0-9]{64}$/, ident=/^[A-Za-z0-9_.:-]{1,128}$/;
const uuid=/^[a-f0-9-]{36}$/;
const ok=(v,m)=>{if(!v)throw Error(m)};
const read=(f)=>JSON.parse(fs.readFileSync(f,'utf8'));
const under=(a,b)=>a===b||(!P.relative(b,a).startsWith('..'+P.sep)&&P.relative(b,a)!=='..'&&!P.isAbsolute(P.relative(b,a)));
function realDir(d){d=P.resolve(d);ok(fs.lstatSync(d).isDirectory()&&!fs.lstatSync(d).isSymbolicLink()&&fs.realpathSync(d)===d,'Diretorio invalido ou nao canonico');return d}
function file(root,rel){ok(typeof rel==='string'&&rel.split('/').every(v=>/^[A-Za-z0-9_.-]+$/.test(v)&&v!=='.'&&v!=='..'),'Caminho invalido');const f=P.resolve(root,...rel.split('/'));ok(under(f,root)&&fs.realpathSync(f)===f&&fs.lstatSync(f).isFile()&&!fs.lstatSync(f).isSymbolicLink(),'Arquivo nao canonico');return f}
function pinNative(root){root=realDir(root);for(const [rel,sha] of Object.entries(PIN))ok(hs(fs.readFileSync(file(root,rel)))===sha,'SHA motor divergente: '+rel);return W.digest(PIN)}
function sourceSnapshot(root,manifestSha){
 root=realDir(root);const raw=fs.readFileSync(file(root,'MANIFEST-GIT-ORIGEM.json'));ok(hs(raw)===manifestSha,'Manifesto de fonte mudou');
 const m=JSON.parse(raw);ok(['player-analysis-source-snapshot/1','rip.source-snapshot/1'].includes(m.schema)&&Array.isArray(m.sources)&&Array.isArray(m.analysis_documents)&&m.sources.length>=1&&m.sources.length<=4000&&m.source_count===m.sources.length,'Manifesto nao autorizado');
 const records=[...m.sources,...m.analysis_documents],known=new Set(),folded=new Set(),max=12*1024*1024;let bytes=0;
 for(const r of records){ok(r.path!=='MANIFEST-GIT-ORIGEM.json'&&!folded.has(r.path?.toLowerCase())&&hex.test(r.sha256)&&Number.isSafeInteger(r.size_bytes)&&r.size_bytes>=0&&r.size_bytes<1e6,'Registro de manifesto invalido');folded.add(r.path.toLowerCase());known.add(r.path);
 const b=fs.readFileSync(file(root,r.path));ok(b.length===r.size_bytes&&hs(b)===r.sha256,'Fonte alterada: '+r.path);bytes+=b.length;ok(bytes<=max,'Recorte acima do limite');
 if(r.git_blob_sha1){ok(/^[a-f0-9]{40}$/.test(r.git_blob_sha1)&&C.createHash('sha1').update(Buffer.concat([Buffer.from('blob '+b.length+'\0'),b])).digest('hex')===r.git_blob_sha1,'Blob alterado');}}
 ok(m.sources.every(r=>typeof r.git_blob_sha1==='string')&&m.sources.reduce((a,r)=>a+r.size_bytes,0)===m.source_bytes,'Inventario de origem divergente');
 known.add('MANIFEST-GIT-ORIGEM.json');
 const todo=[''];let seen=0;
 while(todo.length){const base=todo.pop();for(const e of fs.readdirSync(P.join(root,base),{withFileTypes:true})){const r=base?base+'/'+e.name:e.name;ok(++seen<10000&&!e.isSymbolicLink(),'Link ou excesso');if(e.isDirectory()){ok(fs.realpathSync(P.join(root,r))===P.join(root,r),'Diretorio nao canonico');todo.push(r)}else{ok(e.isFile()&&known.delete(r),'Arquivo fora do recorte: '+r)}}}
 ok(!known.size,'Arquivos ausentes');return {m,root,digest:hs(raw),bytes};
}
function syncDir(dir){let fd;try{fd=fs.openSync(dir,'r');fs.fsyncSync(fd);return true}catch(e){if(process.platform==='win32'&&['EPERM','EACCES','EINVAL','EBADF','EISDIR'].includes(e.code))return false;throw e}finally{if(fd!==undefined)fs.closeSync(fd)}}
function atomicCreate(dir,name,value){
 const dst=P.join(dir,name),tmp=P.join(dir,'.tmp-'+C.randomUUID());let fd;
 try{fd=fs.openSync(tmp,'wx',0o600);fs.writeFileSync(fd,JSON.stringify(value));fs.fsyncSync(fd);fs.closeSync(fd);fd=undefined;
  try{fs.linkSync(tmp,dst)}catch(e){if(e.code==='EEXIST')return false;throw e}
  syncDir(dir);return true;
 }finally{if(fd!==undefined)fs.closeSync(fd);try{fs.unlinkSync(tmp)}catch(e){if(e.code!=='ENOENT')throw e}}
}
function createStore(profileDir){
 profileDir=realDir(profileDir);const dir=P.join(profileDir,'typed-workflow-r2');fs.mkdirSync(dir,{mode:0o700,recursive:true});realDir(dir);
 const folders={};for(const n of ['checkpoints','claims','receipts']){const p=P.join(dir,n);fs.mkdirSync(p,{mode:0o700,recursive:true});folders[n]=realDir(p)}
 const keyName='key.json';if(!fs.existsSync(P.join(dir,keyName)))atomicCreate(dir,keyName,{key:C.randomBytes(32).toString('hex')});
 const key=Buffer.from(read(file(dir,keyName)).key,'hex');ok(key.length===32,'Chave privada invalida');
 const hmac=x=>C.createHmac('sha256',key).update(W.digest(x)).digest('hex');
 function canonical(x){if(x===null||typeof x==='string'||typeof x==='boolean'||Number.isSafeInteger(x))return JSON.stringify(x);if(Array.isArray(x))return '['+x.map(canonical).join(',')+']';ok(x&&typeof x==='object'&&Object.getPrototypeOf(x)===Object.prototype,'Checkpoint JSON invalido');return '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}'}
 function verifyCheckpoint(b){ok(b&&hex.test(b.mac)&&b.checkpoint&&C.timingSafeEqual(Buffer.from(b.mac,'hex'),C.createHmac('sha256',key).update(canonical(b.checkpoint)).digest()),'Checkpoint adulterado no disco');return b}
 function seal(x){return {value:x,mac:hmac(x)}}
 function unseal(x){ok(x&&hex.test(x.mac)&&C.timingSafeEqual(Buffer.from(x.mac,'hex'),Buffer.from(hmac(x.value),'hex')),'Prova adulterada');return x.value}
 function latest(workflowId){ok(uuid.test(workflowId),'Workflow invalido');const names=fs.readdirSync(folders.checkpoints).filter(n=>n.startsWith(workflowId+'-')&&n.endsWith('.json'));if(!names.length)return null;const revs=names.map(n=>{const v=n.slice(workflowId.length+1,-5);ok(/^\d{8}$/.test(v),'Revisao invalida');return Number(v)}).sort((a,b)=>a-b);ok(revs.every((v,i)=>v===i),'Revisoes descontiguas');const revision=revs.at(-1);const b=verifyCheckpoint(read(file(folders.checkpoints,workflowId+'-'+String(revision).padStart(8,'0')+'.json')));ok(b.checkpoint.workflowId===workflowId&&b.checkpoint.revision===revision,'Checkpoint fora do workflow');return b}
 async function compareAndSwap({workflowId,expectedRevision,checkpoint}){const old=latest(workflowId);if((old?.checkpoint.revision??null)!==expectedRevision)return false;verifyCheckpoint(checkpoint);const next=(expectedRevision??-1)+1;ok(checkpoint.checkpoint.workflowId===workflowId&&checkpoint.checkpoint.revision===next&&next<100000000,'Nova revisao invalida');return atomicCreate(folders.checkpoints,workflowId+'-'+String(next).padStart(8,'0')+'.json',checkpoint)}
 function claim(dispatch){ok(uuid.test(dispatch.dispatchId),'Dispatch invalido');return atomicCreate(folders.claims,dispatch.dispatchId+'.json',seal(dispatch))}
 function getClaim(id){ok(uuid.test(id),'Claim invalido');const f=P.join(folders.claims,id+'.json');return fs.existsSync(f)?unseal(read(file(folders.claims,id+'.json'))):null}
 function receipt(id){ok(uuid.test(id),'Recibo invalido');const f=P.join(folders.receipts,id+'.json');return fs.existsSync(f)?unseal(read(file(folders.receipts,id+'.json'))):null}
 function writeReceipt(id,data){ok(uuid.test(id),'Recibo invalido');return atomicCreate(folders.receipts,id+'.json',seal(data))}
 return {key,latest,compareAndSwap,claim,getClaim,receipt,writeReceipt,folder:dir};
}
function roleFor(r){return ['inventory','moduleMap'].includes(r)}
function loadNative(nativeRoot){
 const nativeSha=pinNative(nativeRoot),req=createRequire(P.join(nativeRoot,'src','oficina.cjs'));const acornFile=req.resolve('acorn');ok(acornFile===file(nativeRoot,'node_modules/acorn/dist/acorn.js'),'Parser fora do pin');
 const acorn=req('acorn'),study=require(file(nativeRoot,'src/estudo.cjs')),arch=require(file(nativeRoot,'src/core/architecture.js'));
 ok(typeof study.inspect==='function'&&typeof arch.graph==='function'&&typeof acorn.parse==='function','Capacidade nativa ausente');
 return {nativeSha,study,arch,acorn};
}
function nativeInventory(s,n){
 const observed=n.study.inspect(s.root),own=new Set(s.m.sources.map(x=>x.path));
 ok(Array.isArray(observed.files)&&observed.files.length>0&&new Set(observed.files).size===observed.files.length&&observed.files.every(x=>own.has(x)),'Inventario fora do manifesto');
 const files=observed.files.length;return {kind:'inventory_core_only',observed,sourceCount:s.m.source_count,observedCount:files,excluded:s.m.source_count-files,scope:'estudo.inspect; sem gather8, sem indice de biblioteca, sem IPC ou execucao de fonte'};
}
function nativeMap(s,n){
 const files=s.m.sources.filter(r=>/\.(?:m?js)$/.test(r.path)&&!r.path.split('/').some(v=>v.startsWith('.')||v==='node_modules')).map(r=>({path:r.path,source:fs.readFileSync(file(s.root,r.path),'utf8')}));
 const batches=[],skipped=[];let b=[],chars=0;
 for(const f of files){if(f.source.length>100000){skipped.push(f.path);continue}if(b.length===60||chars+f.source.length>500000){batches.push(b);b=[];chars=0}b.push(f);chars+=f.source.length}if(b.length)batches.push(b);
 ok(batches.length>0,'Sem fonte ESM/JS');
 const results=batches.map(x=>n.arch.graph(x,n.acorn)),nodes=results.flatMap(x=>x.nodes);
 ok(nodes.length===files.length-skipped.length&&new Set(nodes.map(x=>x.path)).size===nodes.length,'Mapa nativo divergente');
 const own=new Set(nodes.map(n=>n.path)),crossBatch=results.flatMap((r,i)=>r.edges.filter(e=>e.status==='ausente'&&own.has(e.expected)).map(e=>({batch:i,from:e.from,expected:e.expected})));
 return {kind:'module_map_core_only',sourceCount:s.m.source_count,eligible:files.length,skipped,results,crossBatch,metrics:{batches:results.length,files:nodes.length,parsed:nodes.filter(x=>x.status==='analisado').length,parseErrors:results.reduce((a,r)=>a+r.metrics.parseErrors,0),edges:results.reduce((a,r)=>a+r.edges.length,0),cycleGroupsWithinBatches:results.reduce((a,r)=>a+r.cycles.length,0)},scope:'core/architecture.graph + acorn; lotes nativos 60/500k; sem CAIN augment, CommonJS, scripts HTML, grafo global ou garantias runtime; ausentes cross-batch assinalados separadamente'};
}
function createHost({profileDir,nativeRoot,sourceRoot,manifestSha,identity}){
 const snap=sourceSnapshot(sourceRoot,manifestSha),nr=realDir(nativeRoot);ok(!under(realDir(profileDir),snap.root)&&!under(snap.root,realDir(profileDir))&&!under(realDir(profileDir),nr)&&!under(nr,realDir(profileDir))&&!under(nr,snap.root)&&!under(snap.root,nr),'Perfil, fonte e motor devem ficar separados');
 const n=loadNative(nr),store=createStore(profileDir);
 ok(identity&&ident.test(identity.projectId)&&ident.test(identity.handoffId)&&typeof identity.objective==='string'&&identity.objective.length&&Array.isArray(identity.referenceIds),'Identidade main-only invalida');
 const scope={projectId:identity.projectId,handoffId:identity.handoffId,objective:identity.objective,rootIdentity:W.digest({root:snap.root}),sourceSha:manifestSha,referenceIds:[...identity.referenceIds],contractSha:null,registeredId:null,documentationProviderId:null},scopeDigest=W.digest(scope);
 const refresh=()=>{ok(pinNative(nr)===n.nativeSha,'Native mudou');return sourceSnapshot(snap.root,manifestSha)};
 const context={
  secret:store.key,compareAndSwap:store.compareAndSwap,
  validateScope:async({scope:s,currentSourceSha})=>{try{return W.digest(s)===scopeDigest&&currentSourceSha===manifestSha&&refresh().digest===manifestSha}catch{return false}},
  resolveBinding:async({scope:s,currentSourceSha,role})=>{if(!roleFor(role)||W.digest(s)!==scopeDigest||currentSourceSha!==manifestSha)return null;refresh();return {id:'native-core-'+role,role,route:W.NATIVE[role].route,nativeSourceSha:n.nativeSha,scopeDigest,sourceSha:manifestSha,confirmedScope:true}},
  verifyReceipt:async({receiptId,dispatch,scope:s})=>{try{
    if(W.digest(s)!==scopeDigest||receiptId!==dispatch.dispatchId)return null;
    const rec=store.receipt(receiptId),claim=store.getClaim(receiptId);if(!rec||!claim||W.digest(claim)!==W.digest(dispatch)||W.digest(rec.observation)!==rec.receipt.evidenceSha)return null;
    if(rec.receipt.nativeSourceSha!==n.nativeSha||rec.receipt.beforeSha!==manifestSha||rec.receipt.afterSha!==manifestSha||refresh().digest!==manifestSha)return null;
    return rec.receipt;
  }catch{return null}}
 };
 const workflow=W.createWorkflow(context);
 async function executeReserved(checkpoint){
  const s=checkpoint.checkpoint,latest=store.latest(s.workflowId);ok(latest&&W.digest(latest)===W.digest(checkpoint),'Checkpoint obsoleto');
  await workflow.view(checkpoint); // authenticates checkpoint
  const a=s.active;ok(a&&roleFor(a.role)&&a.scopeDigest===scopeDigest&&a.sourceSha===manifestSha,'Reserva fora da capacidade nativa');
  const prior=store.receipt(a.dispatchId);if(prior){ok(W.digest(store.getClaim(a.dispatchId))===W.digest(a),'Claim divergente');return {receiptId:a.dispatchId,recovered:true,executed:false}}
  if(!store.claim(a))return {unknown:true,reason:'Claim ja existe e recibo ausente; nao repetir, conciliar primeiro.'};
  const pre=refresh(),observed=a.role==='inventory'?nativeInventory(pre,n):nativeMap(pre,n);
  const post=refresh();ok(pre.digest===post.digest,'Fonte mudou durante observacao');
  const rec={receipt:{receiptId:a.dispatchId,dispatchId:a.dispatchId,scopeDigest,bindingId:a.binding.id,nativeSourceSha:n.nativeSha,kind:W.NATIVE[a.role].kind,outcome:'verified',evidenceSha:W.digest(observed),proofCount:1,nativeConfirmed:false,beforeSha:pre.digest,afterSha:post.digest,nativePlanToken:null,transactionId:null,detail:'Observacao real pelo motor nativo; escopo estatico limitado, sem execucao de fonte.'},observation:observed};
  ok(store.writeReceipt(a.dispatchId,rec),'Recibo ja existente; rever');return {receiptId:a.dispatchId,recovered:false,executed:true};
 }
 return {scope,workflow,executeReserved,latest:id=>{const b=store.latest(id);ok(!b||b.checkpoint.scopeDigest===scopeDigest,'Workflow fora do escopo');return b},readObservation:id=>{const r=store.receipt(id);ok(r&&r.receipt.scopeDigest===scopeDigest&&r.receipt.nativeSourceSha===n.nativeSha&&r.receipt.beforeSha===manifestSha&&W.digest(r.observation)===r.receipt.evidenceSha,'Recibo inexistente ou fora do escopo');return r.observation},profile:store.folder};
}
module.exports={createHost,createStore,pinNative,sourceSnapshot,PIN};