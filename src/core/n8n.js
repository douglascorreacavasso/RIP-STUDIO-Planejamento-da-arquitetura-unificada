"use strict";
function createN8n(C){
 const object=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
 const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
 const allowedKeys=(o,keys)=>object(o)&&Object.keys(o).every(k=>keys.includes(k));
 const typeName=s=>typeof s==="string"&&/^[A-Za-z0-9_@./-]{1,140}$/.test(s);
 function parse(text){if(typeof text!=="string"||text.length>1000000)throw Error("JSON acima do limite");const raw=JSON.parse(text);inspect(raw);return raw;}
 function inspect(raw){
  if(!object(raw)||!Array.isArray(raw.nodes)||raw.nodes.length<1||raw.nodes.length>200||!object(raw.connections))throw Error("Fluxo n8n inválido");
  const names=new Map(),nodes=raw.nodes.map((n,i)=>{
   if(!object(n)||typeof n.name!=="string"||!n.name.trim()||n.name.length>200||names.has(n.name)||!typeName(n.type))throw Error("Nó inválido ou nome duplicado");
   const id="n"+(i+1);names.set(n.name,id);return {id,type:n.type,version:typeof n.typeVersion==="number"&&Number.isFinite(n.typeVersion)?n.typeVersion:null,disabled:n.disabled===true,hasCredentials:own(n,"credentials"),position:Array.isArray(n.position)&&n.position.length===2&&n.position.every(x=>typeof x==="number"&&Number.isFinite(x)&&Math.abs(x)<=100000)?[...n.position]:null};
  });
  const edges=[];for(const [name,channels] of Object.entries(raw.connections)){
   if(!names.has(name)||!object(channels))throw Error("Origem de conexão desconhecida");
   for(const [channel,outputs] of Object.entries(channels)){
    if(!typeName(channel)||!Array.isArray(outputs)||outputs.length>100)throw Error("Canal inválido");
    for(const [output,links] of outputs.entries()){
     if(!Array.isArray(links))throw Error("Saída inválida");
     for(const l of links){if(!object(l)||!names.has(l.node)||!typeName(l.type)||!Number.isInteger(l.index)||l.index<0||l.index>99)throw Error("Destino de conexão inválido");edges.push({from:names.get(name),to:names.get(l.node),channel,output,inputType:l.type,input:l.index});if(edges.length>400)throw Error("Conexões acima do limite");}
    }
   }
  }
  const incoming=new Map(nodes.map(n=>[n.id,0])),adj=new Map(nodes.map(n=>[n.id,[]]));for(const e of edges){incoming.set(e.to,incoming.get(e.to)+1);adj.get(e.from).push(e.to);}
  const q=nodes.filter(n=>incoming.get(n.id)===0).map(n=>n.id);let visited=0;while(q.length){const id=q.shift();visited++;for(const to of adj.get(id)){incoming.set(to,incoming.get(to)-1);if(incoming.get(to)===0)q.push(to);}}
  return {schema:"rip-n8n-inspection/1",nodes,edges,cyclic:visited!==nodes.length,scope:"Topologia anonimizada por IDs; parâmetros, nomes originais, credenciais e código não exportados."};
 }
 function convert(raw){
  const report=inspect(raw);
  const reject=message=>({supported:false,reason:message,report});
  if(report.nodes.length!==2||report.edges.length!==1||report.cyclic)return reject("Conversão limitada a Manual Trigger → Edit Fields, sem ramificações.");
  if(raw.active===true||raw.pinData&&Object.keys(raw.pinData).length||raw.settings&&Object.keys(raw.settings).some(k=>k!=="executionOrder"))return reject("Configuração ou dados fixados não suportados.");
  const ti=raw.nodes.findIndex(n=>n.type==="n8n-nodes-base.manualTrigger"),si=raw.nodes.findIndex(n=>n.type==="n8n-nodes-base.set");
  if(ti<0||si<0)return reject("Tipo de nó não suportado.");
  const t=raw.nodes[ti],s=raw.nodes[si],e=report.edges[0];
  if(e.from!==report.nodes[ti].id||e.to!==report.nodes[si].id||e.channel!=="main"||e.inputType!=="main"||e.output!==0||e.input!==0)return reject("Conexão não suportada.");
  const nodeKeys=["id","name","type","typeVersion","position","parameters","disabled","notes","notesInFlow"];
  if(![t,s].every(n=>allowedKeys(n,nodeKeys)&&n.disabled!==true)||t.typeVersion!==1||![3.3,3.4,3.5].includes(s.typeVersion)||!allowedKeys(t.parameters??{},[]))return reject("Versão, credenciais ou configuração de nó não suportada.");
  const p=s.parameters;
  if(!allowedKeys(p,["mode","assignments","includeOtherFields","options"])||p.mode!==undefined&&p.mode!=="manual"||p.includeOtherFields!==undefined&&p.includeOtherFields!==false||!allowedKeys(p.options??{},[])||!allowedKeys(p.assignments,["assignments"])||!Array.isArray(p.assignments.assignments)||p.assignments.assignments.length<1||p.assignments.assignments.length>50)return reject("Apenas atribuições fixas escalares, sem opções adicionais.");
  const fields=[],seen=new Set();for(const a of p.assignments.assignments){
   if(!allowedKeys(a,["id","name","type","value"])||typeof a.name!=="string"||!/^[A-Za-z_][A-Za-z0-9_]{0,63}$/.test(a.name)||["__proto__","prototype","constructor"].includes(a.name)||seen.has(a.name))return reject("Campo inválido, duplicado ou composto.");
   const v=a.value;
   if(!(a.type==="string"&&typeof v==="string"&&v.length<=10000&&!v.startsWith("=")&&!v.includes("{{")||a.type==="number"&&typeof v==="number"&&Number.isFinite(v)||a.type==="boolean"&&typeof v==="boolean"))return reject("Expressão, valor ou tipo não suportado.");
   seen.add(a.name);fields.push({name:a.name,value:v});
  }
  const nodes=[],edges=[],layout={},mapping=[];fields.forEach((f,i)=>{const id="v"+(i+1),out="o"+(i+1);nodes.push({id,kind:"constant",value:f.value},{id:out,kind:"output"});edges.push({from:id,to:out,port:"a"});layout[id]={x:25,y:30+i*180};layout[out]={x:260,y:30+i*180};mapping.push({field:f.name,output:out});});
  const project=C.project({schema:"rip-project/1",graph:{nodes,edges},cells:[],code:"",layout});C.validate(project.graph);
  return {supported:true,report,project,mapping,scope:"Projeção escalar equivalente somente para as atribuições fixas aceitas; não reproduz o runtime completo n8n."};
 }
 function sample(){return {nodes:[{name:"Manual Trigger",type:"n8n-nodes-base.manualTrigger",typeVersion:1,parameters:{},position:[0,0]},{name:"Edit Fields",type:"n8n-nodes-base.set",typeVersion:3.4,parameters:{assignments:{assignments:[{name:"quantidade",type:"number",value:42},{name:"ativo",type:"boolean",value:true},{name:"mensagem",type:"string",value:"RIP"}]},options:{}},position:[200,0]}],connections:{"Manual Trigger":{main:[[{node:"Edit Fields",type:"main",index:0}]]}}};}
 return {parse,inspect,convert,sample};
}
const RIPN8n=createN8n(typeof module!=="undefined"&&module.exports?require("./core.js"):globalThis.RIPCore);
if(typeof module!=="undefined"&&module.exports)module.exports=RIPN8n;else globalThis.RIPN8n=RIPN8n;
