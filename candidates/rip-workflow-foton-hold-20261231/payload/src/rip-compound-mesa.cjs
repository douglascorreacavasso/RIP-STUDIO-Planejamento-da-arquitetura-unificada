'use strict';
const fs=require('node:fs'),p=require('node:path'),crypto=require('node:crypto');
const I=require('./rip-compound-intent.cjs'),L=require('./rip-project-links.cjs'),H=require('./rip-native-observation-host.cjs'),W=require('./rip-typed-workflow-r2.cjs');
const h=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex'),uuid=/^[a-f0-9-]{36}$/;
function fail(ok,msg){if(!ok)throw Error(msg)}
const ROLES=['inventory','moduleMap'];
function createCompoundMesa({profile,nativeRoot}){
 function context(q){
  fail(q&&typeof q.projectId==='string'&&/^local-[a-f0-9]{64}$/.test(q.projectId)&&typeof q.handoffId==='string'&&q.handoffId.length<=128&&I.classifyCompound(q.objective),'Pedido composto vinculado obrigatorio.');
  const link=L.load(profile)[q.projectId];if(!link||link.projectId!==q.projectId||!L.same(link.source?.root,q.nativeRoot))return null;
  const info=L.sourceInfo(link.source.root);fail(info.manifestSha===link.source.manifestSha&&info.commit===link.source.commit,'Manifesto/vinculo alterado');
  const base=p.join(profile,'mesas','typed-workflow-r3'),dir=p.join(base,h([q.projectId,q.handoffId,q.objective,info.root,info.manifestSha]));
  fs.mkdirSync(dir,{recursive:true});fail(fs.realpathSync(dir).toLowerCase()===p.resolve(dir).toLowerCase(),'Perfil redirecionado');
  const host=H.createHost({profileDir:dir,nativeRoot,sourceRoot:info.root,manifestSha:info.manifestSha,identity:{projectId:q.projectId,handoffId:q.handoffId,objective:q.objective,referenceIds:[]}});
  return {host,info,dir};
 }
 function head(ctx){
  const f=p.join(ctx.host.profile,'checkpoints');
  const ids=new Set(fs.readdirSync(f).filter(n=>/^[a-f0-9-]{36}-\d{8}\.json$/.test(n)).map(n=>n.slice(0,36)));
  fail(ids.size<=1,'Mais de um workflow para o mesmo pedido; reconciliar.');
  return ids.size?ctx.host.latest([...ids][0]):null;
 }
 function blocked(q,reason){return {geral:true,compoundWorkflow:true,raiz:q.nativeRoot,texto:q.objective,pode:false,token:h([q.projectId,q.handoffId,q.objective,reason]),itens:[],rotulo:'Objetivo funcional composto',arquivos:0,clarificationRequired:true,missingFields:[reason],recusa:reason,resumo:reason};}
 async function plan(q,{resumeId=null}={}){
  fail(I.classifyCompound(q.objective),'Intencao composta nao reconhecida');
  if(!q.projectId||!q.handoffId)return blocked(q,'Vincule o pedido ao projeto original e a fonte Git antes de planejar.');
  const c=context(q);if(!c)return blocked(q,'Vincule fonte de trabalho com manifesto ao projeto original; nao analisar instalacao.');
  let cp=head(c);if(resumeId!==null)fail(cp&&cp.checkpoint.workflowId===resumeId,'Workflow de conciliacao ausente ou divergente; nao criar novo.');if(!cp)cp=await c.host.workflow.start({scope:c.host.scope,goals:['functionalPipeline']});
  const workflow=await c.host.workflow.view(cp);return {...blocked(q,'Plano composto preservado sem autorizacao para alterar codigo.'),arquivos:c.info.code,token:h([workflow.workflowId,workflow.scopeDigest,q.objective]),workflow,missingFields:['Referencias locais autorizadas ou provedor de mineracao.','Implementacao funcional independente, integracao e QA exigem provedores e provas verificaveis.']};
 }
 async function step(q,workflowId,role){
  fail(uuid.test(workflowId)&&ROLES.includes(role),'Etapa nao autorizada');const c=context(q);fail(c,'Fonte vinculada indisponivel');
  let cp=head(c);fail(cp&&cp.checkpoint.workflowId===workflowId,'Workflow/objetivo divergente');
  let v=await c.host.workflow.view(cp),s=v.steps.find(x=>x.role===role);fail(s,'Etapa nao registrada');
  if(s.status!=='verified'){
   if(s.status==='ready_for_native'){const r=await c.host.workflow.reserve(cp,role);cp=r.checkpoint}
   else fail(['reserved','unknown'].includes(s.status)&&v.active?.role===role,'Etapa bloqueada, nao executar.');
   const r=await c.host.executeReserved(cp);
   if(r.unknown){cp=await c.host.workflow.reconcileUnknown(cp,r.reason);return {workflow:await c.host.workflow.view(cp),unknown:true,executionConfirmed:false,codeChanged:false}}
   cp=await c.host.workflow.record(cp,r.receiptId);v=await c.host.workflow.view(cp);s=v.steps.find(x=>x.role===role);
  }
  fail(s.status==='verified'&&uuid.test(s.receiptId),'Observacao nao verificada');
  const o=c.host.readObservation(s.receiptId);
  return {workflow:v,observation:{workflowId,scopeDigest:v.scopeDigest,role,receiptId:s.receiptId,observationId:W.digest(o),projectId:q.projectId,handoffId:q.handoffId,objective:q.objective,root:q.nativeRoot,state:'verified',sourceSha:c.info.manifestSha,metric:role==='inventory'?{files:o.observedCount,symbols:o.observed.symbols.length,limited:o.observed.limited}:{...o.metrics},executionConfirmed:false,codeChanged:false}};
 }
 return {plan,step};
}
module.exports={createCompoundMesa};