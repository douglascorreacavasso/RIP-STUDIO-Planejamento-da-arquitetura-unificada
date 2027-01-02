'use strict';
// Session-local, operator-issued review grants. A BIM proposal is untrusted metadata, never authority.
const fs=require('node:fs'),p=require('node:path'),crypto=require('node:crypto'),P=require('./rip-source-patch-review.cjs'),F=require('./rip-relocation-fence.cjs');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex'),hash=x=>sha(JSON.stringify(x)),ok=(x,m)=>{if(!x)throw Error(m)};
const TTL=15*60*1000,HEX=/^[a-f0-9]{64}$/,ID=/^local-[a-f0-9]{64}$/;
const same=(a,b)=>process.platform==='win32'?p.resolve(a).toLowerCase()===p.resolve(b).toLowerCase():p.resolve(a)===p.resolve(b);
function dir(d){const s=fs.lstatSync(d);ok(s.isDirectory()&&!s.isSymbolicLink()&&same(fs.realpathSync(d),d),'Diretório de bridge inválido');return d}
function bytes(f,max=1e6){const s=fs.lstatSync(f);ok(s.isFile()&&!s.isSymbolicLink()&&s.nlink===1&&s.size<=max&&same(fs.realpathSync(f),f),'Arquivo de bridge inválido');const b=fs.readFileSync(f),z=fs.lstatSync(f);ok(s.ino===z.ino&&s.dev===z.dev&&s.size===z.size&&s.mtimeMs===z.mtimeMs&&b.length===s.size,'Arquivo de bridge mudou');return b}
function readProposals(stage){dir(stage);ok(!fs.existsSync(p.join(stage,'proactivity-stop.flag')),'BIM pausado');
 const status=JSON.parse(bytes(p.join(stage,'status.json'),200000));ok(status.schema==='bim-motriz-supervisor/1'&&status.enabled===true&&Number.isFinite(status.updated)&&Date.now()/1000-status.updated>=-5&&Date.now()/1000-status.updated<=95,'BIM indisponível/desatualizado');
 const b=bytes(p.join(stage,'source-patch-proposals-v1.json')),j=JSON.parse(b);
 ok(j.schema==='bim.rip-source-patch-proposals/1'&&Array.isArray(j.proposals)&&j.proposals.length<=32,'Propostas BIM inválidas');
 const seen=new Set();for(const x of j.proposals){const q=x?.scope;ok(q&&Object.keys(q).join(',')==='kind,projectId,requestId,objectiveSha,dialogueSha,policySha,archiveSha,manifestSha'&&q.kind==='source_patch_review_only'&&ID.test(q.projectId)&&typeof q.requestId==='string'&&/^[\w:-]{1,128}$/.test(q.requestId)&&[q.objectiveSha,q.dialogueSha,q.policySha,q.archiveSha,q.manifestSha].every(v=>HEX.test(v))&&x.proposalDigest===hash(q)&&!seen.has(q.projectId),'Proposta fora do contrato');seen.add(q.projectId)}
 return j.proposals;
}
function match(stage,profile,id){const q=readProposals(stage).find(x=>x.scope.projectId===id);ok(q,'Proposta BIM ausente');
 const a=P.policyFor(id),r=P.selected(profile,id);ok(a&&q.scope.requestId===r.requestId&&q.scope.objectiveSha===r.objectiveSha&&q.scope.dialogueSha===r.dialogueSha&&q.scope.policySha===hash(a)&&q.scope.archiveSha===a.packageSha&&q.scope.manifestSha===a.manifestSha,'Proposta BIM obsoleta ou divergente');return q}
function ledger(profile){const f=p.join(dir(profile),'source-patch-review-grants-v1.json');try{const b=bytes(f),r=JSON.parse(b);ok(r.schema==='rip.source-patch-review-grant-ledger/1'&&Array.isArray(r.events)&&r.events.length<=512&&r.events.every(x=>x.digest===hash(x.event)),'Ledger de grants inválido');return {f,r,sha:sha(b)}}catch(e){if(e.code==='ENOENT')return {f,r:{schema:'rip.source-patch-review-grant-ledger/1',events:[]},sha:null};throw e}}
function append(profile,event,expectedSha=undefined,recheck=null){const state=ledger(profile);ok(expectedSha===undefined||state.sha===expectedSha,'Ledger mudou antes da reconciliação');const lock=state.f+'.lock',temp=state.f+'.'+crypto.randomUUID()+'.tmp';let fd,created=false;
 try{fd=fs.openSync(lock,'wx');const current=ledger(profile);ok(current.sha===state.sha&&current.r.events.length<512,'Ledger de grants mudou/cheio');if(recheck)ok(recheck()===true,'Prova de reconciliação mudou');current.r.events.push({digest:hash(event),event});fs.writeFileSync(temp,JSON.stringify(current.r),{flag:'wx'});created=true;ok(ledger(profile).sha===state.sha&&(!recheck||recheck()===true),'Ledger CAS divergiu');fs.renameSync(temp,state.f);created=false;return hash(event)}
 finally{if(created)fs.unlinkSync(temp);if(fd!==undefined){fs.closeSync(fd);fs.unlinkSync(lock)}}
}
// Recovery is audit-only: a native review already committed while the original
// grant was live, but RIP exited before persisting its terminal grant event.
// No receipt is minted from an orphan claim and no review is rerun.
const safeTime=x=>Number.isSafeInteger(x)&&x>=0;
const reviewOnly=x=>x?.reviewOnly===true&&x.executionConfirmed===false&&x.objectiveComplete===false&&x.productionPromotion===false;
function orphanClaims(g,q){
 const all=new Map();for(const item of g.r.events){
  const e=item.event;ok(typeof e?.grantId==='string'&&e.grantId.length>0,'Grant inválido');
  if(!all.has(e.grantId))all.set(e.grantId,[]);all.get(e.grantId).push(item);
 }
 const possible=[];
 for(const es of all.values()){
  // Search by scope/proposal, then validate the whole grant, including all events.
  if(!es.some(x=>x.event.proposalDigest===q.proposalDigest||hash(x.event.scope||null)===hash(q.scope)||(x.event.scope?.projectId===q.scope.projectId&&x.event.scope?.requestId===q.scope.requestId)))continue;
  if(es.map(x=>x.event.state).join(',')!=='authorized,claimed')continue;
  const [a,c]=es.map(x=>x.event);
  ok(es.every(x=>x.event.schema==='rip.source-patch-review-grant/1'&&reviewOnly(x.event)&&x.event.proposalDigest===q.proposalDigest&&hash(x.event.scope)===hash(q.scope)&&x.event.issuedAt===a.issuedAt&&x.event.expiresAt===a.expiresAt&&x.event.receiptId===null&&safeTime(x.event.at))&&safeTime(a.issuedAt)&&safeTime(a.expiresAt)&&a.expiresAt-a.issuedAt===TTL&&a.issuedAt<=a.at&&a.at<=c.at&&c.at<=a.expiresAt,'Claim sem integridade: revisão manual');
  possible.push({a,c,claimedDigest:es[1].digest});
 }
 ok(possible.length<=1,'Claims concorrentes: revisão manual');return possible[0]||null;
}
function existingReceipt(profile,q,claim){
 const path=p.join(dir(profile),'source-patch-review-v1.json');let b;
 try{b=bytes(path,16*1024*1024)}catch(e){if(e.code==='ENOENT')return null;throw e}
 const r=JSON.parse(b);
 ok(r.schema==='rip.source-patch-review-ledger/1'&&Array.isArray(r.receipts)&&r.receipts.length<=256,'Recibos inválidos');
 for(const x of r.receipts)ok(x?.receiptId==='source-patch-'+hash(x.record)&&x.record?.schema==='rip.source-patch-review-receipt/1'&&reviewOnly(x.record)&&x.dialogueSha===x.record.dialogueSha&&x.authorityDigest===x.record.authorityDigest&&safeTime(x.at),'Recibo sem integridade');
 const rows=r.receipts.filter(x=>x.record.projectId===q.scope.projectId&&x.record.requestId===q.scope.requestId);
 ok(rows.length<=1,'Recibos duplicados: revisão manual');
 if(!rows.length)return null;const x=rows[0],v=x.record;
 ok(['projectId','requestId','objectiveSha','dialogueSha','policySha','archiveSha','manifestSha'].every(k=>v[k]===q.scope[k])&&v.grantId===claim.a.grantId&&v.proposalDigest===q.proposalDigest&&HEX.test(v.baseDigest)&&HEX.test(v.authorityDigest)&&claim.c.at<=x.at&&x.at<=claim.a.expiresAt,'Recibo fora do claim original: revisão manual');
 return {x,sha:sha(b),entryDigest:hash(x)};
}
function recoverable(stage,profile,q){const g=ledger(profile),claim=orphanClaims(g,q);return claim?{g,claim,receipt:existingReceipt(profile,q,claim)}:null;}
// Read-only inspection of the existing exact native review. No grant creation,
// no commitReview or execution; uses the same fence and current selected scope.
async function inspectCommitted({profile,stage,native,id,zip}){
 let release=F.relocation();
 try{
  const q=match(stage,profile,id),g=ledger(profile),a=P.policyFor(id);
  ok(a&&!orphanClaims(g,q),'Claim anterior sem terminal');
  const related=g.r.events.filter(x=>x.event.proposalDigest===q.proposalDigest&&hash(x.event.scope)===hash(q.scope));
  const terminals=related.filter(x=>['consumed','reconciled_consumed'].includes(x.event.state));
  ok(terminals.length===1,'Terminal de revisão não comprovado');
  const terminal=terminals[0],es=g.r.events.filter(x=>x.event.grantId===terminal.event.grantId);
  const [orig,claim,term]=es.map(x=>x.event);
  ok(es.length===3&&orig.state==='authorized'&&claim.state==='claimed'&&term===terminal.event&&es.every(x=>x.event.schema==='rip.source-patch-review-grant/1'&&reviewOnly(x.event)&&x.event.proposalDigest===q.proposalDigest&&hash(x.event.scope)===hash(q.scope)&&x.event.issuedAt===orig.issuedAt&&x.event.expiresAt===orig.expiresAt&&safeTime(x.event.at))&&safeTime(orig.issuedAt)&&safeTime(orig.expiresAt)&&orig.expiresAt-orig.issuedAt===TTL&&orig.issuedAt<=orig.at&&orig.at<=claim.at&&claim.at<=orig.expiresAt&&orig.receiptId===null&&claim.receiptId===null,'Cadeia de revisão inválida');
  const found=existingReceipt(profile,q,{a:orig,c:claim});ok(found&&term.receiptId===found.x.receiptId&&term.at>=found.x.at,'Recibo/terminal divergente');
  if(term.state==='consumed')ok(term.at<=orig.expiresAt,'Terminal expirado');
  else ok(term.priorReceiptAt===found.x.at&&term.claimedEventDigest===es[1].digest&&term.receiptEntryDigest===found.entryDigest,'Prova de reconciliação inválida');
  const s=await P.snapshot({profile,native,id,zip,exclusiveHeld:true,bridgeGrant:{grantId:orig.grantId,proposalDigest:q.proposalDigest}});
  ok(s.prior?.receiptId===found.x.receiptId&&s.receiptId===found.x.receiptId&&hash(s.record)===hash(found.x.record)&&match(stage,profile,id).proposalDigest===q.proposalDigest&&ledger(profile).sha===g.sha&&existingReceipt(profile,q,{a:orig,c:claim})?.sha===found.sha,'Revisão/base alterada durante inspeção');
  return {scope:q.scope,proposalDigest:q.proposalDigest,receiptId:s.receiptId,record:s.record,policy:a,reviewOnly:true,executionConfirmed:false,objectiveComplete:false,productionPromotion:false};
 }finally{release()}
}
function makeBridge({profile,stage,native,win,dialog,perguntar,now=Date.now}){
 const grants=new Map();let ticking=false;const details=(g,state,receiptId=null)=>({schema:'rip.source-patch-review-grant/1',grantId:g.grantId,scope:g.scope,proposalDigest:g.proposalDigest,issuedAt:g.issuedAt,expiresAt:g.expiresAt,state,at:now(),receiptId,reviewOnly:true,executionConfirmed:false,objectiveComplete:false,productionPromotion:false});
 const terminal=(g,state,receiptId=null)=>{grants.delete(g.scope.projectId);append(profile,details(g,state,receiptId))};
 const still=g=>{try{const e=ledger(profile).r.events.filter(x=>x.event.grantId===g.grantId).map(x=>x.event);return grants.get(g.scope.projectId)===g&&now()<g.expiresAt&&match(stage,profile,g.scope.projectId).proposalDigest===g.proposalDigest&&(['authorized','authorized,claimed'].includes(e.map(x=>x.state).join(',')))&&e.every(x=>x.proposalDigest===g.proposalDigest&&hash(x.scope)===hash(g.scope)&&x.expiresAt===g.expiresAt&&x.reviewOnly===true&&x.executionConfirmed===false&&x.objectiveComplete===false)}catch{return false}};
 function status(id){try{const q=match(stage,profile,id),g=grants.get(id),orphan=!g&&recoverable(stage,profile,q);return {state:g&&still(g)?'review_grant_active':orphan?(orphan.receipt?'committed_review_needs_reconciliation':'claimed_review_uncertain_hold'):'awaiting_review_grant',proposalDigest:q.proposalDigest,requestId:q.scope.requestId,archiveSha:q.scope.archiveSha,expiresAt:g&&still(g)?g.expiresAt:null,executionConfirmed:false,objectiveComplete:false}}catch{return {state:'no_current_bim_proposal',executionConfirmed:false,objectiveComplete:false}}}
 async function issue(id,exclusiveHeld){
  ok(exclusiveHeld===true,'Fence de autorização obrigatório');P.authority(native);const q=match(stage,profile,id);ok(!grants.has(id),'Grant existente: aguarde ou revogue');ok(!orphanClaims(ledger(profile),q),'Claim anterior sem terminal: reconciliar antes de emitir grant');
  const choose=await dialog.showOpenDialog(win,{title:'Escolher ZIP exato para autorizar somente revisão BIM',properties:['openFile'],filters:[{name:'ZIP',extensions:['zip']}]});
  if(choose.canceled||choose.filePaths?.length!==1)return {state:'cancelled'};
  const zip=choose.filePaths[0],args={profile,native,id,zip,exclusiveHeld},s=await P.snapshot(args);ok(!s.prior,'Pedido já possui revisão; não emitir grant adicional');
  const r=await perguntar(win,{type:'question',buttons:['Cancelar','Autorizar revisão por 15 minutos'],defaultId:0,cancelId:0,message:'Autorizar uma única comparação de fontes pelo BIM?',detail:'Projeto '+id+'\nPedido '+q.scope.requestId+'\nZIP '+q.scope.archiveSha+'\n'+s.base.replacements.length+' substituições, '+s.base.adds.length+' inclusões, '+s.base.dependencies.length+' dependências. A revisão será somente leitura, uma vez, nesta sessão RIP. Revogável; expira em 15 min ou ao fechar o RIP. Não instala, não executa, não promove, não conclui objetivo.'});
  if(r.response!==1)return {state:'cancelled'};
  const fresh=await P.snapshot(args);ok(fresh.digest===s.digest&&match(stage,profile,id).proposalDigest===q.proposalDigest&&!grants.has(id)&&!orphanClaims(ledger(profile),q),'Proposta/base mudou durante autorização');
  const issuedAt=now(),g=Object.freeze({grantId:crypto.randomUUID(),scope:Object.freeze({...q.scope}),proposalDigest:q.proposalDigest,issuedAt,expiresAt:issuedAt+TTL,zip});
  append(profile,details(g,'authorized'));grants.set(id,g);
  return {state:'review_grant_authorized',grantId:g.grantId,proposalDigest:g.proposalDigest,expiresAt:g.expiresAt,executionConfirmed:false,objectiveComplete:false}
 }
 function revoke(id,exclusiveHeld){ok(exclusiveHeld===true,'Fence obrigatório');const g=grants.get(id);if(!g)return {state:'no_active_grant'};terminal(g,'revoked');return {state:'revoked',grantId:g.grantId,executionConfirmed:false,objectiveComplete:false}}
 async function recoverOne(q){
  if(grants.has(q.scope.projectId))return null;
  const found=recoverable(stage,profile,q);
  if(!found?.receipt)return null;
  const {g,claim,receipt}=found,id=q.scope.projectId,a=P.policyFor(id);
  ok(a&&hash(a)===q.scope.policySha,'Política mudou');P.validatePolicy(a);
  const c=await native.resolveRegisteredProject(id);
  ok(c?.id===id&&c.local===true&&typeof c.root==='string','Identidade nativa não localizada');
  const root=dir(c.root);
  const stable=()=>{
   try{
    if(grants.has(id)||match(stage,profile,id).proposalDigest!==q.proposalDigest||ledger(profile).sha!==g.sha)return false;
    if(existingReceipt(profile,q,claim)?.sha!==receipt.sha)return false;
    P.authority(native);
    return P.baseProof(root,a).baseDigest===receipt.x.record.baseDigest;
   }catch{return false}
  };
  ok(stable(),'Recibo/base/autoridade mudou: revisão manual');
  const at=now();ok(safeTime(at)&&at>=receipt.x.at,'Relógio de reconciliação inválido');
  // Preserve the actual audit time even after TTL. The ORIGINAL review receipt
  // had to be committed in the original live interval; no backdating or new grant.
  const e={...details({grantId:claim.a.grantId,scope:q.scope,proposalDigest:q.proposalDigest,issuedAt:claim.a.issuedAt,expiresAt:claim.a.expiresAt},'reconciled_consumed',receipt.x.receiptId),at,priorReceiptAt:receipt.x.at,claimedEventDigest:claim.claimedDigest,receiptEntryDigest:receipt.entryDigest};
  append(profile,e,g.sha,stable);
  return {state:'committed_review_reconciled_no_replay',grantId:claim.a.grantId,receiptId:receipt.x.receiptId,reviewOnly:true,executionConfirmed:false,objectiveComplete:false,productionPromotion:false};
 }
 async function tick(){
  if(ticking)return [];ticking=true;const out=[];let release;
  // Do not acquire the native fence just for an idle observation. A recovery
  // candidate must be an exact orphan claim AND a committed review receipt.
  let repair=[];
  try{
   if(!grants.size){
    try{repair=readProposals(stage).filter(q=>recoverable(stage,profile,q)?.receipt)}catch{}
    if(!repair.length)return [];
   }
  }finally{if(!grants.size&&!repair.length)ticking=false;}
  try{try{release=F.relocation()}catch{return [{state:'busy_no_dispatch'}]}
   // One bounded audit-only recovery per tick, after fresh match under fence.
   if(!grants.size&&repair.length){
    try{const q=match(stage,profile,repair[0].scope.projectId);if(q.proposalDigest===repair[0].proposalDigest){const x=await recoverOne(q);if(x)out.push(x)}}catch{}
   }
   for(const g of [...grants.values()]){
    if(!still(g)){terminal(g,now()>=g.expiresAt?'expired':'stale_replan');out.push({state:'stale_no_dispatch',grantId:g.grantId});continue}
    try{
     const args={profile,native,id:g.scope.projectId,zip:g.zip,exclusiveHeld:true,bridgeGrant:{grantId:g.grantId,proposalDigest:g.proposalDigest}};
     const s=await P.snapshot(args);ok(still(g),'Grant não autorizado');
     // Claim first. If crash or error after claim, do not retry with old grant.
     append(profile,details(g,'claimed'));
     const receipt=s.prior?{receiptId:s.receiptId}:await P.commitReview(args,s,()=>still(g));
     // If the original receipt was committed just before TTL expired, use the
     // recovery path instead of stamping a misleading in-window terminal.
     if(now()>g.expiresAt){grants.delete(g.scope.projectId);out.push({state:'claimed_review_reconciliation_pending',grantId:g.grantId,executionConfirmed:false,objectiveComplete:false});continue}
     terminal(g,'consumed',receipt.receiptId);out.push({state:'review_receipt_registered',grantId:g.grantId,receiptId:receipt.receiptId,executionConfirmed:false,objectiveComplete:false});
    }catch(e){
     // Any post-claim error may have happened AFTER the atomic receipt rename.
     // Do not erase that distinction by appending a failure terminal blindly.
     let mayHaveClaimed=true;
     try{const states=ledger(profile).r.events.filter(x=>x.event.grantId===g.grantId).map(x=>x.event.state);mayHaveClaimed=states.includes('claimed');if(!mayHaveClaimed)terminal(g,'failed_no_replay')}catch{}
     grants.delete(g.scope.projectId);
     out.push({state:mayHaveClaimed?'claimed_review_reconciliation_pending':'review_failed_no_replay',grantId:g.grantId,reason:'base_package_scope_or_receipt_changed',executionConfirmed:false,objectiveComplete:false});
    }
   }
   return out;
  }finally{if(release)release();ticking=false}
 }
 return {issue,revoke,tick,status};
}
module.exports={makeBridge,readProposals,match,inspectCommitted,TTL};
