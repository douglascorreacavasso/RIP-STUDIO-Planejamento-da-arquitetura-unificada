'use strict';
/* Native-main boundary for historical external work. No procedure dispatch is exposed. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const stable=v=>Array.isArray(v)?'['+v.map(stable).join(',')+']':v&&typeof v==='object'?'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+stable(v[k])).join(',')+'}':JSON.stringify(v);
const digest=v=>hash(Buffer.from(stable(v)));
const demand=(v,m)=>{if(!v)throw Error(m)};
const isHash=v=>typeof v==='string'&&/^[0-9a-f]{64}$/.test(v);
const isId=v=>typeof v==='string'&&/^[a-zA-Z0-9:_-]{1,128}$/.test(v);
const equal=(a,b)=>stable(a)===stable(b);
const resolveDir=p=>{const r=path.resolve(p),s=fs.lstatSync(r);demand(s.isDirectory()&&!s.isSymbolicLink()&&fs.realpathSync(r)===r,'noncanonical root');return r};
function exactFile(root,relative,pin){
 demand(typeof relative==='string'&&!relative.includes('\\')&&!relative.includes(':')&&relative.split('/').every(x=>x&&x!=='.'&&x!=='..')&&isHash(pin),'invalid approved file');
 const r=resolveDir(root),f=path.join(r,...relative.split('/')),s=fs.lstatSync(f);
 demand(s.isFile()&&!s.isSymbolicLink()&&fs.realpathSync(f)===f&&s.size<=8e6,'unsafe evidence');
 const b=fs.readFileSync(f);demand(hash(b)===pin,'evidence changed');return b;
}
function verifyScope(s){demand(s&&isId(s.projectId)&&isId(s.studyId)&&s.capability==='mesa3d.independent_usb.completed_job'&&isHash(s.studySha)&&(s.nativeRevision===null||Number.isSafeInteger(s.nativeRevision)&&s.nativeRevision>=0),'scope invalid');return s}
function makeObserver({readScope,approvedCatalog}){
 // approvedCatalog is injected by a trusted main-process provider registry, never renderer data.
 demand(typeof readScope==='function'&&approvedCatalog?.policy==='read_only_external_evidence'&&approvedCatalog.capability==='mesa3d.independent_usb.completed_job','unreviewed provider');
 const c=structuredClone(approvedCatalog);
 demand(Array.isArray(c.installedFiles)&&c.installedFiles.length>0&&c.installedFiles.length<=50,'invalid manifest');
 demand(new Set(c.installedFiles.map(f=>f.relative)).size===c.installedFiles.length,'duplicate manifest file');
 return function observe(){
  const scope=structuredClone(verifyScope(readScope()));demand(scope.capability===c.capability&&equal(scope,c.scope),'current objective scope changed');
  const terminal=JSON.parse(exactFile(c.evidenceRoot,c.terminal.relative,c.terminal.sha256));
  exactFile(c.evidenceRoot,c.job.relative,c.job.sha256);
  demand(terminal.phase==='controller_completed'&&terminal.printing===false&&Number.isInteger(terminal.total)&&terminal.total>0&&terminal.confirmed===terminal.total&&terminal.jobSha===c.job.sha256&&terminal.nozzleTarget===0&&terminal.bedTarget===0&&terminal.error===null,'external completion not verified');
  const installed=c.installedFiles.map(f=>{exactFile(c.installRoot,f.relative,f.sha256);return f.sha256});
  demand(equal(scope,verifyScope(readScope())),'scope changed during read');
  exactFile(c.evidenceRoot,c.terminal.relative,c.terminal.sha256);for(const f of c.installedFiles)exactFile(c.installRoot,f.relative,f.sha256);
  const proof={terminalSha:c.terminal.sha256,jobSha:c.job.sha256,confirmed:terminal.confirmed,total:terminal.total,thermalTargetsZero:true,installedHashes:installed};
  const basis={schema:'rip.external-evidence-reconciliation/10',scope,scopeDigest:digest(scope),proof,result:'capability_observed_verified',objectiveComplete:false,executionConfirmed:false,productionDispatches:0,authorityCreated:false};
  return {...basis,reconciliationId:digest([scope,proof]),resultSha:digest(basis)};
 };
}
function verifyReceipt(e){
 demand(e?.schema==='rip.external-evidence-reconciliation/10'&&e.result==='capability_observed_verified'&&e.objectiveComplete===false&&e.executionConfirmed===false&&e.productionDispatches===0&&e.authorityCreated===false,'invalid receipt');
 verifyScope(e.scope);demand(e.scope.capability==='mesa3d.independent_usb.completed_job'&&e.scopeDigest===digest(e.scope)&&e.reconciliationId===digest([e.scope,e.proof])&&e.resultSha===digest(Object.fromEntries(Object.entries(e).filter(([k])=>!['reconciliationId','resultSha'].includes(k)))),'receipt digest mismatch');
 demand(isHash(e.proof.terminalSha)&&isHash(e.proof.jobSha)&&e.proof.total>0&&e.proof.confirmed===e.proof.total&&e.proof.thermalTargetsZero===true&&e.proof.installedHashes.length>0&&e.proof.installedHashes.every(isHash),'receipt incomplete');return e;
}
function createCapabilityService({profile,observer}){
 const dir=resolveDir(profile),f=path.join(dir,'external-capabilities-rip-v1.json'),lk=f+'.lock';
 demand(typeof observer==='function','native observer required');
 function ledger(){
  if(!fs.existsSync(f))return {schema:'rip.external-capability-ledger/1',records:{}};
  const s=fs.lstatSync(f);demand(s.isFile()&&!s.isSymbolicLink()&&fs.realpathSync(f)===f&&s.size<2e6,'unsafe ledger');
  const x=JSON.parse(fs.readFileSync(f));demand(x.schema==='rip.external-capability-ledger/1'&&x.records&&typeof x.records==='object'&&!Array.isArray(x.records),'invalid ledger');return x;
 }
 function preview(projectId){
  const e=verifyReceipt(observer());demand(e.scope.projectId===projectId,'wrong project');
  const key=digest([e.scope.projectId,e.scope.studyId,e.scope.nativeRevision,e.scope.capability]);
  const existing=ledger().records[key];
  if(existing)demand(existing.reconciliationId===e.reconciliationId&&existing.resultSha===e.resultSha&&existing.capabilityComplete===true&&existing.objectiveComplete===false&&existing.authorityCreated===false&&existing.productionDispatches===0,'previous evidence differs, review');
  return {projectId,scope:e.scope,previewId:digest([key,e.resultSha,e.scopeDigest]),capability:e.scope.capability,phase:existing?'registered':'available',capabilityComplete:!!existing,objectiveComplete:false,executionConfirmed:false,otherParityVerified:false,receiptId:existing?.receiptId||null,evidenceId:e.reconciliationId,total:e.proof.total};
 }
 async function adopt({projectId,previewId},confirm){
  const before=preview(projectId);demand(before.previewId===previewId,'stale preview');
  if(before.capabilityComplete)return {...before,state:'same_receipt_no_replay'};
  demand(typeof confirm==='function','native confirmation required');
  if(await confirm(before)!==true)return {...before,state:'cancelled'};
  const fd=fs.openSync(lk,'wx');
  try{
   const fresh=preview(projectId);demand(fresh.previewId===previewId,'scope changed during confirmation');
   if(fresh.capabilityComplete)return {...fresh,state:'same_receipt_no_replay'};
   const e=verifyReceipt(observer());demand(e.scope.projectId===projectId&&e.reconciliationId===fresh.evidenceId&&digest([digest([e.scope.projectId,e.scope.studyId,e.scope.nativeRevision,e.scope.capability]),e.resultSha,e.scopeDigest])===previewId,'provider receipt changed');
   const x=ledger(),key=digest([e.scope.projectId,e.scope.studyId,e.scope.nativeRevision,e.scope.capability]);
   demand(!x.records[key],'concurrent ledger change');
   const record={receiptId:'external-'+digest([key,e.reconciliationId]),scope:e.scope,scopeDigest:e.scopeDigest,reconciliationId:e.reconciliationId,resultSha:e.resultSha,capabilityComplete:true,objectiveComplete:false,executionConfirmed:false,productionDispatches:0,authorityCreated:false};
   x.records[key]=record;const tmp=f+'.'+crypto.randomUUID()+'.tmp';fs.writeFileSync(tmp,stable(x),{flag:'wx'});fs.renameSync(tmp,f);demand(equal(ledger().records[key],record),'receipt commit failed');
   return {...preview(projectId),state:'registered_capability_only'};
  }finally{fs.closeSync(fd);fs.unlinkSync(lk)}
 }
 return {preview,adopt};
}
function registerExternalCapabilityIPC({ipcMain,window,expectedURL,service,confirm}){
 demand(typeof expectedURL==='string'&&expectedURL.startsWith('file:')&&typeof confirm==='function','native host required');
 ipcMain.handle('rip:external-capability-r10',async(e,method,data)=>{
  demand(e.sender===window.webContents&&e.senderFrame===window.webContents.mainFrame&&e.senderFrame.url.split('#')[0]===expectedURL,'invalid renderer');
  demand(data&&isId(data.projectId),'project required');
  if(method==='preview'&&Object.keys(data).sort().join(',')==='projectId')return service.preview(data.projectId);
  if(method==='adopt'&&Object.keys(data).sort().join(',')==='previewId,projectId'&&isHash(data.previewId))return service.adopt(data,confirm);
  throw Error('unsupported external capability request');
 });
}
module.exports={makeObserver,verifyReceipt,createCapabilityService,registerExternalCapabilityIPC,digest,stable,hash};
