"use strict";
function createKnowledge(C,A){
 const empty=()=>({schema:"rip-knowledge/1",entries:[]});
 function topology(graph){
  C.validate(graph);const ids=graph.nodes.map(n=>n.id).sort(),lookup=new Map(ids.map((id,i)=>[id,i]));
  return JSON.stringify({nodes:ids.map(id=>graph.nodes.find(n=>n.id===id).kind),edges:graph.edges.map(e=>[lookup.get(e.from),lookup.get(e.to),e.port]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2].localeCompare(b[2]))});
 }
 function restore(raw){
  if(!raw||raw.schema!=="rip-knowledge/1"||!Array.isArray(raw.entries)||raw.entries.length>40)throw Error("Memória inválida");
  const seen=new Set();const entries=raw.entries.map(e=>{if(!e||typeof e.key!=="string"||e.key.length>20000||seen.has(e.key)||!Array.isArray(e.runs)||e.runs.length>30)throw Error("Entrada inválida");seen.add(e.key);
   const obj=JSON.parse(e.key);if(!Array.isArray(obj.nodes)||!Array.isArray(obj.edges)||obj.nodes.length>200||obj.edges.length>400||obj.nodes.some(k=>!Object.hasOwn(C.kinds,k)))throw Error("Topologia inválida");
   const graph={nodes:obj.nodes.map((kind,i)=>({id:String(i).padStart(3,"0"),kind,...(kind==="constant"?{value:0}:{})})),edges:obj.edges.map(a=>{if(!Array.isArray(a)||a.length!==3||!Number.isInteger(a[0])||!Number.isInteger(a[1])||a[0]<0||a[1]<0||a[0]>=obj.nodes.length||a[1]>=obj.nodes.length)throw Error("Aresta inválida");return {from:String(a[0]).padStart(3,"0"),to:String(a[1]).padStart(3,"0"),port:a[2]};})};
   if(topology(graph)!==e.key)throw Error("Topologia não canônica");
   const runs=e.runs.map(r=>{if(!r||!["equivalent","divergent","inconclusive"].every(k=>Number.isInteger(r[k])&&r[k]>=0&&r[k]<=25)||r.equivalent+r.divergent+r.inconclusive<1||r.equivalent+r.divergent+r.inconclusive>25||!Number.isInteger(r.demandOnly)||r.demandOnly<0||r.demandOnly>r.inconclusive)throw Error("Evidência inválida");return {equivalent:r.equivalent,divergent:r.divergent,inconclusive:r.inconclusive,demandOnly:r.demandOnly};});return {key:e.key,runs};});
  return {schema:"rip-knowledge/1",entries};
 }
 function investigate(graph){
  const key=topology(graph),candidates=[graph],seen=new Set([JSON.stringify(graph.nodes)]);
  // One-variable perturbations, no external access, no changes to original.
  for(const n of graph.nodes.filter(x=>x.kind==="constant")){
   const vs=typeof n.value==="boolean"?[!n.value]:typeof n.value==="number"?[0,1,-1,n.value+1]:typeof n.value==="string"?["","RIP"]:[];for(const value of vs){
    if(candidates.length>=25)break;
    if(typeof value==="number"&&!Number.isFinite(value))continue;
    const g={nodes:graph.nodes.map(x=>x.id===n.id?{...x,value}:{...x}),edges:graph.edges.map(x=>({...x}))},fingerprint=JSON.stringify(g.nodes);
    if(!seen.has(fingerprint)){seen.add(fingerprint);candidates.push(g);}
   }
  }
  const count={equivalent:0,divergent:0,inconclusive:0,demandOnly:0};
  for(const g of candidates){const r=A.compareModes(g);if(r.equivalent===true)count.equivalent++;else if(r.equivalent===false)count.divergent++;else{count.inconclusive++;if(r.demand.ok&&!r.eager.ok)count.demandOnly++;}}
  return {key,count,scope:"variações locais de uma constante por vez; não prova equivalência geral"};
 }
 function remember(raw,graph){const s=restore(raw),r=investigate(graph);let e=s.entries.find(e=>e.key===r.key);if(!e){e={key:r.key,runs:[]};s.entries.push(e);}e.runs.push(r.count);e.runs=e.runs.slice(-30);s.entries=s.entries.slice(-40);return {state:restore(s),report:r};}
 function scan(raw){return restore(raw).entries.map((e,i)=>{const total={equivalent:0,divergent:0,inconclusive:0,demandOnly:0};for(const r of e.runs)for(const k of Object.keys(total))total[k]+=r[k];return {index:i+1,runs:e.runs.length,...total,verdict:total.divergent?"contradição encontrada":total.inconclusive?"investigar casos inconclusivos":"sem divergência nos casos executados",scope:"contagem de execuções, não amostra independente"};});}
 return {empty,topology,restore,investigate,remember,scan};
}
const RIPKnowledge=createKnowledge(typeof module!=="undefined"&&module.exports?require("./core.js"):globalThis.RIPCore,typeof module!=="undefined"&&module.exports?require("./advanced.js"):globalThis.RIPAdvanced);
if(typeof module!=="undefined"&&module.exports)module.exports=RIPKnowledge;else globalThis.RIPKnowledge=RIPKnowledge;
