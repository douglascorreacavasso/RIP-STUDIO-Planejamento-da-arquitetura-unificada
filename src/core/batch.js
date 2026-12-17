"use strict";
function createBatch(C,A,D){
 const obj=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
 const name=x=>typeof x==="string"&&/^[A-Za-z_][A-Za-z0-9_]{0,63}$/.test(x)&&!["__proto__","prototype","constructor"].includes(x);
 const types=["number","string","boolean","null"];
 const type=(v,t)=>t==="null"?v===null:typeof v===t&&(t==="number"?Number.isFinite(v):t==="string"?v.length<=10000:true);
 function restore(raw){
  if(!obj(raw)||raw.schema!=="rip-subflow/1"||!name(raw.name)||!Array.isArray(raw.inputs)||raw.inputs.length>32||!Array.isArray(raw.outputs)||raw.outputs.length<1||raw.outputs.length>32)throw Error("Contrato inválido");
  const graph=C.project({schema:"rip-project/1",graph:raw.graph,cells:[],code:""}).graph,{nodes}=C.validate(graph);
  function ports(xs,kind){const ids=new Set(),names=new Set();return xs.map(p=>{if(!obj(p)||!name(p.name)||names.has(p.name)||ids.has(p.node)||nodes.get(p.node)?.kind!==kind||!types.includes(p.type))throw Error("Porta inválida ou duplicada");ids.add(p.node);names.add(p.name);return {name:p.name,node:p.node,type:p.type};});}
  const inputs=ports(raw.inputs,"constant"),outputs=ports(raw.outputs,"output");
  if(inputs.some(p=>!type(nodes.get(p.node).value,p.type)))throw Error("Tipo padrão da entrada incompatível");
  if(outputs.length!==[...nodes.values()].filter(n=>n.kind==="output").length)throw Error("Mapeie todas as saídas");
  const contract={schema:"rip-subflow/1",name:raw.name,graph,inputs,outputs};
  if(JSON.stringify(contract).length>1000000)throw Error("Contrato acima do limite");
  return contract;
 }
 function create(graph,n,inputs,outputs){return restore({schema:"rip-subflow/1",name:n,graph,inputs,outputs});}
 function runValidated(c,values,mode){
  if(!obj(values)||Object.keys(values).length!==c.inputs.length||c.inputs.some(p=>!Object.hasOwn(values,p.name)||!type(values[p.name],p.type)))throw Error("Entradas ausentes, extras ou com tipo incompatível");
  const overrides=new Map(c.inputs.map(p=>[p.node,values[p.name]]));
  const g={nodes:c.graph.nodes.map(n=>overrides.has(n.id)?{...n,value:overrides.get(n.id)}:n),edges:c.graph.edges};
  const r=(mode==="demand"?A.executeDemand:C.execute)(g),m=new Map(r.outputs.map(o=>[o.id,o.value]));
  return Object.fromEntries(c.outputs.map(p=>{const v=m.get(p.node);if(!type(v,p.type))throw Error("Tipo ou limite da saída incompatível: "+p.name);return [p.name,v];}));
 }
 function run(raw,values,mode="eager"){if(!["eager","demand"].includes(mode))throw Error("Modo inválido");return runValidated(restore(raw),values,mode);}
 function convert(v,t,coerce){
  if(type(v,t))return v;
  if(coerce&&typeof v==="string"){
   if(t==="number"&&/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][-+]?\d+)?$/.test(v.trim())&&Number.isFinite(Number(v)))return Number(v);
   if(t==="boolean"&&["true","false"].includes(v.trim()))return v.trim()==="true";
  }
  throw Error("Valor da coluna incompatível com tipo "+t);
 }
 function batch(raw,table,bindings,options={}){
  const c=restore(raw),t=D.validate(table);
  const mode=options.mode??"eager",onError=options.onError??"continue";
  if(!["eager","demand"].includes(mode)||!["continue","stop"].includes(onError))throw Error("Opções inválidas");
  if(t.rows.length>1000||t.rows.length*c.graph.nodes.length>100000)throw Error("Limite do lote: 1000 linhas e 100000 visitas de nós estimadas");
  if(!obj(bindings)||Object.keys(bindings).length!==c.inputs.length)throw Error("Mapeie todas e somente as entradas");
  const input=c.inputs.map(p=>{const b=Object.hasOwn(bindings,p.name)?bindings[p.name]:null;if(!obj(b)||typeof b.column!=="string"||!t.columns.includes(b.column)||typeof b.coerce!=="boolean")throw Error("Mapeamento inválido: "+p.name);return {...p,index:t.columns.indexOf(b.column),coerce:b.coerce};});
  const columns=["linha","estado","erro",...c.outputs.map(p=>"saida_"+p.name)],rows=[];let passed=0,failed=0,size=0;
  for(let i=0;i<t.rows.length;i++){
   let row;
   try{const values=Object.fromEntries(input.map(p=>[p.name,convert(t.rows[i][p.index],p.type,p.coerce)]));const out=runValidated(c,values,mode);row=[i+1,"ok","",...c.outputs.map(p=>out[p.name])];passed++;}
   catch(e){row=[i+1,"erro",String(e.message).slice(0,500),...c.outputs.map(()=>null)];failed++;}
   size+=JSON.stringify(row).length;if(size>1500000)throw Error("Limite de resultados do lote; reduza a tabela");
   rows.push(row);if(failed&&onError==="stop")break;
  }
  return {schema:"rip-batch-result/1",contract:c.name,mode,onError,total:t.rows.length,processed:rows.length,passed,failed,unprocessed:t.rows.length-rows.length,table:D.validate({columns,rows}),scope:"linhas independentes, sem efeitos externos; índice relativo à tabela de entrada atual"};
 }
 function sample(){
  const g={nodes:[{id:"a",kind:"constant",value:2},{id:"b",kind:"constant",value:3},{id:"m",kind:"multiply"},{id:"o",kind:"output"}],edges:[{from:"a",to:"m",port:"a"},{from:"b",to:"m",port:"b"},{from:"m",to:"o",port:"a"}]};
  return create(g,"Multiplicar_por_3",[{name:"valor",node:"a",type:"number"}],[{name:"resultado",node:"o",type:"number"}]);
 }
 return {create,restore,run,batch,sample};
}
const RIPBatch=createBatch(typeof module!=="undefined"&&module.exports?require("./core.js"):globalThis.RIPCore,typeof module!=="undefined"&&module.exports?require("./advanced.js"):globalThis.RIPAdvanced,typeof module!=="undefined"&&module.exports?require("./data.js"):globalThis.RIPData);
if(typeof module!=="undefined"&&module.exports)module.exports=RIPBatch;else globalThis.RIPBatch=RIPBatch;
