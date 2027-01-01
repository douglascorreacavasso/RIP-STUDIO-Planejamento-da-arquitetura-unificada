'use strict';
// Generic read-only acceptance planning and evaluation. Native host owns any verifier.
// No execution, file IO, writes, promotion, approvals, or receipts produced here.
const crypto=require('node:crypto');
const SHA=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
const hash=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s), key=s=>typeof s==='string'&&/^[a-zA-Z0-9_.:-]{1,160}$/.test(s);
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const required=[
 ['shell','Janela, ícone e rótulos','DPI 100/125/150%, 1024×768 e 1366×768; sem faixa/candidato/OTA; cantos aprovados; ícone próprio/licenciado.'],
 ['slider','Régua de similaridade','0–7 todos visíveis, arraste, teclado, extremos e thumb correto.'],
 ['whole-groups','Grupos inteiros','Trio e grupo de 4+; cada grupo em uma linha, todos membros e sem pares repetidos; near visual separado.'],
 ['interaction','Interação progressiva','Hover/preview e marca com scanner ativo, resposta p95 com limite pré-aprovado; botão pausa acessível.'],
 ['folder-tabs','Pastas e mesas','Multifolder, caminho direto validado, 3 mesas independentes, persistência de pastas/seleções/marks após reinício.'],
 ['safety','Integridade e seleção','SHA original igual; nunca última cópia; desfazer/reversibilidade; sem exclusão automática e sem seleção de similar por engano.'],
 ['progress','Progresso e retomada','Descoberta sem total falso, progresso monotônico de arquivos, checkpoints equivalentes, pausa/retomada, erro/espera e término.'],
 ['eta','Tempo e ETA','Tempos monotônicos reais, throughput amostrado, sem ETA até amostra suficiente, final conhecida e tolerância pré-aprovada.'],
 ['quality','Qualidade de comparação','Corpus sintético verdade-terreno, exatos SHA/near distintos, modelo ativo quando alegado, resultados iguais e recall/precision mínimos aprovados.'],
 ['benchmark','Comparação de desempenho','Mesmo corpus/ambiente/versões/parametrização, >=3 tentativas por alvo, limites aprovados, saída equivalente, latência e throughput.']
].map(([id,title,proof])=>Object.freeze({id,title,proof}));
const POLICIES=Object.freeze({'desktop-exact-group-review/1':Object.freeze(required)});
function bind(c){
 if(c?.schema!=='rip.native-source-comparison/1'||c.state!=='comparison_review_only'||c.reviewOnly!==true||c.legacyApproval!==false||c.productionPromotion!==false||c.executionConfirmed!==false||c.objectiveComplete!==false||c.localIntegrity?.state!=='verified_source_hashes_only'||!['projectId','requestId','baseReceiptId','candidateReceiptId'].every(f=>key(c[f]))||!['objectiveSha','baseManifestSha','candidateManifestSha','comparisonDigest'].every(f=>hash(c[f])))throw Error('comparison_not_bound');
 return Object.freeze(Object.fromEntries(['projectId','requestId','objectiveSha','baseReceiptId','baseManifestSha','candidateReceiptId','candidateManifestSha','comparisonDigest'].map(k=>[k,c[k]])));
}
function plan(comparison,policyId){
 const policy=POLICIES[policyId];if(!policy)throw Error('policy_not_registered');
 const binding=bind(comparison),policyDigest=SHA(policy);
 return {schema:'rip.functional-acceptance-plan/1',state:'native_evidence_required',policyId,policyDigest,binding,planDigest:SHA({binding,policyId,policyDigest}),criteria:policy.map(x=>({...x,state:'pending_independent_native_evidence',proofAccepted:false})),criteriaTotal:policy.length,criteriaPassed:0,providerAvailable:false,reviewOnly:true,proofAccepted:false,executionConfirmed:false,objectiveComplete:false,productionPromotion:false,legacyApproval:false,requiredNext:'native_qa_provider_and_approved_thresholds',nextAction:'request_native_evidence'};
}
const finite=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0, pos=x=>finite(x)&&x>0, bool=(x,...keys)=>keys.every(k=>x?.[k]===true), count=(x,n)=>Number.isInteger(x)&&x>=n;
function groups(rows){
 if(!Array.isArray(rows)||rows.length<2)return null;
 const ids=new Set(),all=new Set();let out=[];
 for(const r of rows){if(!hash(r?.sha256)||ids.has(r.sha256)||!Array.isArray(r.members)||r.members.length<2||!r.members.every(x=>key(x)&&!all.has(x)))return null;const m=[...r.members].sort();if(new Set(m).size!==m.length)return null;ids.add(r.sha256);m.forEach(x=>all.add(x));out.push({sha256:r.sha256,members:m});}
 return out.sort((a,b)=>a.sha256.localeCompare(b.sha256));
}
function thresholds(x){
 if(!x||x.schema!=='rip.acceptance-thresholds/1'||x.approved!==true||!hash(x.approvalDigest)||!pos(x.interactionP95ms)||!pos(x.etaMaxRelError)||x.etaMaxRelError>1||!pos(x.benchmarkMinSpeedRatio)||!pos(x.benchmarkMaxP95Ratio)||!pos(x.minPrecision)||x.minPrecision>1||!pos(x.minRecall)||x.minRecall>1)return false;return true;
}
function metrics(id,m,t){
 if(!m||m.kind!==id)return false;
 switch(id){
 case 'shell':return bool(m,'noNativeStrip','roundedCorners','noCandidateBadge','noOTABadge','iconRightsVerified','localePt','noClipping')&&hash(m.iconSha)&&Array.isArray(m.captures)&&[100,125,150].every(d=>[1024,1366].every(w=>m.captures.some(c=>c.dpi===d&&c.width===w&&c.height===(w===1024?768:768)&&hash(c.sha256))));
 case 'slider':return equal(m.visibleTicks,[0,1,2,3,4,5,6,7])&&equal(m.observedKeyboardValues,[0,1,2,3,4,5,6,7])&&equal(m.observedDragExtremes,[0,7])&&bool(m,'thumbVisible','nonOverlapping','thumbCorrectColor');
 case 'whole-groups':{const e=groups(m.expected),a=groups(m.observed);return !!e&&!!a&&e.some(x=>x.members.length===3)&&e.some(x=>x.members.length>=4)&&equal(e,a)&&m.visibleRows===a.length&&bool(m,'nearSeparate','allMembersReachable');}
 case 'interaction':return count(m.sampleCount,10)&&pos(m.scanStartedAt)&&pos(m.hoverAt)&&pos(m.markAt)&&pos(m.scanFinishedAt)&&m.scanStartedAt<=m.hoverAt&&m.hoverAt<m.scanFinishedAt&&m.scanStartedAt<=m.markAt&&m.markAt<m.scanFinishedAt&&finite(m.hoverP95ms)&&finite(m.markP95ms)&&Math.max(m.hoverP95ms,m.markP95ms)<=t.interactionP95ms&&bool(m,'previewVisible','markEffectVisible','pauseControlResponsive','scannerActiveAtBoth');
 case 'folder-tabs':return count(m.selectedFolders,2)&&count(m.tabs,3)&&bool(m,'typedPathAccepted','invalidPathRejected','stateIsolated','restartStateRestored','noCrossTabMarks');
 case 'safety':return hash(m.sourceDigestBefore)&&m.sourceDigestBefore===m.sourceDigestAfter&&m.deletedCount===0&&m.lastCopyMarkCount===0&&m.visualOnlyMarkCount===0&&bool(m,'markReversalVerified','undoVerified');
 case 'progress':return bool(m,'unknownBeforeDiscovery','monotonicRealCounts','pausedNoAdvance','checkpointResumeEqual','errorStateObserved','trueCompletionObserved','noProgressAfterCancel')&&count(m.checkpointCases,2);
 case 'eta':return count(m.throughputSampleCount,5)&&pos(m.actualSeconds)&&finite(m.etaRelativeError)&&m.etaRelativeError<=t.etaMaxRelError&&bool(m,'unknownUntilSample','monotonicClock','pauseExcluded','noFalse100Percent');
 case 'quality':return finite(m.precision)&&m.precision<=1&&m.precision>=t.minPrecision&&finite(m.recall)&&m.recall<=1&&m.recall>=t.minRecall&&bool(m,'exactSHAOnly','visualDistinct','groundTruthIndependent')&&(!m.neuralClaimed||m.neuralActive===true)&&m.rankFallback===false;
 case 'benchmark':return hash(m.corpusSha)&&hash(m.hardwareSha)&&hash(m.settingsSha)&&hash(m.referenceExeSha)&&hash(m.candidateExeSha)&&m.referenceExeSha!==m.candidateExeSha&&hash(m.resultShaReference)&&m.resultShaReference===m.resultShaCandidate&&Array.isArray(m.referenceRuns)&&m.referenceRuns.length>=3&&m.referenceRuns.every(pos)&&Array.isArray(m.candidateRuns)&&m.candidateRuns.length===m.referenceRuns.length&&m.candidateRuns.every(pos)&&pos(m.referenceP95ms)&&finite(m.candidateP95ms)&&m.candidateP95ms/m.referenceP95ms<=t.benchmarkMaxP95Ratio&&m.referenceRuns.reduce((a,b)=>a+b,0)/m.candidateRuns.reduce((a,b)=>a+b,0)>=t.benchmarkMinSpeedRatio&&bool(m,'equalCorpus','equalHardware','equalSettings','independentRun','qualityNonRegression');
 default:return false;
 }
}
function assess(comparison,policyId,verifyNative){
 const p=plan(comparison,policyId),closed=(reason)=>({...p,state:reason,providerAvailable:typeof verifyNative==='function'});
 if(typeof verifyNative!=='function')return closed('native_provider_unavailable');
 let ev;try{ev=verifyNative(Object.freeze({binding:p.binding,policyId:p.policyId,policyDigest:p.policyDigest,planDigest:p.planDigest}));}catch{return closed('native_provider_failed')}
 // Boundary: only native trusted verifier injected by host. Renderer cannot supply it.
 if(!ev||ev.schema!=='rip.native-qa-verified/1'||ev.planDigest!==p.planDigest||!equal(ev.binding,p.binding)||ev.policyDigest!==p.policyDigest||ev.sourceOnly!==false||ev.environment?.platform!=='win32'||ev.environment?.fixtureOnly!==true||ev.environment?.nativeEntrypoint!==true||!hash(ev.runnerSha)||!hash(ev.reportSha)||!hash(ev.candidateExeSha)||!key(ev.producerId)||!key(ev.verifierId)||ev.producerId===ev.verifierId||!thresholds(ev.thresholds)||!Array.isArray(ev.tests)||new Set(ev.tests.map(x=>x.id)).size!==ev.tests.length||ev.tests.some(x=>!required.some(y=>y.id===x.id)||!hash(x.artifactSha)||!hash(x.runnerSha)||x.runnerSha!==ev.runnerSha||x.observed!==true))return closed('native_evidence_unverified');
 const criteria=p.criteria.map(c=>{const test=ev.tests.find(x=>x.id===c.id);if(!test)return {...c,state:'pending_evidence'};const valid=metrics(c.id,test.metrics,ev.thresholds);return {...c,state:valid?'independent_observation_satisfies_criterion':'failed_independent_criterion',proofAccepted:false}});
 const satisfied=criteria.filter(x=>x.state==='independent_observation_satisfies_criterion').length;
 // Deliberately never proofAccepted/promotion/complete: separate release authority required.
 return {...p,criteria,criteriaObservationsSatisfied:satisfied,providerAvailable:true,state:satisfied===criteria.length?'ready_for_manual_acceptance_review':'functional_gates_open',nextAction:satisfied===criteria.length?'request_release_authority_review':'repair_or_collect_remaining_native_evidence'};
}
module.exports={plan,assess,POLICIES};
