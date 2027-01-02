'use strict';
// Fixture-only transition: an independently verified native review must match
// exact candidate sources; the review never grants QA or production execution.
const p=require('node:path'),C=require('node:crypto');
const B=require('../bim-rip-source-patch-bridge/rip-bim-source-patch-bridge.cjs');
const player=require('../project-qa-player-r1/player-qa-fixture.cjs'),robo=require('../project-qa-player-r1/robo-qa-fixture.cjs');
const {sha,hash,HOLD}=require('../project-qa-player-r1/fixture-host.cjs');
const REG=Object.freeze({[player.PROVIDER]:player,[robo.PROVIDER]:robo});
const flags=Object.freeze({fixtureOnly:true,production:false,executionConfirmed:false,objectiveComplete:false,productionPromotion:false});
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===[...keys].sort().join(',');
const ok=(x,m)=>{if(!x)throw Error(m)};
function manifest(provider){const Q=REG[provider];ok(Q,'provider_unregistered');return {schema:'rip.fixture-qa-candidate-manifest/1',providerId:Q.PROVIDER,sourceCommit:Q.COMMIT,sourceDigest:Q.SOURCE,pins:Q.PIN}}
function makeFixtureStage({profile,stage,native,zip,qaProfile,qaSecret,peerRoots,resources=()=>true,now=Date.now}){
 // This integration has no production constructor or native IPC. Only the
 // disposable original review fixture profile convention is admissible.
 ok(p.basename(profile)==='rip'&&p.basename(p.dirname(profile)).startsWith('rip-review-fixture-')&&p.basename(stage)==='stage'&&p.dirname(stage)===p.dirname(profile)&&p.basename(qaProfile).startsWith('rip-qa-fixture-'),'fixture_profile_required');
 ok(Buffer.isBuffer(qaSecret)&&qaSecret.length===32&&native&&typeof resources==='function','fixture_host_required');
 const seal=value=>({value,mac:C.createHmac('sha256',qaSecret).update(JSON.stringify(value)).digest('hex')});
 async function prepare(intent){
  ok(exact(intent,['schema','projectId','requestId','providerId','sourceCommit','sourceDigest','nativeReceiptId','nativeScopeDigest','nativeBaseDigest',...Object.keys(flags)])&&intent.schema==='bim.fixture-qa-intent/1'&&Object.entries(flags).every(([k,v])=>intent[k]===v),'invalid_typed_intent');
  const Q=REG[intent.providerId];ok(Q&&intent.sourceCommit===Q.COMMIT&&intent.sourceDigest===Q.SOURCE&&typeof peerRoots[Q.PROVIDER]==='string','provider_not_registered');
  const review=await B.inspectCommitted({profile,stage,native,id:intent.projectId,zip});
  ok(review.scope.projectId===intent.projectId&&review.scope.requestId===intent.requestId&&review.receiptId===intent.nativeReceiptId&&review.proposalDigest===intent.nativeScopeDigest&&review.record.baseDigest===intent.nativeBaseDigest,'native_bim_receipt_mismatch');
  // The full reviewed candidate source/dependency closure must match the
  // compiled provider's immutable pins, including the exact binary dependency.
  const policy=review.policy,pins=Object.fromEntries([...policy.files.map(x=>[x.path,x.after_sha256]),...Object.entries(policy.dependencies)]);
  ok(Object.keys(pins).length===Object.keys(Q.PIN).length&&Object.entries(Q.PIN).every(([k,v])=>pins[k]===v)&&policy.manifestSha===sha(JSON.stringify(manifest(Q.PROVIDER))),'reviewed_manifest_not_provider_source');
  const projectId='fixture-project-'+sha(intent.projectId).slice(0,32),requestId='fixture-request-'+hash([intent.projectId,intent.requestId,intent.nativeReceiptId]).slice(0,32);
  const r={schema:'rip.fixture-source-review-native-bound/1',projectId,requestId,sourceCommit:Q.COMMIT,sourceDigest:Q.SOURCE,reviewOnly:true,fixtureOnly:true,production:false,executionConfirmed:false,objectiveComplete:false,nativeReceiptId:review.receiptId,nativeScopeDigest:review.proposalDigest,nativeBaseDigest:review.record.baseDigest};
  const scope={schema:'rip.project-qa-scope/1',providerId:Q.PROVIDER,projectId,requestId,sourceCommit:Q.COMMIT,sourceDigest:Q.SOURCE,reviewReceiptId:hash(r),fixtureOnly:true,production:false};
  return {state:'awaiting_separate_fixture_qa_grant',scope,review:seal(r),nativeReceiptId:review.receiptId,...flags};
 }
 async function dispatch(request){
  ok(exact(request,['intent','grant']),'invalid_typed_request');const admitted=await prepare(request.intent);
  const Q=REG[admitted.scope.providerId],host=Q.fixture({sourceRoot:peerRoots[Q.PROVIDER],profileRoot:qaProfile,secret:qaSecret,resources,now});
  // The grant must come from a separate trusted fixture authority; this
  // transition does not issue or renew it, even when native review is valid.
  const outcome=await host.dispatch({scope:admitted.scope,review:admitted.review,grant:request.grant});
  // A completed fixture remains authentic evidence of the pinned peer, but
  // may not be correlated to a native objective that changed while testing.
  if(outcome?.receipt){
   try{const fresh=await prepare(request.intent);ok(hash(fresh.scope)===hash(admitted.scope),'native_scope_changed')}
   catch{return {state:'native_review_changed_after_fixture_hold',receiptVerified:false,...flags}}
  }
  return outcome;
 }
 return Object.freeze({prepare,dispatch});
}
module.exports={makeFixtureStage,manifest,HOLD};
