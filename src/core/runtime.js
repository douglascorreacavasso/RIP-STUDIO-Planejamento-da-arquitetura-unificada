"use strict";
function createRuntime(C,A){
 const blank=()=>({schema:"rip-queue/1",jobs:[],history:[],sequence:0});
 const isTime=x=>Number.isSafeInteger(x)&&x>=0&&x<=8640000000000000;
 const idOk=x=>typeof x==="string"&&/^[a-zA-Z0-9_-]{1,64}$/.test(x);
 function graphCopy(graph){const g=C.project({schema:"rip-project/1",graph,cells:[],code:""}).graph;C.validate(g);if(!g.nodes.some(n=>n.kind==="output"))throw Error("Fluxo precisa de saída");return g;}
 function restore(raw){
  if(!raw||raw.schema!=="rip-queue/1"||!Array.isArray(raw.jobs)||raw.jobs.length>20||!Array.isArray(raw.history)||raw.history.length>100||!Number.isSafeInteger(raw.sequence)||raw.sequence<0||raw.sequence>Number.MAX_SAFE_INTEGER-100)throw Error("Fila inválida");
  const ids=new Set(),seqs=new Set();
  const jobs=raw.jobs.map(j=>{if(!j||!idOk(j.id)||ids.has(j.id)||!["once","interval","event"].includes(j.kind)||!["eager","demand"].includes(j.mode)||typeof j.enabled!=="boolean"||!isTime(j.nextAt)||!Number.isSafeInteger(j.interval)||j.interval<0||j.kind==="interval"&&(j.interval<1000||j.interval>86400000)||j.kind!=="interval"&&j.interval!==0)throw Error("Tarefa inválida");ids.add(j.id);return {id:j.id,kind:j.kind,mode:j.mode,enabled:j.enabled,nextAt:j.nextAt,interval:j.interval,graph:graphCopy(j.graph)};});
  const history=raw.history.map(h=>{if(!h||!idOk(h.job)||!Number.isSafeInteger(h.seq)||h.seq<1||h.seq>raw.sequence||seqs.has(h.seq)||!isTime(h.at)||!isTime(h.due)||!["ok","error"].includes(h.status)||!Number.isSafeInteger(h.nodes)||h.nodes<0||h.nodes>200||!Number.isSafeInteger(h.skipped)||h.skipped<0||h.skipped>200)throw Error("Histórico inválido");seqs.add(h.seq);return {job:h.job,seq:h.seq,at:h.at,due:h.due,status:h.status,nodes:h.nodes,skipped:h.skipped};});
  const clean={schema:"rip-queue/1",jobs,history,sequence:raw.sequence};
  if(JSON.stringify(clean).length>1000000)throw Error("Fila excede 1 milhão de caracteres");
  return clean;
 }
 function add(raw,spec){const s=restore(raw);if(!spec||s.jobs.length>=20||s.jobs.some(j=>j.id===spec.id))throw Error("ID repetido ou limite de tarefas");s.jobs.push({id:spec.id,kind:spec.kind,mode:spec.mode??"demand",enabled:true,nextAt:spec.nextAt??0,interval:spec.interval??0,graph:spec.graph});return restore(s);}
 function toggle(raw,id,enabled){const s=restore(raw),j=s.jobs.find(j=>j.id===id);if(!j||typeof enabled!=="boolean")throw Error("Tarefa não localizada");j.enabled=enabled;return s;}
 function remove(raw,id){const s=restore(raw);s.jobs=s.jobs.filter(j=>j.id!==id);return s;}
 function run(s,j,now,due){
  let result;try{const r=(j.mode==="demand"?A.executeDemand:C.execute)(j.graph);result={status:"ok",nodes:r.trace.length,skipped:r.skipped?.length??0};}catch{result={status:"error",nodes:0,skipped:0};}
  const record={job:j.id,seq:++s.sequence,at:now,due,...result};s.history.push(record);s.history=s.history.slice(-100);return record;
 }
 function tick(raw,now,budget=5){
  if(!isTime(now)||!Number.isInteger(budget)||budget<1||budget>20)throw Error("Relógio/orçamento inválido");
  const s=restore(raw),executed=[];
  const due=s.jobs.filter(j=>j.enabled&&j.kind!=="event"&&j.nextAt<=now).sort((a,b)=>a.nextAt-b.nextAt||a.id.localeCompare(b.id)).slice(0,budget);
  for(const j of due){const at=j.nextAt;executed.push(run(s,j,now,at));if(j.kind==="once")j.enabled=false;else{const next=at+(Math.floor((now-at)/j.interval)+1)*j.interval;if(!isTime(next))j.enabled=false;else j.nextAt=next;}}
  return {state:restore(s),executed};
 }
 function emit(raw,id,now){if(!isTime(now))throw Error("Relógio inválido");const s=restore(raw),j=s.jobs.find(j=>j.id===id&&j.kind==="event"&&j.enabled);if(!j)throw Error("Evento indisponível");const r=run(s,j,now,now);return {state:restore(s),executed:[r]};}
 return {blank,restore,add,toggle,remove,tick,emit};
}
const RIPRuntime=createRuntime(typeof module!=="undefined"&&module.exports?require("./core.js"):globalThis.RIPCore,typeof module!=="undefined"&&module.exports?require("./advanced.js"):globalThis.RIPAdvanced);
if(typeof module!=="undefined"&&module.exports)module.exports=RIPRuntime;else globalThis.RIPRuntime=RIPRuntime;
