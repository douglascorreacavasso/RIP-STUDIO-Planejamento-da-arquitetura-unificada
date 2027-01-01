'use strict';
/* Main-process contract candidate. Inputs are metadata, never executable source, paths or grants.
   Verifier must be an independent trusted adapter. This module has no IO or dispatch. */
const {digest}=require('./external-capability-r10.cjs');
const ID=/^[A-Za-z0-9:_-]{1,128}$/, SHA=/^[a-f0-9]{64}$/;
const isId=v=>typeof v==='string'&&ID.test(v);
const isHash=v=>typeof v==='string'&&SHA.test(v);
const insist=(v,m)=>{if(!v)throw Error(m)};
const stableScope=(a,b)=>a&&b&&a.projectId===b.projectId&&a.requestId===b.requestId&&a.revision===b.revision;
const validScope=s=>s&&isId(s.projectId)&&isId(s.requestId)&&Number.isSafeInteger(s.revision)&&s.revision>=0;
const phases=new Set(['prepared','handoff_awaiting_native_ack','native_planning','native_clarification_required','native_planned','native_executing','native_execution_uncertain','native_verification_ready','native_verifying','native_verification_uncertain','native_abstained','native_executed','native_execution_not_confirmed','native_rolled_back','native_recommendation_verified','native_recommendation_abstained','cancelled','legacy_history_only','no_open_objective']);
const base=()=>({advisoryOnly:true,objectiveComplete:false,executionConfirmed:false,authorityCreated:false,productionDispatches:0});
function verified(verify,kind,record,scope){
 try{return typeof verify==='function'&&verify({kind,record:structuredClone(record),scope:structuredClone(scope)})===true}catch{return false}
}
function review({scope,phase,securityHold=false,history=[],external=null},verify){
 insist(validScope(scope)&&phases.has(phase)&&Array.isArray(history)&&history.length<=256,'invalid review scope');
 const seen=new Set(),receipts=[];
 for(const r of history){
  if(!r||r.projectId!==scope.projectId||r.requestId!==scope.requestId||!Number.isSafeInteger(r.revision)||r.revision<0||r.revision>scope.revision||!isId(r.receiptId)||!phases.has(r.phase)||seen.has(r.receiptId))continue;
  if(!verified(verify,'receipt',r,scope))continue;
  seen.add(r.receiptId);receipts.push({receiptId:r.receiptId,phase:r.phase,sourceOnly:r.sourceOnly===true,runtimeVerified:r.runtimeVerified===true});
 }
 let repeated=0;for(let i=receipts.length-1;i>=0&&receipts[i].phase==='native_clarification_required';i--)repeated++;
 const partial=external&&external.projectId===scope.projectId&&external.capabilityComplete===true&&external.objectiveComplete===false&&external.executionConfirmed===false&&external.otherParityVerified===false&&isId(external.receiptId)&&verified(verify,'external_capability',external,scope);
 let action,reason;
 if(securityHold){action='hold_security';reason='explicit_review_required'}
 else if(partial){action='verified_capability_only';reason='scoped_external_receipt'}
 else if(phase==='no_open_objective'){action='request_specific_goal';reason='no_selected_request'}
 else if(['native_planning','native_executing','native_verifying'].includes(phase)){action='observe_inflight';reason='avoid_duplicate'}
 else if(['native_execution_uncertain','native_verification_uncertain','native_execution_not_confirmed'].includes(phase)){action='reconcile_same_receipt';reason='uncertain_native_result'}
 else if(phase==='native_clarification_required'&&receipts.some(r=>r.sourceOnly&&!r.runtimeVerified)){action='review_applied_source';reason='source_not_runtime'}
 else if(phase==='native_clarification_required'){action=repeated>=2?'break_clarification_loop':'resolve_clarification';reason='missing_contract_or_provider'}
 else if(phase==='native_planned'){action='review_native_plan';reason='native_confirmation_required'}
 else if(phase==='native_verification_ready'){action='review_readonly_scope';reason='native_provider_scope_required'}
 else if(['prepared','handoff_awaiting_native_ack'].includes(phase)){action='review_preparation';reason='scope_required'}
 else {action='terminal_review';reason='terminal_history_not_new_authority'}
 const fingerprint=digest([scope,phase,action,reason,receipts,partial?external.receiptId:null]);
 const graph={vertices:[{id:'objective',type:'objective'},{id:'cause',type:'cause',label:reason},{id:'decision',type:'decision',label:action}],edges:[{from:'objective',to:'cause',type:'has_blocker'},{from:'cause',to:'decision',type:'suggests'}]};
 receipts.slice(-16).forEach((r,i)=>{const id='evidence:'+i;graph.vertices.push({id,type:'receipt',label:r.sourceOnly?'source_only':r.phase});graph.edges.push({from:'objective',to:id,type:'has_scoped_receipt'},{from:id,to:'decision',type:'informs_not_authorizes'})});
 return {...base(),schema:'rip.causal-advice/1',scope:structuredClone(scope),action,reason,fingerprint,repeatClarifications:repeated,scopedReceipts:receipts.length,graph};
}
function retryReadOnly(previous,fingerprint,now){
 insist(Array.isArray(previous)&&previous.length<=256&&isHash(fingerprint)&&Number.isSafeInteger(now)&&now>=0,'invalid retry inputs');
 const rows=previous.filter(x=>x?.fingerprint===fingerprint&&x.action==='read_only_receipt_check'&&Number.isSafeInteger(x.at)&&x.at>=0&&x.at<=now);
 if(rows.length>=2)return {...base(),eligible:false,reason:'same_evidence_budget_exhausted'};
 const wait=rows.length?Math.max(0,Math.max(...rows.map(x=>x.at))+30000-now):0;
 return {...base(),eligible:wait===0,waitMs:wait,reason:wait?'backoff':'read_same_receipt_only'};
}
/* File identities are logical IDs, not filesystem paths. The trusted adapter verifies
   receipt, backup slots, transition provenance, actual current bytes and runtime test proof.
   The result is a scoped review plan, not installation or workflow completion. */
function reviewLineage({scope,sourceReceipt,currentHashes,transitions=[],runtimeProof},verify){
 try{
  insist(validScope(scope)&&sourceReceipt&&stableScope(scope,sourceReceipt.scope)&&isId(sourceReceipt.receiptId)&&Array.isArray(sourceReceipt.artifacts)&&sourceReceipt.artifacts.length>=1&&sourceReceipt.artifacts.length<=64,'source scope');
  insist(verified(verify,'source_receipt',sourceReceipt,scope)&&sourceReceipt.rolledBack===false,'receipt unverified');
  insist(currentHashes&&typeof currentHashes==='object'&&!Array.isArray(currentHashes)&&Array.isArray(transitions)&&transitions.length<=128,'lineage input');
  const map=new Map(),used=new Set();
  for(const f of sourceReceipt.artifacts){
   insist(isId(f.id)&&!map.has(f.id)&&isHash(f.after)&&(f.before===null||isHash(f.before))&&verified(verify,'backup_slot',f,scope),'backup or identity invalid');
   map.set(f.id,{...f});
  }
  insist(Object.keys(currentHashes).length===map.size&&Object.keys(currentHashes).every(k=>map.has(k)&&isHash(currentHashes[k]))&&verified(verify,'current_hashes',currentHashes,scope),'current source mismatch');
  const evidence=[];
  for(const [id,f] of map){
   let cursor=f.after,n=0;const visited=new Set([cursor]);
   while(cursor!==currentHashes[id]){
    const candidates=transitions.map((x,i)=>({x,i})).filter(({x,i})=>!used.has(i)&&x?.id===id&&x.from===cursor);
    insist(candidates.length===1&&n<8,'absent or ambiguous successor');
    const {x,i}=candidates[0];insist(isHash(x.to)&&!visited.has(x.to)&&isId(x.receiptId)&&verified(verify,'successor',x,scope),'unverified successor');
    used.add(i);visited.add(x.to);cursor=x.to;n++;
   }
   evidence.push({id,verifiedSuccessors:n,state:n?'verified_successor':'exact_postimage'});
  }
  insist(used.size===transitions.length,'unexpected or unused transition');
  insist(runtimeProof?.scope&&stableScope(scope,runtimeProof.scope)&&runtimeProof.fixtureOnly===true&&runtimeProof.productionDispatches===0&&runtimeProof.authorityCreated===false&&runtimeProof.objectiveComplete===false&&Number.isSafeInteger(runtimeProof.passed)&&runtimeProof.passed>0&&runtimeProof.total===runtimeProof.passed&&runtimeProof.externalRequests===0&&runtimeProof.sourceDigest===digest(currentHashes)&&verified(verify,'runtime_fixture',runtimeProof,scope),'runtime fixture unverified or obsolete');
  const result={...base(),schema:'rip.causal-lineage-review/1',state:'source_lineage_and_runtime_fixture_verified',scope:structuredClone(scope),receiptId:sourceReceipt.receiptId,evidence,verifiedRuntimeTests:runtimeProof.passed,runtimeScope:'isolated_fixture_only',remainingScopeRequiresIndependentEvidence:true};
  return {...result,proofId:digest(result)};
 }catch{return {...base(),schema:'rip.causal-lineage-review/1',state:'hold_evidence_diverged'}}
}
async function reviewUpdate(candidate,verify){
 const blocked=()=>({...base(),ready:false,installed:false,requiresNativeReview:true});
 if(!candidate||!isId(candidate.id)||!isHash(candidate.sourceSha)||typeof verify!=='function')return blocked();
 let v;try{v=await verify({id:candidate.id,sourceSha:candidate.sourceSha})}catch{return blocked()}
 const ready=!!(v&&v.id===candidate.id&&v.sourceSha===candidate.sourceSha&&v.scope==='staging_only'&&v.preimagesVerified===true&&v.rollbackVerified===true&&v.regressionsFailed===0&&Number.isSafeInteger(v.regressionsPassed)&&v.regressionsPassed>0&&Number.isSafeInteger(v.newTestsPassed)&&v.newTestsPassed>0&&v.authorityExpanded===false&&v.productionDispatches===0);
 return {...blocked(),ready,reason:ready?'candidate_ready_for_native_review':'proof_or_rollback_missing'};
}
module.exports={review,retryReadOnly,reviewLineage,reviewUpdate};
