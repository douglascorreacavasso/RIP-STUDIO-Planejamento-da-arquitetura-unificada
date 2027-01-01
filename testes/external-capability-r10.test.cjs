'use strict';
const t=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),p=require('node:path'),os=require('node:os');
const R=require('../src/integracoes/external-capability-r10.cjs');
function fixture(){
 const root=fs.mkdtempSync(p.join(os.tmpdir(),'rip-r10-'));const dir=n=>{const f=p.join(root,n);fs.mkdirSync(f);return f};
 const e=dir('evidence'),i=dir('installed'),profile=dir('profile');
 const write=(r,n,x)=>{const f=p.join(r,n),v=Buffer.from(typeof x==='string'?x:JSON.stringify(x));fs.writeFileSync(f,v);return {relative:n,sha256:R.hash(v)}};
 let scope={projectId:'demo-octoprint',studyId:'synthetic-study',nativeRevision:null,studySha:R.digest('synthetic study'),capability:'mesa3d.independent_usb.completed_job'};
 const job=write(e,'job.txt','SYNTHETIC QA NOT GCODE'),terminal=write(e,'terminal.json',{phase:'controller_completed',printing:false,total:12,confirmed:12,jobSha:job.sha256,nozzleTarget:0,bedTarget:0,error:null});
 const installed=write(i,'provider.txt','synthetic implementation');
 const catalog={policy:'read_only_external_evidence',capability:scope.capability,scope:structuredClone(scope),evidenceRoot:e,installRoot:i,job,terminal,installedFiles:[installed]};
 const observe=R.makeObserver({readScope:()=>scope,approvedCatalog:catalog});const svc=R.createCapabilityService({profile,observer:observe});
 return {root,e,i,profile,catalog,observe,svc,getScope:()=>scope,setScope:x=>scope=x,write,close:()=>fs.rmSync(root,{recursive:true,force:true})};
}
t('verified evidence, native confirmation, one partial receipt, no dispatch or duplicate',async()=>{const f=fixture();try{
 const q=f.svc.preview('demo-octoprint');a.equal(q.capabilityComplete,false);a.equal(q.objectiveComplete,false);
 const cancelled=await f.svc.adopt({projectId:q.projectId,previewId:q.previewId},async()=>false);a.equal(cancelled.state,'cancelled');a.equal(fs.readdirSync(f.profile).length,0);
 let confirmed=0;const adopted=await f.svc.adopt({projectId:q.projectId,previewId:q.previewId},async()=>{confirmed++;return true});a.equal(adopted.capabilityComplete,true);a.equal(adopted.objectiveComplete,false);
 const before=fs.readFileSync(p.join(f.profile,'external-capabilities-rip-v1.json'));const again=await f.svc.adopt({projectId:q.projectId,previewId:q.previewId},async()=>{confirmed++;return true});a.equal(again.state,'same_receipt_no_replay');a.equal(confirmed,1);a.deepEqual(fs.readFileSync(p.join(f.profile,'external-capabilities-rip-v1.json')),before);
 }finally{f.close()}});
t('stale revision, wrong project, changed hashes deny before write',async()=>{const f=fixture();try{
 const q=f.svc.preview('demo-octoprint');a.throws(()=>f.svc.preview('wrong'));f.setScope({...f.getScope(),nativeRevision:1});a.throws(()=>f.observe());f.setScope(f.catalog.scope);
 await a.rejects(()=>f.svc.adopt({projectId:q.projectId,previewId:q.previewId},async()=>{f.setScope({...f.getScope(),nativeRevision:2});return true}));a.equal(fs.readdirSync(f.profile).length,0);
 f.setScope(f.catalog.scope);fs.writeFileSync(p.join(f.i,'provider.txt'),'changed');a.throws(()=>f.observe());
 }finally{f.close()}});
t('partial/incomplete status never proves capability even if catalog pins it',()=>{const f=fixture();try{for(const change of [{confirmed:11},{bedTarget:90},{printing:true},{error:'error'}]){
 const terminal=f.write(f.e,'terminal.json',{phase:'controller_completed',printing:false,total:12,confirmed:12,jobSha:f.catalog.job.sha256,nozzleTarget:0,bedTarget:0,error:null,...change});
 const o=R.makeObserver({readScope:f.getScope,approvedCatalog:{...f.catalog,terminal}});a.throws(o);
 }}finally{f.close()}});
t('malformed receipt and renderer supplied material rejected',async()=>{const f=fixture();try{
 const e=f.observe();a.throws(()=>R.verifyReceipt({...e,objectiveComplete:true}));a.throws(()=>R.verifyReceipt({...e,resultSha:'0'.repeat(64)}));
 let handler;const win={webContents:{mainFrame:{url:'file:///fixture.html'}}},event={sender:win.webContents,senderFrame:win.webContents.mainFrame};
 R.registerExternalCapabilityIPC({ipcMain:{handle:(_,fn)=>handler=fn},window:win,expectedURL:'file:///fixture.html',service:f.svc,confirm:async()=>false});
 const q=await handler(event,'preview',{projectId:'demo-octoprint'});await a.rejects(()=>handler({sender:{},senderFrame:event.senderFrame},'preview',{projectId:q.projectId}));
 await a.rejects(()=>handler(event,'adopt',{projectId:q.projectId,previewId:q.previewId,receipt:e}));await a.rejects(()=>handler(event,'execute',{projectId:q.projectId}));
 }finally{f.close()}});

t('shared wire vector matches BIM canonical receipt',()=>{const v=JSON.parse(fs.readFileSync(p.join(__dirname,'fixtures','r10-external-receipt-synthetic.json'),'utf8'));a.deepEqual(R.verifyReceipt(v),v);a.equal(v.proof.total,12)});
