"use strict";
const fs=require("node:fs"),crypto=require("node:crypto");
const types=Object.freeze({room:["perimeter","space"],door:["wall","opening","placement","openClose","passage"],light:["nativeSource","nativeConfig"],chair:["nativeSeat","agentUse","access"],solid:["nativeCollision","access"],food:["nativeReference","healthRest2x","xpBounded","unlimitedLocal"]});
const needed={room:1,door:1,light:1,chair:4,solid:1,food:1};
function audit(model,body,bindings){
 const reasons=[];if(!Array.isArray(model.nos))throw Error("Modelo sem nós");const nodes=new Map(),seen=new Set(),occupied=new Map(),counts={};
 for(let i=0;i<model.nos.length;i++)nodes.set(i,model.nos[i]?.nome);
 if(bindings?.sha256!==crypto.createHash("sha256").update(body).digest("hex"))reasons.push("revisao do modelo sem vínculo verificado");
 if(!/^[0-9a-f]{64}$/.test(bindings?.assemblySha256??""))reasons.push("contrato sem revisão da assembly nativa");
 const candidates={};for(const [k,re] of Object.entries({door:/porta|door/i,light:/lamp|light|luz|lantern|window|janela/i,chair:/chair|seat|cadeira|stool|banco/i,solid:/table|mesa|counter|balc|shelf/i})){candidates[k]=[...nodes].filter(([,v])=>re.test(v??"")).map(([id,name])=>({id,name}));}
 const rows=bindings?.entities??[];
 if(!Array.isArray(rows)||rows.length>5000)throw Error("Lista de vínculos inválida");
 for(const v of rows){
  const req=Object.hasOwn(types,v.kind)?types[v.kind]:null;if(!req||typeof v.id!=="string"||seen.has(v.id)||!nodes.has(v.node)){reasons.push("categoria, ID único ou nó não verificado");continue;}seen.add(v.id);
  counts[v.kind]=(counts[v.kind]??0)+1;
  for(const k of req)if(typeof v.evidence?.[k]!=="string"||!/^[0-9a-f]{64}$/.test(v.evidence[k]))reasons.push(v.id+": sem prova "+k);
  if(["door","chair","solid"].includes(v.kind)){if(!Array.isArray(v.cells)||v.cells.length===0){reasons.push(v.id+": sem células verificadas");continue;}
   for(const cell of v.cells){const p=Array.isArray(cell)&&cell.length===2&&cell.every(Number.isSafeInteger)?JSON.stringify(cell):null;if(!p){reasons.push(v.id+": célula inválida");continue;}const owner=occupied.get(p);if(owner&&owner!==v.id)reasons.push(v.id+": conflito com "+owner+" em "+p);else occupied.set(p,v.id);}
  }
 }
 for(const [k,n] of Object.entries(needed))if((counts[k]??0)<n)reasons.push(k+": necessita "+n+" vínculo(s), recebeu "+(counts[k]??0));
 return {schema:"rip-room-contract/1",staticOnly:true,readyForNativeQa:reasons.length===0,applyAllowed:false,modelNodes:nodes.size,candidates,counts,reasons};
}
if(require.main===module){const[, ,model,bind]=process.argv;try{if(!model)throw Error("Uso: modelo.rmodelo.json [vínculos.json]");const body=fs.readFileSync(model);const r=audit(JSON.parse(body),body,bind?JSON.parse(fs.readFileSync(bind,"utf8")):null);console.log(JSON.stringify(r,null,2));if(!r.readyForNativeQa)process.exitCode=1;}catch(e){console.error(e.message);process.exitCode=2;}}
module.exports={audit,types};