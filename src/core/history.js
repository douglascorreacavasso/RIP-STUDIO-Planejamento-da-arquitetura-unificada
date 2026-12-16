"use strict";
function createHistory(C){
 const empty=()=>({schema:"rip-history/1",next:1,items:[]});
 const max=12,budget=2000000;
 function project(p){return C.project(p);}
 function restore(raw){
  if(!raw||raw.schema!=="rip-history/1"||!Number.isSafeInteger(raw.next)||raw.next<1||raw.next>=Number.MAX_SAFE_INTEGER||!Array.isArray(raw.items)||raw.items.length>max)throw Error("Histórico inválido");
  let last=0;const items=raw.items.map(i=>{if(!i||!Number.isSafeInteger(i.id)||i.id<=last||i.id>=raw.next||typeof i.label!=="string"||!i.label.trim()||i.label.length>120||!Number.isSafeInteger(i.at)||i.at<0||i.at>8640000000000000)throw Error("Ponto de restauração inválido");last=i.id;return {id:i.id,label:i.label,at:i.at,project:project(i.project)};});
  const s={schema:"rip-history/1",next:raw.next,items};if(JSON.stringify(s).length>budget)throw Error("Histórico acima do limite");return s;
 }
 function save(raw,p,label,at){
  const s=restore(raw);if(typeof label!=="string"||!label.trim()||label.length>120||!Number.isSafeInteger(at)||at<0||at>8640000000000000)throw Error("Nome ou data inválidos");
  const item={id:s.next,label:label.trim(),at,project:project(p)};
  if(s.items.length===max)throw Error("Limite de 12 pontos; exporte e exclua um ponto antes de continuar");
  return restore({...s,next:s.next+1,items:[...s.items,item]});
 }
 function remove(raw,id){const s=restore(raw);if(!s.items.some(i=>i.id===id))throw Error("Ponto não localizado");return {...s,items:s.items.filter(i=>i.id!==id)};}
 function recover(raw,id,current,at){
  const s=restore(raw),target=s.items.find(i=>i.id===id);if(!target)throw Error("Ponto não localizado");
  // If the safety checkpoint cannot fit, do not replace the active project.
  const state=save(s,current,"Antes de restaurar #"+id,at);
  return {state,project:project(target.project)};
 }
 return {empty,restore,save,remove,recover};
}
const RIPHistory=createHistory(typeof module!=="undefined"&&module.exports?require("./core.js"):globalThis.RIPCore);
if(typeof module!=="undefined"&&module.exports)module.exports=RIPHistory;else globalThis.RIPHistory=RIPHistory;
