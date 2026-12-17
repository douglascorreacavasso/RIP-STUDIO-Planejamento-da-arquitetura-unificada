"use strict";
function createArchitecture(A){
 const validPath=p=>typeof p==="string"&&p.length<=240&&/^[A-Za-z0-9_.@/-]+$/.test(p)&&p.split("/").every(x=>x&&x!=="."&&x!==".."&&!x.startsWith(".")&&x!=="node_modules")&&/\.(?:m?js)$/.test(p);
 function validate(raw){
  if(!Array.isArray(raw)||raw.length<1||raw.length>60)throw Error("Selecione 1 a 60 arquivos JS/MJS");
  let size=0;const seen=new Set();
  return raw.map(f=>{if(!f||!validPath(f.path)||seen.has(f.path)||typeof f.source!=="string"||f.source.length>100000)throw Error("Arquivo inválido, duplicado ou fora do limite");seen.add(f.path);size+=f.source.length;if(size>500000)throw Error("Limite total de 500 mil caracteres");return {path:f.path,source:f.source};});
 }
 function target(from,spec){
  if(!spec.startsWith("./")&&!spec.startsWith("../"))return {status:"externo",path:null};
  const parts=from.split("/").slice(0,-1);
  for(const s of spec.split("/")){if(s===".")continue;if(s===".."){if(!parts.length)return {status:"fora-da-raiz",path:null};parts.pop();}else if(!s)return {status:"não-suportado",path:null};else parts.push(s);}
  const p=parts.join("/");return validPath(p)?{status:"relativo",path:p}:{status:"não-suportado",path:null};
 }
 function graph(raw,parser){
  const files=validate(raw),known=new Set(files.map(f=>f.path)),nodes=[],edges=[];
  for(const f of files){
   let tree,report;
   try{tree=A.parse(f.source,"module",parser);report=A.inspectTree(tree);}
   catch{nodes.push({path:f.path,status:"erro-de-análise",declarations:0});continue;}
   nodes.push({path:f.path,status:"analisado",declarations:report.declarations.length,astNodes:report.total});
   const stack=[tree];
   while(stack.length){
    const n=stack.pop();if(!n||typeof n.type!=="string")continue;
    let kind=null,spec=null;
    if(["ImportDeclaration","ExportAllDeclaration","ExportNamedDeclaration"].includes(n.type)&&n.source){kind=n.type==="ImportDeclaration"?"import":"reexport";spec=n.source.value;}
    else if(n.type==="ImportExpression"){kind="dynamic";spec=n.source?.type==="Literal"?n.source.value:null;}
    if(kind){
     if(edges.length>=600)throw Error("Limite de 600 dependências");
     const specifier=typeof spec==="string"&&spec.length<=240&&!/[\u0000-\u001f\u007f]/.test(spec)?spec:null;
     const t=specifier===null?{status:"não-suportado",path:null}:target(f.path,specifier);
     const status=t.status==="relativo"?(known.has(t.path)?"resolvido":"ausente"):t.status;
     edges.push({from:f.path,to:status==="resolvido"?t.path:null,kind,status,specifier,expected:status==="ausente"?t.path:null,line:n.loc?.start?.line??null});
    }
    for(const v of Object.values(n)){if(Array.isArray(v)){for(let i=v.length-1;i>=0;i--)if(v[i]&&typeof v[i].type==="string")stack.push(v[i]);}else if(v&&typeof v==="object"&&typeof v.type==="string")stack.push(v);}
   }
  }
  const parsed=new Set(nodes.filter(n=>n.status==="analisado").map(n=>n.path));
  for(const e of edges)if(e.status==="resolvido"&&!parsed.has(e.to))e.status="destino-com-erro";
  const adj=new Map(nodes.map(n=>[n.path,[]]));
  for(const e of edges)if(e.status==="resolvido"&&e.kind!=="dynamic")adj.get(e.from).push(e.to);
  // SCC via mutually reachable sets; bounded to 60 modules.
  function reach(start){const seen=new Set(),q=[...adj.get(start)];while(q.length){const p=q.pop();if(seen.has(p))continue;seen.add(p);q.push(...adj.get(p));}return seen;}
  const reachMap=new Map(nodes.map(n=>[n.path,reach(n.path)])),cycles=[],used=new Set();
  for(const n of nodes){const p=n.path;if(used.has(p)||!reachMap.get(p).has(p))continue;const members=nodes.map(n=>n.path).filter(q=>reachMap.get(p).has(q)&&reachMap.get(q).has(p));members.forEach(q=>used.add(q));cycles.push(members);}
  return {schema:"rip-module-map/1",nodes,edges,cycles,metrics:{files:nodes.length,parsed:parsed.size,parseErrors:nodes.length-parsed.size,resolved:edges.filter(e=>e.status==="resolvido").length,missing:edges.filter(e=>e.status==="ausente").length,external:edges.filter(e=>e.status==="externo").length,cycleGroups:cycles.length},scope:"ES modules com caminhos relativos explícitos .js/.mjs; sem resolução Node, alias, CommonJS, rede ou execução; ciclos apenas em arestas estáticas. Caminhos e especificadores podem conter dados privados."};
 }
 function rename(source,mode,from,to,parser){
  if(typeof from!=="string"||typeof to!=="string"||! /^[A-Za-z_$][\w$]{0,63}$/.test(from)||! /^[A-Za-z_$][\w$]{0,63}$/.test(to)||from===to)throw Error("Nomes de identificadores inválidos");
  const tree=A.parse(source,mode,parser),before=A.convertTree(tree);
  const declarations=tree.body.flatMap(n=>n.type==="VariableDeclaration"?n.declarations:[]).map(d=>d.id.name);
  if(!declarations.includes(from)||declarations.includes(to))throw Error("Constante ausente ou nome em conflito");
  const positions=[],stack=[tree];
  while(stack.length){const n=stack.pop();if(!n||typeof n.type!=="string")continue;
   if(n.type==="Identifier"&&n.name===from){if(!Number.isInteger(n.start)||!Number.isInteger(n.end)||source.slice(n.start,n.end)!==from)throw Error("Identificador com escape ou posição inválida; não alterar");positions.push({start:n.start,end:n.end,line:n.loc?.start?.line??null});}
   for(const v of Object.values(n)){if(Array.isArray(v)){for(const x of v)if(x&&typeof x.type==="string")stack.push(x);}else if(v&&typeof v==="object"&&typeof v.type==="string")stack.push(v);}
  }
  positions.sort((a,b)=>b.start-a.start);let candidate=source;
  for(const p of positions)candidate=candidate.slice(0,p.start)+to+candidate.slice(p.end);
  const after=A.convertTree(A.parse(candidate,mode,parser));
  const sameGraph=JSON.stringify(before.graph.edges)===JSON.stringify(after.graph.edges)&&before.graph.nodes.length===after.graph.nodes.length&&before.graph.nodes.every((n,i)=>{const m=after.graph.nodes[i];return n.id===m.id&&n.kind===m.kind&&(n.kind!=="constant"||Object.is(n.value,m.value));});
  const sameOutputs=before.outputs.length===after.outputs.length&&before.outputs.every((o,i)=>o.id===after.outputs[i].id&&Object.is(o.value,after.outputs[i].value));
  if(!sameGraph||!sameOutputs)throw Error("Refatoração não preserva o IR");
  return {schema:"rip-rename/1",source:candidate,from,to,replacements:positions.reverse(),outputs:after.outputs,verified:true,scope:"renomeação de const no subconjunto escalar puro aceito pelo conversor; IR e saídas iguais; não refatoração geral de escopos JavaScript"};
 }
 const sample=()=>[{path:"app.js",source:"import { valor } from './lib/valor.js';\nexport default valor;"},{path:"lib/valor.js",source:"export const valor = 6;"},{path:"extra.js",source:"export * from './faltando.js';"}];
 return {validate,target,graph,rename,sample};
}
module.exports=createArchitecture(require("./ast.js"));
