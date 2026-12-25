"use strict";
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),cp=require("node:child_process");
const BASE=__dirname,ROOT=path.resolve(BASE,"../..");
const C=require(path.join(ROOT,"src/core/core.js")),A=require(path.join(ROOT,"src/core/advanced.js")),LG=require(path.join(ROOT,"src/core/learning-graph.js"))();
const REF="86cbb133da7321803ea3219cf6614b8de62d0de8",REV="cb92224c35e9826e7e1dcfdd786a24fbf6295ef5f63b4c767818cc0446bcca75",FPM="18fbd39ecd97fb684c78e3feb5fbd5a5120da4033e0907d592718a4f16771578";
const hash=x=>crypto.createHash("sha256").update(x).digest("hex");
const sort=x=>Array.isArray(x)?x.map(sort):x&&typeof x==="object"?Object.fromEntries(Object.keys(x).sort().map(k=>[k,sort(x[k])])):x;
const canon=x=>JSON.stringify(sort(x)),D=x=>hash(canon(x));
const NATIVE=["core.js","advanced.js","neural.js","learning-graph.js"].map(n=>({name:n,blob:hashGit(fs.readFileSync(path.join(ROOT,"src/core",n)))}));
const EXPECT={"core.js":"2bb42822f3797af53e2c70aeb119003277cd22e7","advanced.js":"726a99f6c3d311a5d7942a9b8fa6975a043488af","neural.js":"045b2e6424f640764d50fc2e18500f223f19a863","learning-graph.js":"d3b55926e5ea4d45fe66b34b704a20c52a3fd352"};
function hashGit(b){return crypto.createHash("sha1").update(Buffer.concat([Buffer.from("blob "+b.length+"\0"),b])).digest("hex")}
const ADAPTER=hash(fs.readFileSync(__filename)),BRIDGE=hash(fs.readFileSync(path.join(BASE,"factory_bridge.py")));
function verifyPins(){
 const m=fs.readFileSync(path.join(BASE,"factory-pins.json"));
 if(hash(m)!==FPM||hash(fs.readFileSync(__filename))!==ADAPTER||hash(fs.readFileSync(path.join(BASE,"factory_bridge.py")))!==BRIDGE)throw Error("pins adulterados");
 for(const r of JSON.parse(m).sources){const b=fs.readFileSync(path.join(BASE,r.name));if(hash(b)!==r.sha256||hashGit(b)!==r.blob)throw Error("fonte fábrica divergente")}
 for(const n of NATIVE)if(hashGit(fs.readFileSync(path.join(ROOT,"src/core",n.name)))!==EXPECT[n.name])throw Error("fonte nativa divergente");
}
verifyPins();
const OPS=new Set(["constant","add","multiply","subtract","divide","concat","upper","lower","trim","length","output","equals","choose","not","and","or"]);
function typed(raw){
 if(!raw||typeof raw!=="object"||Object.keys(raw).sort().join(",")!=="family,goal,graph,source,split")throw Error("contrato");
 if(raw.source!=="synthetic-software-flow"||raw.goal!=="verify_typed_flow"||!["train","holdout"].includes(raw.split)||typeof raw.family!=="string"||!raw.family.startsWith(raw.split+"-"))throw Error("escopo/contexto inválido");
 const g=C.project({schema:"rip-project/1",graph:raw.graph,cells:[],code:""}).graph;
 if(g.nodes.length>40||!g.nodes.some(n=>n.kind==="output")||g.nodes.some(n=>!OPS.has(n.kind)||(n.kind==="constant"&&typeof n.value==="string"&&n.value.length>64)))throw Error("limite/operador do candidato");
 C.validate(g);
 return {...raw,graph:g};
}
function oracle(g){
 const nodes=new Map(g.nodes.map(n=>[n.id,n])),Memo=new Map(),vis=new Set(),rows=[];
 function evalId(id){
  if(Memo.has(id))return Memo.get(id);if(vis.has(id))throw Error("ciclo");
  vis.add(id);const n=nodes.get(id),arg=p=>evalId(g.edges.find(e=>e.to===id&&e.port===p).from),a=n.kind==="constant"?null:arg("a"),b=["add","multiply","subtract","divide","concat","equals","and","or","choose"].includes(n.kind)?arg("b"):null;
  let v;
  if(n.kind==="constant")v=n.value;
  else if(["add","multiply","subtract","divide"].includes(n.kind)){
   if(typeof a!=="number"||typeof b!=="number"||n.kind==="divide"&&b===0)throw Error("numeric invalid");
   v=n.kind==="add"?a+b:n.kind==="multiply"?a*b:n.kind==="subtract"?a-b:a/b;
   rows.push({id,op:n.kind,inputs:[a,b],expected:v});
  }else if(n.kind==="concat"){if(typeof a!=="string"||typeof b!=="string")throw Error("string invalid");v=a+b}
  else if(["upper","lower","trim","length"].includes(n.kind)){if(typeof a!=="string")throw Error("string invalid");v=n.kind==="upper"?a.toUpperCase():n.kind==="lower"?a.toLowerCase():n.kind==="trim"?a.trim():[...a].length}
  else if(n.kind==="equals")v=a===b;
  else if(["and","or","not"].includes(n.kind)){if(typeof a!=="boolean"||n.kind!=="not"&&typeof b!=="boolean")throw Error("bool invalid");v=n.kind==="and"?a&&b:n.kind==="or"?a||b:!a}
  else if(n.kind==="choose"){if(typeof a!=="boolean")throw Error("choice invalid");const c=arg("c");v=a?b:c}
  else if(n.kind==="output")v=a;
  else throw Error("unknown");
  if(typeof v==="number"&&!Number.isFinite(v))throw Error("nonfinite");
  Memo.set(id,v);vis.delete(id);return v;
 }
 for(const n of g.nodes)evalId(n.id);
 return {outputs:g.nodes.filter(n=>n.kind==="output").map(n=>({id:n.id,kind:"output",value:Memo.get(n.id)})).sort((a,b)=>a.id.localeCompare(b.id)),trace:[...Memo].map(([id,value])=>({id,value})),formulas:rows};
}
const outs=x=>canon(x.outputs.map(({id,kind,value})=>({id,kind,value})).sort((a,b)=>a.id.localeCompare(b.id)));
function xyz(g){const n=g.nodes.length,ops=g.nodes.filter(x=>x.kind!=="constant"&&x.kind!=="output"),str=ops.filter(x=>["concat","upper","lower","trim","length"].includes(x.kind)).length;return [n/40,g.edges.length/80,str/Math.max(1,ops.length)]}
function factory(req,profile){const r=cp.spawnSync("python3",[path.join(BASE,"factory_bridge.py")],{input:JSON.stringify(req),encoding:"utf8",timeout:20000,maxBuffer:256*1024,env:{PATH:process.env.PATH,PYTHONDONTWRITEBYTECODE:"1",OPENBLAS_NUM_THREADS:"1",OMP_NUM_THREADS:"1"}});if(r.status!==0||r.error)throw Error("factory rejected: "+String(r.stderr||r.error).slice(0,300));return JSON.parse(r.stdout)}
function profilePath(p){p=path.resolve(p);const allowed=path.join(BASE,"profiles")+path.sep;if(!p.startsWith(allowed))throw Error("candidate profile only");return p}
class Cognition{
 constructor(profile){verifyPins();this.p=profilePath(profile);fs.mkdirSync(this.p,{recursive:true});this.file=path.join(this.p,"memory.json");if(!fs.existsSync(this.file))this.save({schema:"rip-cognitive-r1/1",records:[],nodes:[],edges:[],legacyGraph:LG.empty()})}
 load(){const w=JSON.parse(fs.readFileSync(this.file,"utf8"));if(w.digest!==D(w.state)||w.state.schema!=="rip-cognitive-r1/1")throw Error("memory corruption");LG.restore(w.state.legacyGraph);return w.state}
 save(s){const temp=this.file+".tmp";fs.writeFileSync(temp,JSON.stringify({state:s,digest:D(s)}),{flag:"w"});fs.renameSync(temp,this.file)}
 counts(){const s=this.load();return {records:s.records.length,nodes:s.nodes.length,edges:s.edges.length,legacy:LG.summary(s.legacyGraph)}}
 retrieve(g,type){let s=this.load(),q=xyz(g);const candidates=s.nodes.filter(n=>n.schema==="verified-flow"&&n.outputType===type).map(n=>({...n,distance:Math.sqrt(n.xyz.reduce((z,x,i)=>z+(x-q[i])**2,0))})).map(x=>({...x,score:x.distance/(.1+x.weight)})).sort((a,b)=>a.score-b.score||a.key.localeCompare(b.key));return {xyz:q,ranked:candidates.slice(0,3),selected:candidates[0]?.distance<=.75?candidates[0]:null}}
 admit(raw){verifyPins();const start=process.hrtime.bigint(),c=typed(raw),key=D([REF,REV,ADAPTER,BRIDGE,c]),s=this.load();
  const old=s.records.find(r=>r.key===key);
  if(old){if(old.digest!==D(old.evidence)||old.evidence.key!==key||!old.evidence.approved||old.evidence.nativeDigest!==D(old.evidence.native))throw Error("stale evidence");return {...old.evidence,reused:true,newExecution:false,timingMs:Number(process.hrtime.bigint()-start)/1e6}}
  const expected=oracle(c.graph),order=C.validate(c.graph).order,steps=["identificar","qualificar",...order.map(x=>"node:"+x),"cruzar","revisar","exportar"],edges=steps.slice(1).map((x,i)=>[steps[i],x]);
  const pre=factory({phase:"preflight",steps,edges,formulas:expected.formulas,facts:{source:true,typed:true,isolated:true,pins:true}},this.p);
  const native=C.execute(c.graph),demand=A.executeDemand(c.graph),ok=outs(native)===canon(expected.outputs)&&outs(native)===outs(demand);
  const trace=["identificar","qualificar",...native.trace.map(x=>"node:"+x.id),"cruzar","revisar","exportar"];
  const resultD=D(native),proof=D([key,resultD,pre.revision]),fin=factory({phase:"final",recipe:steps,trace,facts:{oracle:ok,native:true,revision:pre.revision===REV},proof,profile:this.p},this.p);
  if(!fin.approved)throw Error("factory final rejected");
  const outputType=typeof native.outputs[0].value,retrieval=this.retrieve(c.graph,outputType);
  const evidence={key,proof,approved:true,revision:REV,native,nativeDigest:resultD,pre,fin,trace,retrieval,pulse:{nodes:c.graph.nodes.length,edges:c.graph.edges.length,novelty:true,oracleMatch:ok,demandMatch:outs(native)===outs(demand),nativeTrace:native.trace.length},split:c.split,goal:c.goal};
  s.records.push({key,digest:D(evidence),evidence,case:c});
  if(c.split==="train"){const wt=Math.max(.1,Math.min(1,.5+.5*(native.trace.length-differenceTrace(native,demand))/Math.max(1,native.trace.length)));s.nodes.push({key,proof,schema:"verified-flow",outputType,xyz:xyz(c.graph),weight:wt,graph:c.graph});s.edges.push({from:"recipe:"+outputType,to:key,kind:"verified-by",proof});s.legacyGraph=LG.record(s.legacyGraph,{kind:"evidence",projectId:"rip-cognitive-r1",projectLabel:"RIP candidato sintético",courseId:"flow",topic:"typed-workflow",evidence:proof,source:"native-receipt",outcome:"verified",at:s.records.length})}
  this.save(s);return {...evidence,reused:false,newExecution:true,timingMs:Number(process.hrtime.bigint()-start)/1e6}
 }
 compose(goal,queryGraph){if(goal!=="compose_numeric_flow")throw Error("unsupported goal");const q=typed({source:"synthetic-software-flow",split:"holdout",family:"holdout-compose-query",goal:"verify_typed_flow",graph:queryGraph});const sel=this.retrieve(q.graph,"number").ranked;if(sel.length<2)throw Error("insufficient verified recipes");const first=sel[0],second=sel.find(x=>x.key!==first.key&&x.graph.nodes.some(n=>n.kind==="constant"&&typeof n.value==="number"));if(!second)throw Error("no typed matching recipe");
  const a=JSON.parse(JSON.stringify(first.graph)),b=JSON.parse(JSON.stringify(second.graph));const output=a.nodes.find(n=>n.kind==="output"),replace=b.nodes.find(n=>n.kind==="constant"&&typeof n.value==="number");
  const nodes=[...a.nodes.map(n=>({...n,id:"p_"+n.id})),...b.nodes.filter(n=>n.id!==replace.id).map(n=>({...n,id:"q_"+n.id}))],edges=[...a.edges.map(e=>({...e,from:"p_"+e.from,to:"p_"+e.to})),...b.edges.map(e=>({...e,from:e.from===replace.id?"p_"+output.id:"q_"+e.from,to:"q_"+e.to}))];
  const graph={nodes,edges};C.validate(graph);
  const result=this.admit({source:"synthetic-software-flow",split:"holdout",family:"holdout-composed",goal:"verify_typed_flow",graph});return {approved:result.approved,newGraph:graph,priorProofs:[first.proof,second.proof],retrieval:sel.map(n=>({key:n.key,weight:n.weight,score:n.score})),result}}
}
function differenceTrace(a,b){return Math.max(0,a.trace.length-b.trace.length)}
module.exports={Cognition,typed,oracle,verifyPins,BASE,ROOT};
