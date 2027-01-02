'use strict';
// Explicit cloud-only fixture; not a production RIP binding. No subprocess, target
// CLI, network, dynamic import or host objects in the fixed browser-logic context.
const fs=require('node:fs'),p=require('node:path'),vm=require('node:vm'),C=require('node:crypto');
const PROVIDER='player-go-r30-logic-fixture/1',COMMIT='8079ac2e925fbc28cc08aa99ea8265165a82ff3f',TTL=900000;
const PIN=Object.freeze({
 'PROGRAMA_V1/web/studio-runtime/project_socket.js':'dea48b420463bc468e0f9092429cad86d92e9a043131775986c5b7b1e5e3ca8c',
 'PROGRAMA_V1/web/studio-runtime/geometry.js':'2194e4c6ccfc571ab87b68a27d2c2295547fcbd09cd91849b7e1ed28f75f281c',
 'PROGRAMA_V1/web/studio-runtime/rig.js':'6976868220d671b1999914ab7bb5d34191bf4397e5c5e1d1ca1fd580bdcb4fb4',
 'PROGRAMA_V1/web/studio-runtime/solidity.js':'9456d37baa9747b52aac0c52ce8c0075f42fe827fac33eddaff67573c1dcded6',
 'PROGRAMA_V1/web/studio-runtime/navigation.js':'0fc47ba65b898f4b48238631d93a48430154c173ee49efb09dfbce7e4f40cee6',
 'PROGRAMA_V1/web/studio-runtime/runtime.js':'be3231a2733685c954dac1eddf5756441b337d24457cb824477840628ef58006',
 'PROGRAMA_V1/web/studio-runtime/workspace.js':'7a8863c37c2346878e17232caac69f3838877f397891233cffb876dba2ab3477',
 'PROGRAMA_V1/web/studio-runtime/minigames.js':'a26d830687fb8355ce0394795bcc6197a726a188dbe279da47ef52d4767a1aaf',
 'PROGRAMA_V1/web/studio-runtime/game.js':'241f1065653ee512e991cdfa3bf92e7b1c5bbf245be4ffe1ee9aec2a0293db94',
 'PROGRAMA_V1/web/engines/atlas_go_r30.js':'39be912095b7247abec14ae786e4bf5de21d0babf421dea8855eb7a13910dcde'
});
const sha=b=>C.createHash('sha256').update(b).digest('hex'),hash=v=>sha(JSON.stringify(v)),SOURCE=hash(PIN),HEX=/^[a-f0-9]{64}$/;
const ok=(condition,msg)=>{if(!condition)throw Error(msg)};
const exact=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join(',')===[...keys].sort().join(',');
const safeId=x=>typeof x==='string'&&/^fixture-[a-z0-9-]{1,100}$/.test(x);
const safeInt=x=>Number.isSafeInteger(x)&&x>=0;
const canonicalDir=f=>{f=p.resolve(f);const s=fs.lstatSync(f);ok(s.isDirectory()&&!s.isSymbolicLink()&&fs.realpathSync(f)===f,'noncanonical_root');return f};
function pinned(root){root=canonicalDir(root);return Object.entries(PIN).map(([name,digest])=>{
 let f=root;for(const segment of name.split('/')){f=p.join(f,segment);ok(!fs.lstatSync(f).isSymbolicLink()&&fs.realpathSync(f)===f,'redirected_source')}
 const s=fs.lstatSync(f);ok(s.isFile()&&s.nlink===1&&s.size<300000,'invalid_source');
 const b=fs.readFileSync(f);ok(sha(b)===digest,'source_pin_mismatch');return [name,b.toString('utf8')];
});}
const PROBE=`
(()=>{const A=globalThis.PlayerGoR30;
 const actions=(g,a)=>a.map(x=>g.act(x));const idem=g=>JSON.stringify(A.create(g.view().id,g.save()).view())===JSON.stringify(g.view());
 const go=A.create('pedras'),initial=go.view().board.length;
 const accepted=actions(go,['p:0,1','p:1,1','p:1,0','p:10,10','p:2,1','p:10,11','p:1,2']);
 const cap=go.view(),before=JSON.stringify(go.save()),duplicate=go.act('p:0,1'),invalid=go.act('p:19,0'),unchanged=before===JSON.stringify(go.save());
 go.act('pass');const firstPass=go.view().status;go.act('pass');const done=go.view();
 let replayRejected=false;try{A.create('pedras',{schema:'player.go.r30/1',id:'pedras',actions:['invalid']})}catch{replayRejected=true}
 const garden=A.create('jardim'),interior=garden.act('p:3,3');actions(garden,['p:4,2','p:6,4','p:2,5']);const gardenDone=garden.view();
 const gardenLoss=A.create('jardim');actions(gardenLoss,['p:0,1','p:0,2','p:0,3']);
 const bridge=A.create('pontes'),rock=bridge.act('p:3,3');actions(bridge,['p:1,3','p:2,3','p:2,2','p:3,2','p:4,2','p:4,3','p:5,3']);const bridgeDone=bridge.view();
 let board=Array(25).fill(0);for(const i of [1,5,7])board[i]=1;for(const i of [6,10,12,16])board[i]=2;
 let hist=new Set([A.key(board)]),r=A.place(board,5,11,1,hist);hist.add(A.key(r.board));const ko=A.place(r.board,5,6,2,hist).ok;
 return JSON.stringify({initial,accepted:accepted.filter(Boolean).length,removed:cap.captures[0],centerEmpty:cap.board[20]===0,duplicate,invalid,unchanged,firstPass,final:done.status,winner:done.winner,replayRejected,replayAll:[go,garden,bridge].every(idem),nativeTime:done.nativeTime,gardenSize:gardenDone.n,interior,gardenStatus:gardenDone.status,territory:gardenDone.area.territory[0],gardenLoss:gardenLoss.view().status,bridgeSize:bridgeDone.n,rock,bridgeStatus:bridgeDone.status,energy:bridgeDone.energy,ko});
})()
`;
const checks=m=>({
 board_and_capture:m.initial===361&&m.accepted===7&&m.removed===1&&m.centerEmpty===true,
 invalid_no_mutation:m.duplicate===false&&m.invalid===false&&m.unchanged===true,
 end_and_runtime:m.firstPass==='playing'&&m.final==='complete'&&m.winner===2&&Number.isFinite(m.nativeTime)&&m.nativeTime>0,
 replay:m.replayRejected===true&&m.replayAll===true,
 territory:m.gardenSize===9&&m.interior===false&&m.gardenStatus==='won'&&m.territory===9&&m.gardenLoss==='lost',
 path_energy:m.bridgeSize===7&&m.rock===false&&m.bridgeStatus==='won'&&m.energy===1,
 superko:m.ko===false
});
const HOLD=Object.freeze({state:'production_provider_unavailable',providerAvailable:false,executionConfirmed:false,objectiveComplete:false,productionPromotion:false});
function fixture({sourceRoot,profileRoot,secret,now=Date.now,resources=()=>true}){
 // Host creates its own temporary fixture profile; BIM does not pass filesystem paths.
 const profile=canonicalDir(profileRoot);ok(p.basename(profile).startsWith('rip-qa-fixture-'),'fixture_profile_required');
 ok(Buffer.isBuffer(secret)&&secret.length===32&&typeof now==='function'&&typeof resources==='function','fixture_host_required');
 const runnerSha=sha(fs.readFileSync(__filename)),probeSha=sha(PROBE),productionFlags={fixtureOnly:true,production:false,executionConfirmed:false,objectiveComplete:false,productionPromotion:false};
 const mac=v=>C.createHmac('sha256',secret).update(JSON.stringify(v)).digest('hex');
 const unseal=e=>{ok(exact(e,['value','mac'])&&HEX.test(e.mac)&&C.timingSafeEqual(Buffer.from(mac(e.value),'hex'),Buffer.from(e.mac,'hex')),'invalid_fixture_seal');return e.value};
 const seal=value=>({value,mac:mac(value)});
 const files=(id,type)=>p.join(profile,id+'.'+type+'.json');
 function read(file){try{const s=fs.lstatSync(file);ok(s.isFile()&&!s.isSymbolicLink()&&s.nlink===1&&s.size<200000&&fs.realpathSync(file)===file,'noncanonical_evidence');return unseal(JSON.parse(fs.readFileSync(file,'utf8')))}catch(e){if(e.code==='ENOENT')return null;throw e}}
 function create(file,value){let fd;try{fd=fs.openSync(file,'wx',0o600);fs.writeFileSync(fd,JSON.stringify(seal(value)));fs.fsyncSync(fd);return true}catch(e){if(e.code==='EEXIST')return false;throw e}finally{if(fd!==undefined)fs.closeSync(fd)}}
 function checkScope(s){ok(exact(s,['schema','providerId','projectId','requestId','sourceCommit','sourceDigest','reviewReceiptId','fixtureOnly','production'])&&s.schema==='rip.project-qa-scope/1'&&s.providerId===PROVIDER&&safeId(s.projectId)&&safeId(s.requestId)&&s.sourceCommit===COMMIT&&s.sourceDigest===SOURCE&&HEX.test(s.reviewReceiptId)&&s.fixtureOnly===true&&s.production===false,'scope_not_registered');return hash(s)}
 function checkReview(envelope,scope){const r=unseal(envelope);ok(exact(r,['schema','projectId','requestId','sourceCommit','sourceDigest','reviewOnly','fixtureOnly','production','executionConfirmed','objectiveComplete'])&&r.schema==='rip.fixture-source-review/1'&&r.projectId===scope.projectId&&r.requestId===scope.requestId&&r.sourceCommit===COMMIT&&r.sourceDigest===SOURCE&&r.reviewOnly===true&&r.fixtureOnly===true&&r.production===false&&r.executionConfirmed===false&&r.objectiveComplete===false&&hash(r)===scope.reviewReceiptId,'review_not_bound');return r}
 function checkGrant(envelope,scopeDigest){const g=unseal(envelope);ok(exact(g,['schema','scopeDigest','providerId','operation','allowed','issuedAt','expiresAt','fixtureOnly','production'])&&g.schema==='rip.fixture-qa-grant/1'&&g.scopeDigest===scopeDigest&&g.providerId===PROVIDER&&g.operation==='observe_logic_fixture'&&g.allowed===true&&safeInt(g.issuedAt)&&safeInt(g.expiresAt)&&g.expiresAt-g.issuedAt===TTL&&g.fixtureOnly===true&&g.production===false,'grant_not_bound');return g}
 function verified(scope,reviewEnvelope){
  const digest=checkScope(scope);checkReview(reviewEnvelope,scope);
  pinned(sourceRoot);const claim=read(files(digest,'claim')),receipt=read(files(digest,'receipt'));
  if(!receipt)return null;
  ok(claim&&claim.scopeDigest===digest&&claim.providerId===PROVIDER&&receipt.schema==='rip.fixture-project-qa-receipt/1'&&receipt.scopeDigest===digest&&receipt.claimDigest===hash(claim)&&receipt.reviewReceiptId===scope.reviewReceiptId&&receipt.runnerSha===runnerSha&&receipt.probeSha===probeSha&&receipt.sourceDigest===SOURCE&&receipt.sourceCommit===COMMIT&&receipt.providerId===PROVIDER&&receipt.fixtureOnly===true&&receipt.production===false&&receipt.executionConfirmed===false&&receipt.objectiveComplete===false&&receipt.productionPromotion===false&&safeInt(receipt.at)&&claim.at<=receipt.at&&receipt.at<=claim.expiresAt&&receipt.observedArtifactSha===hash(receipt.metrics),'receipt_not_bound');
  const proof=checks(receipt.metrics);ok(hash(proof)===hash(receipt.proofs)&&receipt.proofCount===Object.values(proof).filter(Boolean).length,'receipt_metrics_inconsistent');
  return {state:receipt.proofCount===Object.keys(proof).length?'fixture_observation_pass':'fixture_observation_failed',receiptId:hash(receipt),receipt,...productionFlags};
 }
 function dispatch(request){
  ok(exact(request,['scope','review','grant']),'invalid_typed_request');const {scope,review,grant}=request;
  const digest=checkScope(scope);checkReview(review,scope);const g=checkGrant(grant,digest);const existing=verified(scope,review);if(existing)return {...existing,replayed:false};
  const claimFile=files(digest,'claim');if(read(claimFile))return {state:'claimed_unknown_hold',...productionFlags};
  const stamp=now();if(!safeInt(stamp)||stamp<g.issuedAt||stamp>=g.expiresAt)return {state:'grant_expired_or_not_current',...productionFlags};
  if(resources()!==true)return {state:'waiting_resource',...productionFlags};
  const source=pinned(sourceRoot);if(resources()!==true)return {state:'waiting_resource',...productionFlags};const claim={scopeDigest:digest,providerId:PROVIDER,grantDigest:hash(g),at:now(),expiresAt:g.expiresAt};
  if(!safeInt(claim.at)||claim.at<g.issuedAt||claim.at>=g.expiresAt)return {state:'grant_expired_or_not_current',...productionFlags};
  if(!create(claimFile,claim))return {state:'claimed_unknown_hold',...productionFlags};
  try{
   // Only pinned first-party browser scripts and the fixed probe; no host require,
   // process, filesystem, network, caller code, or arbitrary commands in context.
   const context=vm.createContext(Object.create(null),{codeGeneration:{strings:false,wasm:false}});
   for(const [name,src] of source)new vm.Script(src,{filename:p.basename(name)}).runInContext(context,{timeout:1500});
   const metrics=JSON.parse(new vm.Script(PROBE,{filename:'fixed-go-probe.js'}).runInContext(context,{timeout:5000}));
   const proofs=checks(metrics),at=now();pinned(sourceRoot);
   ok(safeInt(at)&&claim.at<=at&&at<=g.expiresAt,'expired_during_fixture');
   const receipt={schema:'rip.fixture-project-qa-receipt/1',providerId:PROVIDER,sourceCommit:COMMIT,sourceDigest:SOURCE,scopeDigest:digest,claimDigest:hash(claim),reviewReceiptId:scope.reviewReceiptId,runnerSha,probeSha,observedArtifactSha:hash(metrics),metrics,proofs,proofCount:Object.values(proofs).filter(Boolean).length,at,...productionFlags};
   ok(create(files(digest,'receipt'),receipt),'concurrent_receipt');return {...verified(scope,review),replayed:false};
  }catch(e){return {state:'claimed_unknown_hold',...productionFlags}}
 }
 return Object.freeze({dispatch,verify:verified});
}
module.exports={fixture,PIN,SOURCE,COMMIT,PROVIDER,TTL,HOLD};
