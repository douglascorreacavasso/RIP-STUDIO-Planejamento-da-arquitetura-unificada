'use strict';
// Main-only workflow/checkpoint candidate. No fs, network, shell, require of target code or dispatch implementation.
const {createHash,createHmac,randomUUID,timingSafeEqual}=require('node:crypto');
const SCHEMA='rip.typed-workflow/1', SHA=/^[a-f0-9]{64}$/;
const NATIVE=Object.freeze({
 inventory:{route:'native:estudo.inspect',mode:'observe',effect:'read_only',kind:'source_inventory'},
 moduleMap:{route:'native:core/architecture.graph',mode:'observe',effect:'read_only',kind:'static_module_map'},
 architecture:{route:'rip:mesas/arquitetura',mode:'observe',effect:'read_only',kind:'endpoint_inventory'},
 referenceStudy:{route:'rip:mesa/study7',mode:'observe',effect:'profile_index',kind:'reference_inventory'},
 generalPlan:{route:'rip:mesas/planejar',mode:'plan',effect:'read_only',kind:'native_general_plan'},
 generalApply:{route:'rip:mesas/melhorar',mode:'apply',effect:'transaction',kind:'native_general_transaction'},
 contractPlan:{route:'rip:mesas/planejar',mode:'plan',effect:'read_only',kind:'native_contract_plan'},
 contractApply:{route:'rip:mesas/melhorar',mode:'apply',effect:'transaction',kind:'native_contract_transaction'},
 registeredPlan:{route:'rip:mesas/planejar',mode:'plan',effect:'read_only',kind:'registered_plan'},
 registeredApply:{route:'rip:mesas/melhorar',mode:'apply',effect:'transaction',kind:'registered_transaction'},
 documentaryObservation:{route:'rip:mesas/observarDocumental',mode:'observe',effect:'confirmed_read',kind:'documentary_observation'},
 documentaryReport:{route:'rip:mesas/gerarRelatoriosEstudo',mode:'report',effect:'confirmed_profile_write',kind:'documentary_report'}
});
Object.values(NATIVE).forEach(Object.freeze);
const MISSING=Object.freeze({
 functionalClone:'Falta provedor de implementacao clean-room, contrato de comportamento e provas independentes. Replica de arquivos e clone-scan nao atendem.',
 broadIntegration:'Falta provedor de integracao ampla com diff multi-modulo, testes e rollback. Contratos escalares puros nao equivalem.',
 projectQA:'Falta provedor QA do projeto para fixture/runtime e criterio de paridade; diagnostico estrutural ou provas locais nao equivalem.'
});
function check(ok,msg){if(!ok)throw Error(msg)}
function obj(x){return !!x&&typeof x==='object'&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype}
function exact(x,ks){return obj(x)&&Object.keys(x).length===ks.length&&ks.every(k=>Object.hasOwn(x,k))}
function id(x){return typeof x==='string'&&/^[A-Za-z0-9_.:-]{1,128}$/.test(x)}
function hash(x){return typeof x==='string'&&SHA.test(x)}
function canon(x){if(x===null||typeof x==='string'||typeof x==='boolean')return JSON.stringify(x);if(Number.isSafeInteger(x))return String(x);if(Array.isArray(x))return '['+x.map(canon).join(',')+']';check(obj(x),'Objeto JSON invalido');return '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canon(x[k])).join(',')+'}'}
const digest=x=>createHash('sha256').update(canon(x)).digest('hex'), clone=x=>JSON.parse(canon(x));
const STAGES={
 inventory:{title:'Inventariar fontes proprias do alvo',deps:[]},
 architecture:{title:'Inventariar endpoints e arquitetura restrita',deps:[]},
 moduleMap:{title:'Mapa estatico ESM em lotes nativos',deps:[]},
 referenceStudy:{title:'Estudar referencias locais autorizadas',deps:[]},
 functionalClone:{title:'Implementar capacidade funcional independente',deps:['inventory','moduleMap','referenceStudy']},
 broadIntegration:{title:'Integrar capacidades funcionais no alvo',deps:['functionalClone']},
 projectQA:{title:'Validar paridade e regressao do projeto',deps:['broadIntegration']},
 generalPlan:{title:'Planejar melhoria geral nativa',deps:['inventory']},
 generalApply:{title:'Aplicar correcao geral comprovada e aprovada',deps:['generalPlan']},
 contractPlan:{title:'Planejar contrato de dois endpoints puros',deps:['architecture']},
 contractApply:{title:'Aplicar contrato aprovado com recibo',deps:['contractPlan']},
 registeredPlan:{title:'Planejar integracao registrada especifica',deps:['inventory']},
 registeredApply:{title:'Aplicar integracao registrada aprovada',deps:['registeredPlan']},
 documentaryObservation:{title:'Consultar provedor documental registrado',deps:[]},
 documentaryReport:{title:'Emitir relatorio de estudo registrado',deps:['documentaryObservation']}
};
const GOALS=Object.freeze({
 functionalPipeline:['inventory','moduleMap','referenceStudy','functionalClone','broadIntegration','projectQA'],
 nativeGeneralPlanning:['inventory','generalPlan'],
 nativeGeneralCorrection:['inventory','generalPlan','generalApply'],
 pureContract:['architecture','contractPlan','contractApply'],
 registeredIntegration:['inventory','registeredPlan','registeredApply'],
 documentary:['documentaryObservation','documentaryReport']
});
Object.values(GOALS).forEach(Object.freeze);
function scopeOf(s){
 check(exact(s,['projectId','handoffId','objective','rootIdentity','sourceSha','referenceIds','contractSha','registeredId','documentationProviderId']),'Escopo invalido');
 check(id(s.projectId)&&id(s.handoffId)&&typeof s.objective==='string'&&s.objective.trim()===s.objective&&s.objective.length>=1&&s.objective.length<=5000&&hash(s.rootIdentity)&&hash(s.sourceSha),'Escopo incompleto');
 check(Array.isArray(s.referenceIds)&&s.referenceIds.length<=20&&s.referenceIds.every(id)&&new Set(s.referenceIds).size===s.referenceIds.length,'Referencias invalidas');
 check(s.contractSha===null||hash(s.contractSha),'Contrato invalido');
 check(s.registeredId===null||id(s.registeredId),'Registro invalido');
 check(s.documentationProviderId===null||id(s.documentationProviderId),'Provedor invalido');
 return clone(s);
}
function createWorkflow({secret,resolveBinding,validateScope,verifyReceipt,compareAndSwap,now=Date.now}={}){
 check(Buffer.isBuffer(secret)&&secret.length>=32,'Chave privada persistente do host obrigatoria');
 for(const f of [resolveBinding,validateScope,verifyReceipt,compareAndSwap,now])check(typeof f==='function','Host incompleto');
 const sign=s=>createHmac('sha256',secret).update(canon(s)).digest('hex');
 function seal(s){return {checkpoint:clone(s),mac:sign(s)}}
 function open(b){
  check(exact(b,['checkpoint','mac'])&&hash(b.mac),'Checkpoint invalido');
  const s=clone(b.checkpoint);check(s.schema===SCHEMA&&timingSafeEqual(Buffer.from(b.mac,'hex'),Buffer.from(sign(s),'hex')),'Checkpoint adulterado');
  return s;
 }
 async function commit(s,previous){const b=seal(s);check(await compareAndSwap({workflowId:s.workflowId,expectedRevision:previous,checkpoint:b})===true,'Checkpoint obsoleto ou concorrente');return b}
 function defs(goals){check(Array.isArray(goals)&&goals.length&&goals.length<=Object.keys(GOALS).length&&goals.every(g=>Object.hasOwn(GOALS,g))&&new Set(goals).size===goals.length,'Objetivos tipados invalidos');return [...new Set(goals.flatMap(g=>GOALS[g]))]}
 function inputGap(role,s){
  if(role==='referenceStudy'&&!s.scope.referenceIds.length)return 'Nenhuma sessao local de referencia autorizada; mineracao remota nao registrada.';
  if(role.startsWith('contract')&&!s.scope.contractSha)return 'Contrato explicito, endpoints, fallback e casos A/B revisados obrigatorios.';
  if(role.startsWith('registered')&&!s.scope.registeredId)return 'Integracao registrada e correspondencia exata de escopo ausentes.';
  if(role.startsWith('documentary')&&!s.scope.documentationProviderId)return 'Provedor documental registrado e estudos autorizados ausentes.';
  return null;
 }
 async function binding(s,role){
  const n=NATIVE[role];if(!n)return null;
  const b=await resolveBinding({scope:clone(s.scope),currentSourceSha:s.currentSourceSha,role});
  if(b===null)return null;
  check(exact(b,['id','role','route','nativeSourceSha','scopeDigest','sourceSha','confirmedScope'])&&id(b.id)&&b.role===role&&b.route===n.route&&hash(b.nativeSourceSha)&&b.scopeDigest===s.scopeDigest&&b.sourceSha===s.currentSourceSha&&b.confirmedScope===true,'Binding nativo divergente');
  return clone(b);
 }
 async function view(b){
  const s=open(b),out=[];
  for(const step of s.steps){
   const spec=STAGES[step.role],base={role:step.role,title:spec.title,dependsOn:spec.deps.filter(d=>s.steps.some(x=>x.role===d)),status:step.status,receiptId:step.receiptId||null,detail:step.detail||null};
   if(step.status!=='pending'){out.push(base);continue}
   const gap=inputGap(step.role,s),blocked=base.dependsOn.filter(d=>s.steps.find(x=>x.role===d).status!=='verified');
   if(MISSING[step.role]){out.push({...base,status:'capability_missing',detail:MISSING[step.role],blockedOn:blocked});continue}
   if(gap){out.push({...base,status:'input_required',detail:gap,blockedOn:blocked});continue}
   if(blocked.length){out.push({...base,status:'dependency_pending',blockedOn:blocked});continue}
   if(NATIVE[step.role]?.mode==='apply'&&s.steps.find(x=>x.role===spec.deps[0])?.planSourceSha!==s.currentSourceSha){out.push({...base,status:'stale_plan',detail:'Fonte foi alterada depois do plano; novo planejamento autorizado obrigatorio.'});continue}
   if(s.active){out.push({...base,status:'waiting_active',detail:'Outra etapa aguarda comprovacao.'});continue}
   const reg=await binding(s,step.role);
   if(!reg){out.push({...base,status:'native_binding_required',detail:'Abra/autorize a sessao ou contrato na mesa nativa; sem chamada por caminhos livres.'});continue}
   out.push({...base,status:'ready_for_native',route:NATIVE[step.role].route,mode:NATIVE[step.role].mode,effect:NATIVE[step.role].effect,bindingId:reg.id});
  }
  return {workflowId:s.workflowId,revision:s.revision,scopeDigest:s.scopeDigest,currentSourceSha:s.currentSourceSha,steps:out,verifiedCount:out.filter(x=>x.status==='verified').length,total:out.length,complete:out.every(x=>x.status==='verified'),active:s.active?{role:s.active.role,id:s.active.dispatchId}:null};
 }
 async function start({scope,goals}){
  scope=scopeOf(scope);const roles=defs(goals);check(await validateScope({scope,currentSourceSha:scope.sourceSha})===true,'Projeto, fontes ou objetivo nao reconhecidos pelo host');
  const s={schema:SCHEMA,workflowId:randomUUID(),revision:0,scope,scopeDigest:digest(scope),currentSourceSha:scope.sourceSha,goals:[...goals],steps:roles.map(role=>({role,status:'pending'})),active:null,events:[],createdAt:now()};
  return commit(s,null);
 }
 async function reserve(b,role){
  const s=open(b);check(!s.active,'Operacao ativa ou resultado desconhecido; conciliar antes de repetir');
  const step=s.steps.find(x=>x.role===role);check(step?.status==='pending','Etapa nao pendente');
  const v=await view(b),vstep=v.steps.find(x=>x.role===role);check(vstep?.status==='ready_for_native','Etapa nao pronta: '+vstep?.status);
  check(await validateScope({scope:s.scope,currentSourceSha:s.currentSourceSha})===true,'Escopo/fonte mudou antes de reservar');
  const bindingNow=await binding(s,role);check(bindingNow&&bindingNow.id===vstep.bindingId,'Binding mudou antes da reserva');
  const dispatch={workflowId:s.workflowId,role,dispatchId:randomUUID(),scopeDigest:s.scopeDigest,sourceSha:s.currentSourceSha,binding:bindingNow,parentPlanToken:NATIVE[role].mode==='apply'?s.steps.find(x=>x.role===STAGES[role].deps[0])?.nativePlanToken||null:null,requiresNativeConfirmation:['apply','report'].includes(NATIVE[role].mode)||NATIVE[role].effect==='confirmed_read',createdAt:now()};
  const before=s.revision;s.revision++;s.active=dispatch;step.status='reserved';s.events.push({event:'reserved',role,dispatchId:dispatch.dispatchId,at:now()});
  const checkpoint=await commit(s,before);return {checkpoint,dispatch:clone(dispatch)}; // host invokes ONLY the existing native operation, via normal confirmation
 }
 async function record(b,receiptId){
  const s=open(b),a=s.active;check(a&&id(receiptId),'Reserva ativa e recibo obrigatorios');
  check(!s.steps.some(x=>x.receiptId===receiptId),'Recibo ja consumido');
  const st=s.steps.find(x=>x.role===a.role);check(st?.status==='reserved'||st?.status==='unknown','Etapa ativa divergente');
  const r=await verifyReceipt({receiptId,dispatch:clone(a),scope:clone(s.scope)}); // authoritative host lookup, not UI booleans
  check(exact(r,['receiptId','dispatchId','scopeDigest','bindingId','nativeSourceSha','kind','outcome','evidenceSha','proofCount','nativeConfirmed','beforeSha','afterSha','nativePlanToken','transactionId','detail'])&&r.receiptId===receiptId&&r.dispatchId===a.dispatchId&&r.scopeDigest===s.scopeDigest&&r.bindingId===a.binding.id&&r.nativeSourceSha===a.binding.nativeSourceSha&&r.kind===NATIVE[a.role].kind&&hash(r.evidenceSha)&&Number.isSafeInteger(r.proofCount)&&r.proofCount>=0&&typeof r.nativeConfirmed==='boolean'&&r.beforeSha===a.sourceSha&&hash(r.afterSha)&&typeof r.detail==='string'&&r.detail.length<=500,'Recibo nativo nao correlacionado');
  check(['verified','abstained','rejected','no_effect','unknown'].includes(r.outcome),'Resultado nativo invalido');
  check(r.nativePlanToken===null||id(r.nativePlanToken),'Token de plano invalido');check(r.transactionId===null||id(r.transactionId),'Recibo transacional invalido');
  const role=a.role,n=NATIVE[role];
  if(r.outcome==='unknown'){const prev=s.revision;s.revision++;st.status='unknown';st.detail=r.detail;s.events.push({event:'unknown',role,receiptId,at:now()});return commit(s,prev)}
  check(r.outcome==='verified'&&n.mode==='apply'?r.afterSha!==r.beforeSha:r.afterSha===r.beforeSha,'Efeito na fonte diverge do contrato da etapa');
  if(r.outcome==='verified'){
    check(r.proofCount>0,'Verificacao sem prova');if(a.requiresNativeConfirmation)check(r.nativeConfirmed===true,'Confirmacao nativa ausente');
    if(n.mode==='plan')check(r.nativePlanToken!==null&&r.transactionId===null,'Plano sem token nativo ou com transacao indevida');
    if(n.mode==='apply'){
      const parent=s.steps.find(x=>x.role===STAGES[role].deps[0]);check(parent?.nativePlanToken&&r.nativePlanToken===parent.nativePlanToken&&r.transactionId!==null&&r.nativeConfirmed===true,'Aplicacao nao correlacionada ao plano e transacao');
    }else check(r.transactionId===null,'Recibo transacional inesperado');
  }else check(r.transactionId===null,'Falha com transacao exige conciliacao, nao fechar etapa');
  check(await validateScope({scope:s.scope,currentSourceSha:r.afterSha})===true,'Identidade/source atual nao confere com recibo');
  const prev=s.revision;s.revision++;st.status=r.outcome==='verified'?'verified':r.outcome==='no_effect'?'cancelled':r.outcome;st.receiptId=receiptId;st.evidenceSha=r.evidenceSha;st.detail=r.detail;st.nativePlanToken=r.nativePlanToken;if(n.mode==='plan'&&st.status==='verified')st.planSourceSha=r.afterSha;s.currentSourceSha=r.afterSha;s.active=null;s.events.push({event:st.status,role,receiptId,evidenceSha:r.evidenceSha,at:now()});
  return commit(s,prev);
 }
 async function reconcileUnknown(b,reason){
  const s=open(b);check(s.active&&typeof reason==='string'&&reason.length&&reason.length<=500,'Reserva ou motivo invalido');
  const st=s.steps.find(x=>x.role===s.active.role),prev=s.revision;s.revision++;st.status='unknown';st.detail=reason;s.events.push({event:'unknown',role:st.role,at:now()});return commit(s,prev)
 }
 return Object.freeze({start,view,reserve,record,reconcileUnknown});
}
module.exports={createWorkflow,NATIVE,GOALS,MISSING,digest};
