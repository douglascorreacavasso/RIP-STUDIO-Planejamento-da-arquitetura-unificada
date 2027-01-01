'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),p=require('node:path'),os=require('node:os'),crypto=require('node:crypto'),{spawnSync}=require('node:child_process'),Module=require('node:module');
const dir=p.resolve(__dirname,'..'),sha=b=>crypto.createHash('sha256').update(b).digest('hex'),hash=v=>sha(JSON.stringify(v));
let f=null,held=false;const load=Module._load;
Module._load=function(r,parent,isMain){
 if(parent?.filename?.startsWith(dir)){
  if(r==='./rip-source-patch-policies.json')return {schema:'rip.source-patch-policies/1',get policies(){return f?[f.policy]:[]}};
  if(r==='./rip-objective-queue.cjs')return {MAX_BYTES:2e6,normalize:q=>q};
  if(r==='./rip-relocation-fence.cjs')return {status:()=>({pending:0}),relocation:()=>{assert.equal(held,false);held=true;return ()=>{held=false}}};
  if(r==='./mesas/fila.cjs')return {estado:()=>({rodando:[],espera:[]})};
 }
 return load.apply(this,arguments);
};
const P=require(p.join(dir,'rip-source-patch-review.cjs')),B=require(p.join(dir,'rip-bim-source-patch-bridge.cjs'));
function write(f,b){fs.mkdirSync(p.dirname(f),{recursive:true});fs.writeFileSync(f,typeof b==='string'||Buffer.isBuffer(b)?b:JSON.stringify(b))}
function make(t){
 const tmp=spawnSync('python',['-B','-c',"import tempfile,pathlib; print(pathlib.Path(tempfile.mkdtemp(prefix='rip-review-fixture-')).resolve())"],{encoding:'utf8'});assert.equal(tmp.status,0,tmp.stderr);const base=tmp.stdout.trim(),profile=p.join(base,'rip'),stage=p.join(base,'stage'),root=p.join(base,'fixture'),nativeDir=p.join(base,'native');
 for(const d of [profile,stage,root,nativeDir])fs.mkdirSync(d);
 const id='local-'+sha(root.toLowerCase()),requestId='synthetic-request',old=Buffer.from('/* fixture base */'),next=Buffer.from('/* fixture next */'),extra=Buffer.from('/* fixture extra */'),dep=Buffer.from('/* fixture dep */');
 write(p.join(root,'src/base.js'),old);write(p.join(root,'src/dep.js'),dep);
 const manifest=Buffer.from('{"fixture":true}'),entries={'src/base.js':next,'src/new/extra.js':extra,'MANIFEST.json':manifest},zip=p.join(base,'candidate.zip');
 const py=spawnSync('python',['-B','-c',"import json,sys,zipfile,base64; d=json.loads(sys.stdin.read()); z=zipfile.ZipFile(sys.argv[1],'x',zipfile.ZIP_DEFLATED); [z.writestr(k,base64.b64decode(v)) for k,v in d.items()];z.close()",zip],{input:JSON.stringify(Object.fromEntries(Object.entries(entries).map(([k,v])=>[k,v.toString('base64')]))),encoding:'utf8'});assert.equal(py.status,0,py.stderr);
 const b=fs.readFileSync(zip),policy={schema:'rip.source-patch-policy/1',projectId:id,rootName:'fixture',label:'Synthetic only',packageSha:sha(b),packageBytes:b.length,manifestSha:sha(manifest),files:[{path:'src/base.js',action:'replace',before_sha256:sha(old),after_sha256:sha(next),bytes:next.length},{path:'src/new/extra.js',action:'add',before_sha256:null,after_sha256:sha(extra),bytes:extra.length}],dependencies:{'src/dep.js':sha(dep)},absentDirectories:['src/new'],archiveEntries:Object.entries(entries).map(([path,b])=>({path,bytes:b.length,sha256:sha(b)})),evidenceRefs:[],holds:['Synthetic only']};
 const policyFile=p.join(nativeDir,'rip-source-patch-policies.json');write(policyFile,{schema:'rip.source-patch-policies/1',policies:[policy]});
 const event={root,op:'Projeto aberto',at:1};write(p.join(profile,'oficina.json'),[event]);const s={requestId,route:'improve',phase:'prepared',text:'Review synthetic fixture'},q={schema:'rip.project-dialogue/1',projectId:id,revision:1,selectedId:requestId,pending:s,objectives:[s]};const qf=p.join(profile,'project-dialogue-v1',sha(id)+'.json');write(qf,q);
 write(p.join(stage,'status.json'),{schema:'bim-motriz-supervisor/1',enabled:true,updated:Date.now()/1000});
 const obs=()=>({schema:'rip.native-supervision-observation/11',verifiedNativeObservation:true,dispatches:0,authorityCreated:false,objectives:{Fixture:{id,registered:true,authority:'none_currently_verified',dialogueSha:sha(fs.readFileSync(qf)),registration:{eventSha:hash(event)}}}});
 const propose=()=>{assert.ok(process.env.BIM_BRIDGE_FILE,'CI must pin peer BIM source');const r=spawnSync('python',['-B','-c',"import sys,json,importlib.util,pathlib; s=importlib.util.spec_from_file_location('bridge',sys.argv[1]); m=importlib.util.module_from_spec(s);s.loader.exec_module(m); print(json.dumps(m.cycle(pathlib.Path(sys.argv[2]),pathlib.Path(sys.argv[3]),pathlib.Path(sys.argv[4]),json.loads(sys.stdin.read()),sys.argv[5])))",p.resolve(process.env.BIM_BRIDGE_FILE),stage,profile,nativeDir,sha(fs.readFileSync(policyFile))],{input:JSON.stringify(obs()),encoding:'utf8'});assert.equal(r.status,0,r.stderr);return JSON.parse(r.stdout).proposals[0]};
 f={base,profile,stage,root,id,zip,policy,qf,q,propose,modal:0,response:1,clockOffset:0};
 const native={resolveRegisteredProject:async()=>({id,root,local:true}),relocationAuthority:()=>({active:[],bindings:[]})},dialog={showOpenDialog:async()=>({canceled:false,filePaths:[zip]})},perguntar=async(_win,o)=>{assert.equal(o.defaultId,0);assert.equal(o.cancelId,0);f.modal++;return {response:f.response}};
 const bridge=B.makeBridge({profile,stage,native,dialog,perguntar,win:{},now:()=>Date.now()+f.clockOffset});
 f.bridge=bridge;f.grant=()=>bridge.issue(id,true);f.receipt=p.join(profile,'source-patch-review-v1.json');
 t.after(()=>{fs.rmSync(base,{recursive:true,force:true});f=null;held=false});return f;
}
test('public default denies any project without host policy',()=>assert.equal(P.policyFor('local-'+'a'.repeat(64)),null));
test('BIM proposal never dispatches without grant; explicit native modal grant -> review -> independent BIM receipt',async t=>{const x=make(t);assert.equal(x.propose().state,'awaiting_review_grant');assert.deepEqual(await x.bridge.tick(),[]);assert.equal(fs.existsSync(x.receipt),false);assert.equal((await x.grant()).state,'review_grant_authorized');assert.equal(x.modal,1);assert.equal((await x.bridge.tick())[0].state,'review_receipt_registered');const r=x.propose();assert.equal(r.state,'native_review_receipt_verified');assert.equal(r.criteriaAccepted,0);assert.equal(r.executionConfirmed,false);assert.equal(r.objectiveComplete,false);assert.deepEqual(await x.bridge.tick(),[]);assert.equal(x.modal,1);assert.equal(JSON.parse(fs.readFileSync(x.receipt)).receipts.length,1);assert.equal(fs.existsSync(p.join(x.root,'src/new')),false)});
test('revoke and expiry are terminal',async t=>{const x=make(t);x.propose();await x.grant();assert.equal(x.bridge.revoke(x.id,true).state,'revoked');assert.deepEqual(await x.bridge.tick(),[]);await x.grant();x.clockOffset+=B.TTL+1;assert.equal((await x.bridge.tick())[0].state,'stale_no_dispatch');assert.equal(fs.existsSync(x.receipt),false)});
test('cancel and source drift block review',async t=>{const x=make(t);x.propose();x.response=0;assert.equal((await x.grant()).state,'cancelled');assert.deepEqual(await x.bridge.tick(),[]);x.response=1;await x.grant();fs.appendFileSync(p.join(x.root,'src/base.js'),'changed');assert.equal((await x.bridge.tick())[0].state,'review_failed_no_replay');assert.equal(fs.existsSync(x.receipt),false)});
test('changed dialogue invalidates prior authorization',async t=>{const x=make(t);x.propose();await x.grant();x.q.revision++;write(x.qf,x.q);assert.equal((await x.bridge.tick())[0].state,'stale_no_dispatch');assert.equal(fs.existsSync(x.receipt),false)});
test('ZIP and path scope verified',t=>{const x=make(t);assert.equal(P.verifyArchive(x.zip,x.policy).files.length,2);for(const n of ['../x.js','DADOS/x.js','private/x.js','data.json'])assert.throws(()=>P.safeRel(n));fs.appendFileSync(x.zip,'tamper');assert.throws(()=>P.verifyArchive(x.zip,x.policy))});
test('independent verifier refuses altered grant ledger',async t=>{const x=make(t);x.propose();await x.grant();await x.bridge.tick();const g=p.join(x.profile,'source-patch-review-grants-v1.json'),v=JSON.parse(fs.readFileSync(g));v.events.pop();write(g,v);assert.equal(x.propose().state,'receipt_unverified_replan')});
