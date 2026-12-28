"use strict";
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const ENGINE=path.join(__dirname,"vendor/cain24"),sha=x=>crypto.createHash("sha256").update(x).digest("hex"),hash=x=>sha(JSON.stringify(x));
const R17=require("./vendor/cain24/R17/motores/grafo_aprendizado.js"),lab=require("./vendor/cain24/R17/motores/laboratory.js"),{ReceiverNeural}=require("./receiver-neural.cjs");
const names=["node_fraction","edge_fraction","cycle_fraction","edge_index","style","source_degree","target_degree","other_edges"];
function verifyVendor(){for(const [f,h] of Object.entries(JSON.parse(fs.readFileSync(path.join(ENGINE,"MANIFEST.json"),"utf8")))){if(sha(fs.readFileSync(path.join(ENGINE,f)))!==h)throw Error("CAIN integrity")}
if(sha(fs.readFileSync(path.join(__dirname,"receiver-neural.cjs")))!=="f164cc3c313c01825edbb300bd6d32657405b5c4c8b35492b36f89fe2b8b9d00")throw Error("adapter integrity")}
function dag(nodes,edges){const deg=new Map(nodes.map(n=>[n,0])),adj=new Map(nodes.map(n=>[n,[]]));for(const [a,b] of edges){if(!deg.has(a)||!deg.has(b))return false;deg.set(b,deg.get(b)+1);adj.get(a).push(b)}
const q=nodes.filter(n=>!deg.get(n));let count=0;while(q.length){const n=q.pop();count++;for(const b of adj.get(n))if(deg.set(b,deg.get(b)-1).get(b)===0)q.push(b)}return count===nodes.length}
function proposal(norm,index,style){const nodes=norm.nodes.slice(),edges=norm.edges.filter((_,i)=>i!==index),[a,b]=norm.edges[index],contract=nodes.length;
nodes.push(contract);edges.push([a,contract],[b,contract]);const others=norm.edges.filter((_,i)=>i!==index),preserved=others.every(e=>edges.some(x=>JSON.stringify(x)===JSON.stringify(e)))&&edges.some(x=>x[0]===a&&x[1]===contract)&&edges.some(x=>x[0]===b&&x[1]===contract);
return {index,style,nodes,edges,contract,original:[a,b],dag:dag(nodes,edges),contract_preserved:preserved,semantic_validation:false}}
function planner(count){verifyVendor();const {spawnSync}=require("node:child_process");const actions=Array.from({length:count},(_,i)=>({id:"edge_"+i,role:"edge_"+i,requires:[[0,0,0]],delta:[],assign:[[0,i+1]]}));
for(const [i,id] of ["interface","data_contract"].entries())actions.push({id,role:id,requires:[[0,1,count],[1,0,0]],delta:[],assign:[[1,i+1]]});
const q={version:3,goal:"plan",id:"rip-abstract",context:{domain:"rip-civil-module-dag",initial:[0,0],limits:[count,2],target:[[0,1,count],[1,1,2]],actions,horizon:2},constraints:{budget:60,alternatives:4}};
const r=spawnSync(process.execPath,[path.join(ENGINE,"bridge-r24.cjs")],{encoding:"utf8",input:JSON.stringify({action:"request",request:q,memory:{}}),timeout:10000,env:{...process.env,ELECTRON_RUN_AS_NODE:"1"}});
if(r.status!==0)throw Error("CAIN unavailable");const p=JSON.parse(r.stdout);if(!p.ok||p.result.id!==q.id||p.result.used>60)throw Error("invalid planning");
return p.result.alternatives.map(x=>{const [edge,style]=x.path,i=Number(edge.slice(5));if(!/^edge_[0-9]+$/.test(edge)||i>=count||!["interface","data_contract"].includes(style)||x.path.length!==2)throw Error("invalid plan");return [i,style]})}
function profile(file,rows){
if(path.basename(file)!=="cain-r24-architecture-profile.json"||(fs.existsSync(file)&&fs.lstatSync(file).isSymbolicLink()))throw Error("dedicated profile");
const old=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,"utf8")):{schema:"rip-r24-structural-profile/1",rows:[]};
if(old.schema!=="rip-r24-structural-profile/1"||!Array.isArray(old.rows)||old.rows.length>1000)throw Error("foreign profile");
if(old.neural){const archived=new Map(old.rows.map(e=>[e.receipt,e]));new ReceiverNeural(lab,{receiver:"rip-architecture",project:"abstract-module-graphs",features:names,seed:17,saved:old.neural,verify:e=>{const r=archived.get(e.receipt);return !!r&&r.y===Number(r.dag&&r.contract_preserved)&&r.y===e.y&&r.cycle===e.cycle&&JSON.stringify(r.x)===JSON.stringify(e.x)}})}
const seen=new Set(old.rows.map(e=>e.receipt)),cycle=old.rows.length?old.rows.at(-1).cycle+1:0;
for(const e of rows)if(!seen.has(e.receipt)){old.rows.push({...e,cycle});seen.add(e.receipt)}
const lookup=new Map(old.rows.map(e=>[e.receipt,e])),verify=e=>{const r=lookup.get(e.receipt);return !!r&&e.y===Number(r.dag&&r.contract_preserved)&&e.y===r.y&&e.cycle===r.cycle&&JSON.stringify(e.x)===JSON.stringify(r.x)};
const schema={receiver:"rip-architecture",project:"abstract-module-graphs",features:names,verify,seed:17},n=new ReceiverNeural(lab,schema),g=new R17(schema.receiver,{armazenamento:null,tarefa:"structural-module-validation"});
for(const e of old.rows){n.observe({receiver:schema.receiver,project:schema.project,schema:n.schema,cycle:e.cycle,x:e.x,y:e.y,receipt:e.receipt});g.registrar("cycle",e.style,"structural-check",!!e.y,1,null,e.receipt)}
const exported=n.export(),restored=new ReceiverNeural(lab,{...schema,saved:exported});if(restored.export().sha!==exported.sha)throw Error("restore");
const state={schema:old.schema,rows:old.rows,neural:exported,graph:g.exportarJson()};const tmp=file+"."+crypto.randomUUID()+".tmp";fs.writeFileSync(tmp,JSON.stringify(state),{flag:"wx"});fs.renameSync(tmp,file);
return {status:"cold_start_no_training",samples:old.rows.length,positive:old.rows.filter(e=>e.y).length,negative:old.rows.filter(e=>!e.y).length,initial_sha:exported.initial_sha,profile_sha:exported.sha,restored:true}}
function augment(report,{file=null,plan=planner}={}){
if(!report.cycles.length)return {...report,cain:{status:"normal_no_cycle"}};
const result={...report,cain:{status:"abstention",scope:"abstract DAG, no source execution or editing; semantic contract needs human review",options:[]}};
if(report.metrics.parseErrors||report.metrics.missing||report.nodes.length>12||report.edges.length>24||report.cycles.length!==1||report.edges.some(e=>e.kind==="dynamic"||e.kind==="reexport"||e.status!=="resolvido"))return result;
const ids=new Map(report.nodes.map((n,i)=>[n.path,i])),norm={nodes:[...ids.values()],edges:report.edges.map(e=>[ids.get(e.from),ids.get(e.to)])};
const cycleIds=new Set(report.cycles[0].map(p=>ids.get(p))),choices=norm.edges.map((e,i)=>({e,i})).filter(x=>cycleIds.has(x.e[0])&&cycleIds.has(x.e[1])&&x.e[0]!==x.e[1]).slice(0,4);
if(!choices.length)return result;
try{const rows=[];for(const [i,style] of plan(choices.length)){
const a=proposal(norm,choices[i].i,style),y=Number(a.dag&&a.contract_preserved),x=[norm.nodes.length/12,norm.edges.length/24,cycleIds.size/12,i/4,Number(style==="data_contract"),norm.edges.filter(e=>e[0]===a.original[0]).length/24,norm.edges.filter(e=>e[0]===a.original[1]).length/24,(norm.edges.length-1)/24];
const e={style,dag:a.dag,contract_preserved:a.contract_preserved,x,y};e.receipt=hash({norm,index:a.index,e});rows.push(e);
result.cain.options.push({...a,structural_only:true,verified:!!y,receipt:e.receipt,source_module:report.nodes[a.original[0]].path,target_module:report.nodes[a.original[1]].path})}
if(file&&rows.length)result.cain.profile=profile(file,rows);
if(result.cain.options.some(x=>x.verified))result.cain.status="structural_candidate";
}catch(e){result.cain.status="engine_unavailable";result.cain.options=[]}
return result}
module.exports={augment,dag,proposal,planner,profile};