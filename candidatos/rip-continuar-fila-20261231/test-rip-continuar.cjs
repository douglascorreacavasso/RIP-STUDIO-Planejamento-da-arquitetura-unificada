'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),p=require('node:path'),crypto=require('node:crypto');
const stage=process.env.RIP_CONT_STAGE,base=process.env.RIP_SOURCE_DIR||p.join(process.env.LOCALAPPDATA,'Programs','RIP Studio Alpha10 Piloto','resources','app','src');
const api=require(p.join(stage,'rip-project-dialogue-view.js')),Core=require(p.join(base,'rip-dialogue-core.cjs')),ME=require(p.join(base,'mesas','melhorar.cjs'));
const root=p.join(stage,'synthetic-source'),profile=p.join(stage,'synthetic-profile');fs.mkdirSync(root);fs.mkdirSync(profile);
const html='<!doctype html><html lang="pt-BR"><head><title>Teste</title></head><body><main>Projeto de teste</main></body></html>';
fs.writeFileSync(p.join(root,'index.html'),html);
const c={id:'local-fixture',local:true,root,final:{existe:true},nome:'Fixture',passos:[],canonicalProjectId:'local-fixture'},store=Core.createStore(profile);
const service=Core.createService({store,listCases:async()=>[c],handlers:{improve:async()=>({state:'ui_plan_ready'})}});
let calls=[],stateEvents=[],planCount=0;
const ctrl=api.create({dialogue:async(m,d)=>{calls.push(m);switch(m){case 'state':return service.state(d.id);case 'turn':return service.turn(d.id,d.message);case 'selectObjective':return service.selectObjective(d.id,d.requestId,d.resume)}},mesas:async(m,d)=>{calls.push(m);
if(m==='selecionarProjeto')return {key:'test-fix',caminho:root};
if(m!=='planejar')throw Error('unexpected');
planCount++;const b=await service.native.validateForPlanning({projectId:c.id,handoffId:d.handoffId,objective:d.texto,nativeKey:d.key,nativeRoot:root});
try{const plan=await ME.planejar({alvo:root,texto:d.texto},{memArq:p.join(stage,'mem.json'),locais:{}});const rec=service.native.recordPlan(b,plan);return {...plan,dialogueState:rec.state}}
catch(e){service.native.releasePlanning(b);throw e}
},legacy:async()=>null});
ctrl.subscribe((id,s)=>stateEvents.push([id,s.state,s.busy===true]));
(async()=>{
 let r=await ctrl.resume(c);assert.equal(r.state,'empty');assert.equal(planCount,0);
 const opened=await service.turn(c.id,'crie uma calculadora');assert.equal(opened.intent,'improve');assert.equal(opened.conversation.pending.phase,'prepared');
 const pending=ctrl.resume(c),dup=await ctrl.resume(c);assert.equal(dup.state,'busy');r=await pending;
 console.log('real native result',r.state,r.message);assert.ok(['ready','blocked','closed'].includes(r.state));assert.equal(planCount,1);assert.ok(stateEvents.some(x=>x[1]==='planning'&&x[2]));assert.ok(!calls.includes('melhorar'));assert.equal(fs.readFileSync(p.join(root,'index.html'),'utf8'),html);
 const persisted=await service.state(c.id);assert.equal(persisted.conversation.objectives.length,1);assert.ok(!persisted.conversation.handoffs.some(x=>x.executionConfirmed));const count=planCount;await ctrl.resume(c);assert.equal(planCount,count);
 assert.equal(api.phaseState({phase:'native_clarification_required',missingFields:['Fonte independente','Autorização']}).state,'blocked');
 for(const phase of ['native_planning','native_executing','native_execution_uncertain','native_verifying','native_verification_uncertain','native_verification_ready'])assert.equal(api.phaseState({phase}).state,'blocked');
 assert.equal(api.rowState({...c,reviewOnly:true}).state,'blocked');assert.equal(api.rowState({...c,sourceAlias:true}).state,'blocked');assert.equal(api.rowState({...c,root:'D:\\test'}).state,'blocked');assert.equal(api.rowState({...c,final:{existe:false}}).state,'blocked');
 assert.equal(api.rowState({local:false,id:'httrack',marco:true}).state,'closed');
 let before=calls.length;await ctrl.resume({...c,reviewOnly:true});assert.equal(calls.length,before);
 let side=0;const qreader=api.create({dialogue:async()=>({project:{id:c.id},conversation:{projectId:c.id,pending:null,objectives:[{open:true,requestId:'1'},{open:true,requestId:'2'}]},available:['improve']}),mesas:async()=>{side++;throw Error('never')}});
 assert.equal((await qreader.resume(c)).state,'blocked');assert.equal(side,0);
 console.log(JSON.stringify({nativeState:persisted.conversation.objectives[0].phase,receipts:persisted.conversation.handoffs.length,checks:20,planCalls:planCount,events:stateEvents,sourceUnchanged:true,executionStarted:false}));
})().catch(e=>{console.error(e);process.exitCode=1});
