'use strict';
// Shared ONLY by compiled fixture adapters. Not a production provider registry.
const fs=require('node:fs'),p=require('node:path'),C=require('node:crypto');
const TTL=900000;
const sha=b=>C.createHash('sha256').update(b).digest('hex'),hash=v=>sha(JSON.stringify(v)),HEX=/^[a-f0-9]{64}$/;
const ok=(condition,msg)=>{if(!condition)throw Error(msg)};
const exact=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join(',')===[...keys].sort().join(',');
const safeId=x=>typeof x==='string'&&/^fixture-[a-z0-9-]{1,100}$/.test(x);
const safeInt=x=>Number.isSafeInteger(x)&&x>=0;
const canonicalDir=f=>{f=p.resolve(f);const s=fs.lstatSync(f);ok(s.isDirectory()&&!s.isSymbolicLink()&&fs.realpathSync(f)===f,'noncanonical_root');return f};
function pinned(root,PIN){root=canonicalDir(root);return Object.entries(PIN).map(([name,digest])=>{
 let f=root;for(const segment of name.split('/')){f=p.join(f,segment);ok(!fs.lstatSync(f).isSymbolicLink()&&fs.realpathSync(f)===f,'redirected_source')}
 const s=fs.lstatSync(f);ok(s.isFile()&&s.nlink===1&&s.size<=2000000,'invalid_source');
 const b=fs.readFileSync(f);ok(sha(b)===digest,'source_pin_mismatch');return [name,b];
});}
const HOLD=Object.freeze({state:'production_provider_unavailable',providerAvailable:false,executionConfirmed:false,objectiveComplete:false,productionPromotion:false});
function fixtureHost({sourceRoot,profileRoot,secret,now=Date.now,resources=()=>true},spec){
 const {PIN,COMMIT,PROVIDER,operation,checks,run,probeSha,adapterSha}=spec,SOURCE=hash(PIN);
 ok(operation==='observe_logic_fixture'||operation==='observe_geometry_fixture','internal_provider_required');
 // Host creates its own temporary fixture profile; BIM does not pass filesystem paths.
 const profile=canonicalDir(profileRoot);ok(p.basename(profile).startsWith('rip-qa-fixture-'),'fixture_profile_required');
 ok(Buffer.isBuffer(secret)&&secret.length===32&&typeof now==='function'&&typeof resources==='function','fixture_host_required');
 const runnerSha=hash({host:sha(fs.readFileSync(__filename)),adapter:adapterSha}),productionFlags={fixtureOnly:true,production:false,executionConfirmed:false,objectiveComplete:false,productionPromotion:false};
 const mac=v=>C.createHmac('sha256',secret).update(JSON.stringify(v)).digest('hex');
 const unseal=e=>{ok(exact(e,['value','mac'])&&HEX.test(e.mac)&&C.timingSafeEqual(Buffer.from(mac(e.value),'hex'),Buffer.from(e.mac,'hex')),'invalid_fixture_seal');return e.value};
 const seal=value=>({value,mac:mac(value)});
 const files=(id,type)=>p.join(profile,id+'.'+type+'.json');
 function read(file){try{const s=fs.lstatSync(file);ok(s.isFile()&&!s.isSymbolicLink()&&s.nlink===1&&s.size<200000&&fs.realpathSync(file)===file,'noncanonical_evidence');return unseal(JSON.parse(fs.readFileSync(file,'utf8')))}catch(e){if(e.code==='ENOENT')return null;throw e}}
 function create(file,value){let fd;try{fd=fs.openSync(file,'wx',0o600);fs.writeFileSync(fd,JSON.stringify(seal(value)));fs.fsyncSync(fd);return true}catch(e){if(e.code==='EEXIST')return false;throw e}finally{if(fd!==undefined)fs.closeSync(fd)}}
 function checkScope(s){ok(exact(s,['schema','providerId','projectId','requestId','sourceCommit','sourceDigest','reviewReceiptId','fixtureOnly','production'])&&s.schema==='rip.project-qa-scope/1'&&s.providerId===PROVIDER&&safeId(s.projectId)&&safeId(s.requestId)&&s.sourceCommit===COMMIT&&s.sourceDigest===SOURCE&&HEX.test(s.reviewReceiptId)&&s.fixtureOnly===true&&s.production===false,'scope_not_registered');return hash(s)}
 function checkReview(envelope,scope){const r=unseal(envelope);const common=['schema','projectId','requestId','sourceCommit','sourceDigest','reviewOnly','fixtureOnly','production','executionConfirmed','objectiveComplete'];const plain=r.schema==='rip.fixture-source-review/1'&&exact(r,common),bound=r.schema==='rip.fixture-source-review-native-bound/1'&&exact(r,[...common,'nativeReceiptId','nativeScopeDigest','nativeBaseDigest'])&&/^source-patch-[a-f0-9]{64}$/.test(r.nativeReceiptId)&&HEX.test(r.nativeScopeDigest)&&HEX.test(r.nativeBaseDigest);ok((plain||bound)&&r.projectId===scope.projectId&&r.requestId===scope.requestId&&r.sourceCommit===COMMIT&&r.sourceDigest===SOURCE&&r.reviewOnly===true&&r.fixtureOnly===true&&r.production===false&&r.executionConfirmed===false&&r.objectiveComplete===false&&hash(r)===scope.reviewReceiptId,'review_not_bound');return r}
 function checkGrant(envelope,scopeDigest){const g=unseal(envelope);ok(exact(g,['schema','scopeDigest','providerId','operation','allowed','issuedAt','expiresAt','fixtureOnly','production'])&&g.schema==='rip.fixture-qa-grant/1'&&g.scopeDigest===scopeDigest&&g.providerId===PROVIDER&&g.operation===operation&&g.allowed===true&&safeInt(g.issuedAt)&&safeInt(g.expiresAt)&&g.expiresAt-g.issuedAt===TTL&&g.fixtureOnly===true&&g.production===false,'grant_not_bound');return g}
 function verified(scope,reviewEnvelope){
  const digest=checkScope(scope);checkReview(reviewEnvelope,scope);
  pinned(sourceRoot,PIN);const claim=read(files(digest,'claim')),receipt=read(files(digest,'receipt'));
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
  const source=pinned(sourceRoot,PIN);if(resources()!==true)return {state:'waiting_resource',...productionFlags};const claim={scopeDigest:digest,providerId:PROVIDER,grantDigest:hash(g),at:now(),expiresAt:g.expiresAt};
  if(!safeInt(claim.at)||claim.at<g.issuedAt||claim.at>=g.expiresAt)return {state:'grant_expired_or_not_current',...productionFlags};
  if(!create(claimFile,claim))return {state:'claimed_unknown_hold',...productionFlags};
  const hold=()=>({state:'claimed_unknown_hold',...productionFlags});
  const finalize=metrics=>{
   const proofs=checks(metrics),at=now();pinned(sourceRoot,PIN);
   ok(safeInt(at)&&claim.at<=at&&at<=g.expiresAt,'expired_during_fixture');
   const receipt={schema:'rip.fixture-project-qa-receipt/1',providerId:PROVIDER,sourceCommit:COMMIT,sourceDigest:SOURCE,scopeDigest:digest,claimDigest:hash(claim),reviewReceiptId:scope.reviewReceiptId,runnerSha,probeSha,observedArtifactSha:hash(metrics),metrics,proofs,proofCount:Object.values(proofs).filter(Boolean).length,at,...productionFlags};
   ok(create(files(digest,'receipt'),receipt),'concurrent_receipt');return {...verified(scope,review),replayed:false};
  };
  try{const output=run(source,{profile});return output&&typeof output.then==='function'?output.then(finalize).catch(hold):finalize(output)}catch{return hold()}

 }
 return Object.freeze({dispatch,verify:verified});
}
module.exports={fixtureHost,HOLD,TTL,sha,hash};
