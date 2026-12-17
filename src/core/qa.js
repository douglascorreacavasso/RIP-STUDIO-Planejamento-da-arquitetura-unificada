"use strict";
function createQA(C,A){
 const object=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
 const scalar=x=>x===null||typeof x==="boolean"||typeof x==="number"&&Number.isFinite(x)||typeof x==="string"&&x.length<=100000;
 const id=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{1,64}$/.test(x);
 const normalize=graph=>C.project({schema:"rip-project/1",graph,cells:[],code:""}).graph;
 function values(raw){
  if(!object(raw)||Object.keys(raw).length>200)throw Error("Mapa de valores inválido");
  const entries=Object.entries(raw);if(entries.some(([k,v])=>!id(k)||!scalar(v)))throw Error("ID ou valor inválido");
  return Object.fromEntries(entries);
 }
 function restore(raw){
  if(!object(raw)||raw.schema!=="rip-regression/1"||typeof raw.name!=="string"||!raw.name.trim()||raw.name.length>120||!Array.isArray(raw.cases)||raw.cases.length<1||raw.cases.length>100)throw Error("Suíte inválida");
  const seen=new Set(),cases=raw.cases.map(c=>{
   if(!object(c)||!id(c.id)||seen.has(c.id))throw Error("Caso inválido ou duplicado");seen.add(c.id);
   const inputs=values(c.inputs),expected=values(c.expected);
   if(!Object.keys(expected).length)throw Error("Saídas esperadas obrigatórias");
   return {id:c.id,inputs,expected};
  });
  const out={schema:"rip-regression/1",name:raw.name.trim(),cases};
  if(JSON.stringify(out).length>1000000)throw Error("Suíte acima do limite");return out;
 }
 function run(graph,raw){
  const g=normalize(graph),suite=restore(raw),{nodes}=C.validate(g);
  if(!g.nodes.some(n=>n.kind==="output"))throw Error("Fluxo sem saída");
  if(g.nodes.length*suite.cases.length>20000)throw Error("Limite de execução");
  let size=0;
  function check(actual,expected){
   const a=Object.keys(actual),b=Object.keys(expected);
   return a.length===b.length&&b.every(k=>Object.hasOwn(actual,k)&&actual[k]===expected[k]);
  }
  const cases=suite.cases.map(c=>{
   const unknown=Object.keys(c.inputs).some(k=>nodes.get(k)?.kind!=="constant");
   const row={id:c.id,modes:[]};
   for(const mode of ["eager","demand"]){
    let r;
    try{
     if(unknown)throw Error("Entrada não é constante do fluxo");
     const candidate={nodes:g.nodes.map(n=>n.kind==="constant"&&Object.hasOwn(c.inputs,n.id)?{...n,value:c.inputs[n.id]}:n),edges:g.edges};
     const out=(mode==="eager"?C.execute:A.executeDemand)(candidate);
     const actual=Object.fromEntries(out.outputs.map(o=>[o.id,o.value]));
     r={mode,status:check(actual,c.expected)?"passou":"falhou",actual};
    }catch(e){r={mode,status:"erro",error:String(e.message).slice(0,500)};}
    size+=JSON.stringify(r).length;if(size>1500000)throw Error("Relatório acima do limite; reduza casos");
    row.modes.push(r);
   }
   row.status=row.modes.every(m=>m.status==="passou")?"passou":row.modes.some(m=>m.status==="erro")?"erro":"falhou";
   return row;
  });
  return {schema:"rip-regression-result/1",suite:suite.name,total:cases.length,passed:cases.filter(c=>c.status==="passou").length,failed:cases.filter(c=>c.status==="falhou").length,errors:cases.filter(c=>c.status==="erro").length,cases,scope:"comparação escalar estrita (0 e -0 equivalentes); ambos os modos devem passar; resultados observados não provam correção geral"};
 }
 function document(raw){
  const p=C.project(raw),g=p.graph,ids=new Map(g.nodes.map((n,i)=>[n.id,"N"+(i+1)])),missing=[];
  for(const n of g.nodes)for(const port of C.kinds[n.kind])if(!g.edges.some(e=>e.to===n.id&&e.port===port))missing.push({node:ids.get(n.id),port});
  let validation="válido";
  try{C.validate(g);}catch{validation="rascunho ou ciclo inválido";}
  const types=Object.create(null);
  for(const n of g.nodes)types[n.kind]=(types[n.kind]??0)+1;
  const nodes=g.nodes.map(n=>({id:ids.get(n.id),kind:n.kind,ports:[...C.kinds[n.kind]],...(n.kind==="constant"?{type:n.value===null?"null":typeof n.value}:{})}));
  const edges=g.edges.map(e=>({from:ids.get(e.from),to:ids.get(e.to),port:e.port}));
  const summary={schema:"rip-structural-doc/1",validation,metrics:{nodes:nodes.length,edges:edges.length,cells:p.cells.length,codeCharacters:p.code.length,outputs:nodes.filter(n=>n.kind==="output").length},types,nodes,edges,missing,scope:"metadados estruturais; sem valores, nomes originais, textos das células ou código; não executa projeto"};
  const mermaid=["flowchart TD",...nodes.map(n=>`  ${n.id}["${n.id} · ${n.kind}"]`),...edges.map(e=>`  ${e.from} -->|${e.port}| ${e.to}`)].join("\n")+"\n";
  const md=["# Documentação estrutural RIP","",`Validação: ${validation}.`,"",`Nós: ${nodes.length} | Conexões: ${edges.length} | Células visuais: ${p.cells.length} | Caracteres de código: ${p.code.length} | Saídas: ${summary.metrics.outputs}`,"","## Inventário","","| Nó | Operação | Tipo de constante |","|---|---|---|",...nodes.map(n=>`| ${n.id} | ${n.kind} | ${n.type??"—"} |`),"","## Entradas ausentes","",...(missing.length?missing.map(m=>`- ${m.node}.${m.port}`):["Nenhuma porta ausente. Isso não comprova validade ou execução."]),"","## Diagrama","","```mermaid",mermaid.trimEnd(),"```","","Nota: "+summary.scope+"."].join("\n")+"\n";
  return {summary,mermaid,markdown:md};
 }
 function sample(){return {schema:"rip-regression/1",name:"Multiplicação de exemplo",cases:[{id:"original",inputs:{},expected:{o:6}},{id:"alterado",inputs:{a:4,b:5},expected:{o:20}}]};}
 return {restore,run,document,sample};
}
const RIPQA=createQA(typeof module!=="undefined"&&module.exports?require("./core.js"):globalThis.RIPCore,typeof module!=="undefined"&&module.exports?require("./advanced.js"):globalThis.RIPAdvanced);
if(typeof module!=="undefined"&&module.exports)module.exports=RIPQA;else globalThis.RIPQA=RIPQA;
