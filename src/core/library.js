"use strict";
function createLibrary(C,T){
 const empty=()=>({schema:"rip-library/1",items:[]});
 const idOk=x=>typeof x==="string"&&/^[a-zA-Z0-9_-]{1,64}$/.test(x);
 function payload(raw){
  const p=C.project({schema:"rip-project/1",graph:raw?.graph,cells:raw?.cells,layout:raw?.layout,code:""});
  if(p.graph.nodes.length){C.validate(p.graph);if(!p.graph.nodes.some(n=>n.kind==="output"))throw Error("Componente de fluxo precisa de saída");}
  if(!p.graph.nodes.length&&!p.cells.length)throw Error("Componente vazio");
  return {graph:p.graph,cells:p.cells,layout:p.layout};
 }
 function restore(raw){
  if(!raw||raw.schema!=="rip-library/1"||!Array.isArray(raw.items)||raw.items.length>30)throw Error("Biblioteca inválida");
  const ids=new Set();
  const items=raw.items.map(item=>{
   if(!item||!idOk(item.id)||ids.has(item.id)||!Array.isArray(item.versions)||!item.versions.length||item.versions.length>10)throw Error("Componente inválido");
   ids.add(item.id);return {id:item.id,versions:item.versions.map((v,i)=>{
    if(!v||v.version!==i+1||typeof v.name!=="string"||!v.name.trim()||v.name.length>100)throw Error("Versão inválida");
    return {version:v.version,name:v.name,payload:payload(v.payload)};
   })};
  });const state={schema:"rip-library/1",items};
  if(JSON.stringify(state).length>2000000)throw Error("Biblioteca excede limite");return state;
 }
 function save(raw,id,name,project){
  const s=restore(raw);if(!idOk(id)||typeof name!=="string"||!name.trim()||name.length>100)throw Error("ID/nome inválido");
  let item=s.items.find(x=>x.id===id);
  if(!item){if(s.items.length>=30)throw Error("Limite de componentes");item={id,versions:[]};s.items.push(item);}
  if(item.versions.length>=10)throw Error("Limite de versões; exporte e crie novo ID");
  item.versions.push({version:item.versions.length+1,name:name.trim(),payload:payload(project)});return restore(s);
 }
 function insert(raw,id,version,project){
  const s=restore(raw),v=s.items.find(x=>x.id===id)?.versions.find(x=>x.version===version);if(!v)throw Error("Versão não localizada");
  const p=C.project(project),source=v.payload;
  if(p.graph.nodes.length+source.graph.nodes.length>200||p.graph.edges.length+source.graph.edges.length>400||p.cells.length+source.cells.length>500)throw Error("Limite do projeto");
  const used=new Set(p.graph.nodes.map(n=>n.id)),map=new Map();let serial=1;
  for(const n of source.graph.nodes){let key;do{key="lib_"+serial++;}while(used.has(key));used.add(key);map.set(n.id,key);}
  const graph={nodes:p.graph.nodes.concat(source.graph.nodes.map(n=>({...n,id:map.get(n.id)}))),edges:p.graph.edges.concat(source.graph.edges.map(e=>({from:map.get(e.from),to:map.get(e.to),port:e.port})))};
  const layout=T.layout(p.graph,p.layout),positions=T.layout(source.graph,source.layout);
  const bottom=p.graph.nodes.length?Math.max(...Object.values(layout).map(x=>x.y))+240:0;
  for(const n of source.graph.nodes){const pos=positions[n.id];layout[map.get(n.id)]={x:pos.x,y:Math.min(10000,pos.y+bottom)};}
  return C.project({...p,graph,layout,cells:p.cells.concat(source.cells)});
 }
 function remove(raw,id){const s=restore(raw);s.items=s.items.filter(x=>x.id!==id);return s;}
 return {empty,restore,save,insert,remove};
}
const RIPLibrary=createLibrary(typeof module!=="undefined"&&module.exports?require("./core.js"):globalThis.RIPCore,typeof module!=="undefined"&&module.exports?require("./tools.js"):globalThis.RIPTools);
if(typeof module!=="undefined"&&module.exports)module.exports=RIPLibrary;else globalThis.RIPLibrary=RIPLibrary;
