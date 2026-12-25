"use strict";
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),cp=require("node:child_process");
const {Cognition,typed,oracle,BASE,ROOT}=require("./cognitive.cjs");
const C=require(path.join(ROOT,"src/core/core.js")),A=require(path.join(ROOT,"src/core/advanced.js")),NN=require(path.join(ROOT,"src/core/neural.js"));
const P=path.join(BASE,"profiles","qa-r1");if(fs.existsSync(P))throw Error("preserve old QA");const c=new Cognition(P),checks={};
function gate(k,fn){try{checks[k]={pass:!!fn()}}catch(e){checks[k]={pass:false,error:e.message}}return checks[k].pass}
function reject(fn){try{fn();return false}catch{return true}}
function dig(o){return crypto.createHash("sha256").update(JSON.stringify(o)).digest("hex")}
function make(i){let text=i>=12,split=i%12<8?"train":"holdout",a=text?" S"+i+" ":i+2,b=text?"item-"+i:i+3,op=text?(i%2?"concat":"concat"):(i%2?"multiply":"add");let nodes=[{id:"a",kind:"constant",value:a},{id:"b",kind:"constant",value:b},{id:"m",kind:op},{id:"o",kind:"output"}],edges=[{from:"a",to:"m",port:"a"},{from:"b",to:"m",port:"b"},{from:"m",to:"o",port:"a"}];if(i%3===0)nodes.push({id:"unused",kind:"constant",value:i});return {source:"synthetic-software-flow",split,family:split+(text?"-text":"-numeric"),goal:"verify_typed_flow",graph:{nodes,edges}}}
const cases=Array.from({length:24},(_,i)=>make(i)),res=[];
for(const q of cases)res.push(c.admit(q));
gate("native_24_exact",()=>res.every(r=>r.approved&&r.pulse.oracleMatch&&r.pulse.demandMatch&&r.newExecution));
gate("four_factories_real_trace",()=>res.every(r=>r.pre.order.length===4&&r.fin.order.length===3&&r.fin.recipe.conforme));
gate("holdout_graph_separate",()=>c.counts().nodes===16&&c.counts().edges===16&&c.counts().legacy.events===16);
gate("native_pulses_persist",()=>c.load().records.every(r=>r.evidence.pulse.novelty&&r.evidence.pulse.nativeTrace>0));
gate("retrieval_weighted",()=>c.retrieve(cases[0].graph,"number").selected&&new Set(c.load().nodes.map(n=>n.weight)).size>1);
const before=JSON.stringify(c.counts()),warm=cases.slice(0,12).map(q=>c.admit(q));
gate("exact_reuse_no_new_execution",()=>warm.every((r,i)=>r.reused&&!r.newExecution&&r.nativeDigest===res[i].nativeDigest)&&JSON.stringify(c.counts())===before);
const closed=new Cognition(P);gate("reopen_receipt",()=>closed.admit(cases[0]).reused&&JSON.stringify(closed.counts())===before);
const child=cp.spawnSync(process.execPath,["-e","const {Cognition}=require('./cognitive.cjs');const c=new Cognition(process.argv[1]);const r=c.admit(JSON.parse(process.argv[2]));console.log(JSON.stringify({reused:r.reused,newExecution:r.newExecution,counts:c.counts()}))",P,JSON.stringify(cases[0])],{cwd:BASE,encoding:"utf8"});
gate("separate_process_reopen",()=>child.status===0&&JSON.parse(child.stdout).reused&&!JSON.parse(child.stdout).newExecution&&JSON.stringify(c.counts())===before);
let invalid={...cases[0],source:"private-data"};gate("scope_refusal_no_graph",()=>reject(()=>c.admit(invalid))&&JSON.stringify(c.counts())===before);
invalid=JSON.parse(JSON.stringify(cases[0]));invalid.graph.edges[0].from="m";gate("cycle_refusal_no_graph",()=>reject(()=>c.admit(invalid))&&JSON.stringify(c.counts())===before);
invalid=JSON.parse(JSON.stringify(cases[0]));invalid.graph.nodes[0].value="bad";gate("type_refusal_no_graph",()=>reject(()=>c.admit(invalid))&&JSON.stringify(c.counts())===before);
invalid=JSON.parse(JSON.stringify(cases[0]));invalid.graph.nodes[2].kind="divide";invalid.graph.nodes[1].value=0;gate("zero_refusal_no_graph",()=>reject(()=>c.admit(invalid))&&JSON.stringify(c.counts())===before);
const pin=path.join(BASE,"factory-pins.json"),raw=fs.readFileSync(pin);
try{fs.appendFileSync(pin," ");gate("pin_tamper_no_graph",()=>reject(()=>c.admit(cases[0]))&&JSON.stringify(c.counts())===before)}finally{fs.writeFileSync(pin,raw)}
const mem=fs.readFileSync(c.file);try{const body=JSON.parse(mem);body.state.records[0].evidence.approved=false;fs.writeFileSync(c.file,JSON.stringify(body));gate("memory_corrupt_rejected",()=>reject(()=>c.admit(cases[0])))}finally{fs.writeFileSync(c.file,mem)}
gate("restored_cache_exact",()=>c.admit(cases[0]).reused);
const co=c.compose("compose_numeric_flow",cases[0].graph);gate("new_typed_composition",()=>co.approved&&co.priorProofs[0]!==co.priorProofs[1]&&co.result.native.outputs.length===2&&co.result.fin.recipe.conforme&&c.counts().nodes===16);
gate("unknown_composition_goal_rejected",()=>reject(()=>c.compose("unknown",cases[0].graph)));
const stats=v=>{v=[...v].sort((a,b)=>a-b);return{n:v.length,p50:(v[5]+v[6])/2,p95:v[11]}};
const direct=cases.slice(0,12).map(q=>{const t=process.hrtime.bigint();C.execute(q.graph);return Number(process.hrtime.bigint()-t)/1e6});
const coldS=stats(res.slice(0,12).map(r=>r.timingMs)),warmS=stats(warm.map(r=>r.timingMs)),bench={coldAdmission:coldS,repeatVerifiedEvidence:warmS,directNative:stats(direct),warmGainPercent:(1-warmS.p50/coldS.p50)*100};
gate("exact_evidence_reuse_speed",()=>bench.warmGainPercent>=50);
// MLP on actual native eager/demand success/exact equivalence, never assigned execution control.
function neuralRow(set,i){const seed=(set===0?1000:set===1?2000:3000)+i,y=i%2===0,first=seed/1000,base={nodes:[{id:"a",kind:"constant",value:first},{id:"b",kind:"constant",value:i+1},{id:"m",kind:"add"},{id:"o",kind:"output"},{id:"z",kind:"constant",value:y?1:0},{id:"q",kind:"divide"}],edges:[{from:"a",to:"m",port:"a"},{from:"b",to:"m",port:"b"},{from:"m",to:"o",port:"a"},{from:"a",to:"q",port:"a"},{from:"z",to:"q",port:"b"}]};
 if(set===1){base.nodes.find(n=>n.id==="m").kind="multiply";}
 if(set===2){base.nodes.find(n=>n.id==="m").kind="subtract";}
 let label=0;try{const v=C.execute(base),w=A.executeDemand(base);label=JSON.stringify(v.outputs)===JSON.stringify(w.outputs)?1:0}catch{}
 const strong=(()=>{try{oracle(base);return 1}catch{return 0}})();
 return {x:[first,i/20,base.nodes.filter(n=>n.kind==="constant"&&n.value===0).length,base.nodes.length/40,base.nodes.filter(n=>["multiply","subtract"].includes(n.kind)).length/40],y:label,strong,graphDigest:dig(base),family:["train-add","validation-multiply","holdout-subtract"][set]};
}
const train=Array.from({length:40},(_,i)=>neuralRow(0,i)),val=Array.from({length:20},(_,i)=>neuralRow(1,i)),test=Array.from({length:20},(_,i)=>neuralRow(2,i));
gate("neural_disjoint_graphs_inputs",()=>new Set([...train,...val,...test].map(x=>x.graphDigest)).size===80&&new Set([...train,...val,...test].map(x=>JSON.stringify(x.x))).size===80);
const n=NN.train({schema:"rip-neural-dataset/1",inputs:5,train:train.map(({x,y})=>({x,y})),validation:val.map(({x,y})=>({x,y}))},{hidden:6,epochs:150,seed:42,rate:.08});
const model=NN.restore(n.model),check=dig(model),pred=test.map(r=>({...r,pred:NN.predict(model,r.x)})),after=dig(NN.restore(model));
const acc=pred.filter(r=>r.pred.label===r.y).length/pred.length,strongAcc=pred.filter(r=>r.strong===r.y).length/pred.length;
gate("neural_checkpoint_frozen",()=>check===after&&pred.length===20);
gate("neural_quality_no_regression",()=>acc>=.9&&acc>=strongAcc);
const proof={source:"86cbb133da7321803ea3219cf6614b8de62d0de8",checks,bench,counts:c.counts(),composition:{proofs:co.priorProofs,output:co.result.native.outputs},neural:{train:40,validation:20,independent:20,checkpoint:check,checkpoint_after:after,accuracy:acc,strong:strongAcc,majority:.5,active:false,modelQuality:acc>=.9&&acc>=strongAcc},candidateCoreApproved:Object.values(checks).every(x=>x.pass),promoted:false};
for(const [n,o] of Object.entries({"proof-core.json":proof,"neural-evidence.json":{model,pred,train:train.map(r=>({x:r.x,y:r.y,graphDigest:r.graphDigest})),validation:val.map(r=>({x:r.x,y:r.y,graphDigest:r.graphDigest})),active:false},"case-receipts.json":cases.map((q,i)=>({case:q,result:res[i]}))}))fs.writeFileSync(path.join(BASE,n),JSON.stringify(o,null,2),{flag:"wx"});
console.log(JSON.stringify(proof,null,2));