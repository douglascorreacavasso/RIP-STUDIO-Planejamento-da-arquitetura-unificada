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
function append(profile,event){const state=ledger(profile),lock=state.f+'.lock',temp=state.f+'.'+crypto.randomUUID()+'.tmp';let fd,created=false;
 try{fd=fs.openSync(lock,'wx');const current=ledger(profile);ok(current.sha===state.sha&&current.r.events.length<512,'Ledger de grants mudou/cheio');current.r.events.push({digest:hash(event),event});fs.writeFileSync(temp,JSON.stringify(current.r),{flag:'wx'});created=true;ok(ledger(profile).sha===state.sha,'Ledger CAS divergiu');fs.renameSync(temp,state.f);created=false;return hash(event)}
 finally{if(created)fs.unlinkSync(temp);if(fd!==undefined){fs.closeSync(fd);fs.unlinkSync(lock)}}
}
function makeBridge({profile,stage,native,win,dialog,perguntar,now=Date.now}){
 const grants=new Map();let ticking=false;const details=(g,state,receiptId=null)=>({schema:'rip.source-patch-review-grant/1',grantId:g.grantId,scope:g.scope,proposalDigest:g.proposalDigest,issuedAt:g.issuedAt,expiresAt:g.expiresAt,state,at:now(),receiptId,reviewOnly:true,executionConfirmed:false,objectiveComplete:false,productionPromotion:false});
 const terminal=(g,state,receiptId=null)=>{grants.delete(g.scope.projectId);append(profile,details(g,state,receiptId))};
 const still=g=>{try{const e=ledger(profile).r.events.filter(x=>x.event.grantId===g.grantId).map(x=>x.event);return grants.get(g.scope.projectId)===g&&now()<g.expiresAt&&match(stage,profile,g.scope.projectId).proposalDigest===g.proposalDigest&&(['authorized','authorized,claimed'].includes(e.map(x=>x.state).join(',')))&&e.every(x=>x.proposalDigest===g.proposalDigest&&hash(x.scope)===hash(g.scope)&&x.expiresAt===g.expiresAt&&x.reviewOnly===true&&x.executionConfirmed===false&&x.objectiveComplete===false)}catch{return false}};
 function status(id){try{const q=match(stage,profile,id),g=grants.get(id);return {state:g&&still(g)?'review_grant_active':'awaiting_review_grant',proposalDigest:q.proposalDigest,requestId:q.scope.requestId,archiveSha:q.scope.archiveSha,expiresAt:g&&still(g)?g.expiresAt:null,executionConfirmed:false,objectiveComplete:false}}catch{return {state:'no_current_bim_proposal',executionConfirmed:false,objectiveComplete:false}}}
 async function issue(id,exclusiveHeld){
  ok(exclusiveHeld===true,'Fence de autorização obrigatório');P.authority(native);const q=match(stage,profile,id);ok(!grants.has(id),'Grant existente: aguarde ou revogue');
  const choose=await dialog.showOpenDialog(win,{title:'Escolher ZIP exato para autorizar somente revisão BIM',properties:['openFile'],filters:[{name:'ZIP',extensions:['zip']}]});
  if(choose.canceled||choose.filePaths?.length!==1)return {state:'cancelled'};
  const zip=choose.filePaths[0],args={profile,native,id,zip,exclusiveHeld},s=await P.snapshot(args);ok(!s.prior,'Pedido já possui revisão; não emitir grant adicional');
  const r=await perguntar(win,{type:'question',buttons:['Cancelar','Autorizar revisão por 15 minutos'],defaultId:0,cancelId:0,message:'Autorizar uma única comparação de fontes pelo BIM?',detail:'Projeto '+id+'\nPedido '+q.scope.requestId+'\nZIP '+q.scope.archiveSha+'\n'+s.base.replacements.length+' substituições, '+s.base.adds.length+' inclusões, '+s.base.dependencies.length+' dependências. A revisão será somente leitura, uma vez, nesta sessão RIP. Revogável; expira em 15 min ou ao fechar o RIP. Não instala, não executa, não promove, não conclui objetivo.'});
  if(r.response!==1)return {state:'cancelled'};
  const fresh=await P.snapshot(args);ok(fresh.digest===s.digest&&match(stage,profile,id).proposalDigest===q.proposalDigest&&!grants.has(id),'Proposta/base mudou durante autorização');
  const issuedAt=now(),g=Object.freeze({grantId:crypto.randomUUID(),scope:Object.freeze({...q.scope}),proposalDigest:q.proposalDigest,issuedAt,expiresAt:issuedAt+TTL,zip});
  append(profile,details(g,'authorized'));grants.set(id,g);
  return {state:'review_grant_authorized',grantId:g.grantId,proposalDigest:g.proposalDigest,expiresAt:g.expiresAt,executionConfirmed:false,objectiveComplete:false}
 }
 function revoke(id,exclusiveHeld){ok(exclusiveHeld===true,'Fence obrigatório');const g=grants.get(id);if(!g)return {state:'no_active_grant'};terminal(g,'revoked');return {state:'revoked',grantId:g.grantId,executionConfirmed:false,objectiveComplete:false}}
 async function tick(){
  if(ticking||!grants.size)return [];ticking=true;const out=[];let release;
  try{try{release=F.relocation()}catch{return [{state:'busy_no_dispatch'}]}
   for(const g of [...grants.values()]){
    if(!still(g)){terminal(g,now()>=g.expiresAt?'expired':'stale_replan');out.push({state:'stale_no_dispatch',grantId:g.grantId});continue}
    try{
     const args={profile,native,id:g.scope.projectId,zip:g.zip,exclusiveHeld:true,bridgeGrant:{grantId:g.grantId,proposalDigest:g.proposalDigest}};
     const s=await P.snapshot(args);ok(still(g),'Grant não autorizado');
     // Claim first. If crash or error after claim, do not retry with old grant.
     append(profile,details(g,'claimed'));
     const receipt=s.prior?{receiptId:s.receiptId}:await P.commitReview(args,s,()=>still(g));
     terminal(g,'consumed',receipt.receiptId);out.push({state:'review_receipt_registered',grantId:g.grantId,receiptId:receipt.receiptId,executionConfirmed:false,objectiveComplete:false});
    }catch(e){try{terminal(g,'failed_no_replay')}catch{grants.delete(g.scope.projectId)}out.push({state:'review_failed_no_replay',grantId:g.grantId,reason:'base_package_scope_or_receipt_changed',executionConfirmed:false,objectiveComplete:false})}
   }
   return out;
  }finally{if(release)release();ticking=false}
 }
 return {issue,revoke,tick,status};
}
module.exports={makeBridge,readProposals,match,TTL};
