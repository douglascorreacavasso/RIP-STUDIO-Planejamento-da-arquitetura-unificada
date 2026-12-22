"use strict";
const {createHash}=require("node:crypto");
const G=require("./learning-graph.js")();
const ID=/^[A-Za-z][\w:-]{0,79}$/;
const PHP=/^[\w .()/-]{1,220}$/;
const digest=s=>createHash("sha256").update(s).digest("hex");
const lit=n=>n?.type==="Literal"&&typeof n.value==="string"?n.value:null;
const ident=n=>n?.type==="Identifier"?n.name:null;
const line=(s,i)=>s.slice(0,i).split("\n").length;
const prop=(n,k)=>n?.type==="MemberExpression"&&!n.computed&&n.property.name===k;
const call=(n,k)=>n?.type==="CallExpression"&&prop(n.callee,k);
const fn=n=>["FunctionDeclaration","FunctionExpression","ArrowFunctionExpression"].includes(n?.type);
const SAFE_EVENTS=new Set(["click","change","input","submit","keydown","keyup"]);

function locate(html,id){
 const found=[];const token=/<!--[\s\S]*?-->|<(script|style|template|textarea|pre)\b[^>]*>[\s\S]*?<\/\1\s*>|<[A-Za-z][\w:-]*\b(?:[^<>"']|"[^"]*"|'[^']*')*>/ig;
 for(const match of html.matchAll(token)){
  if(match[0].startsWith("<!--")||match[1])continue;
  const a={};for(const z of match[0].matchAll(/\s([A-Za-z_:][\w:-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g))a[z[1].toLowerCase()]=z[2]??z[3];
  if(a.id===id)found.push({line:line(html,match.index),column:match.index-html.lastIndexOf("\n",match.index-1),attrs:a});
 }
 return found.length===1?found[0]:null;
}

function scan(js){
 const p=require("acorn");let root;
 try{root=p.parse(js.code,{ecmaVersion:2024,sourceType:"script",locations:true});}catch(_){root=p.parse(js.code,{ecmaVersion:2024,sourceType:"module",locations:true});}
 const all=[], stack=[[root,null]], parents=new WeakMap();
 while(stack.length){const [n,up]=stack.pop();if(!n||!n.type)continue;if(all.length>=45000)throw Error("AST acima do limite");all.push(n);if(up)parents.set(n,up);for(const v of Object.values(n))if(Array.isArray(v)){for(const q of v)if(q?.type)stack.push([q,n]);}else if(v?.type)stack.push([v,n]);}
 const names=new Map(), declarations=new Map(), bad=new Set();
 const scope=n=>{while(n&&n.type!=="BlockStatement"&&n.type!=="Program"&&!fn(n))n=parents.get(n);return n;};
 const binds=(name,here)=>{
   const chain=[];for(let x=here;x;x=parents.get(x))chain.push(x);
   const candidates=(declarations.get(name)||[]).filter(d=>d.start<here.start&&chain.includes(scope(d)));
   candidates.sort((a,b)=>chain.indexOf(scope(a))-chain.indexOf(scope(b)));
   return candidates.length===1||candidates.length>1&&scope(candidates[0])!==scope(candidates[1])?candidates[0]:null;
 };
 function keep(map,k,v){if(k){if(map.has(k))map.set(k,null);else map.set(k,v);}}
 for(const n of all){
  if(n.type==="VariableDeclarator"&&ident(n.id)){const k=ident(n.id);if(!declarations.has(k))declarations.set(k,[]);declarations.get(k).push(n);}
  if(n.type==="FunctionDeclaration")keep(names,ident(n.id),n);
  if(n.type==="VariableDeclarator"&&fn(n.init))keep(names,ident(n.id),n.init);
  if(n.type==="AssignmentExpression"&&ident(n.left))bad.add(ident(n.left));
  if(n.type==="UpdateExpression"&&ident(n.argument))bad.add(ident(n.argument));
 }
 function dom(n,key){
  if(call(n,"getElementById")&&ident(n.callee.object)==="document"&&n.arguments.length===1)return key?n.arguments[0]?.name===key:lit(n.arguments[0]);
  if(call(n,"querySelector")&&ident(n.callee.object)==="document"&&n.arguments.length===1&&!key){
   const s=lit(n.arguments[0]);return s?.startsWith("#")&&ID.test(s.slice(1))?s.slice(1):null;
  }
  return null;
 }
 function control(n,depth=0){
   if(depth>8)return null;
   const direct=dom(n);if(direct)return direct;
   if(ident(n)&&!bad.has(ident(n))){const b=binds(ident(n),n);return b?control(b.init,depth+1):null;}
   if(n?.type==="CallExpression"&&ident(n.callee)&&!bad.has(ident(n.callee))&&n.arguments.length===1){
     const a=names.get(ident(n.callee)), param=ident(a?.params?.[0]);if(a?.params?.length===1&&param&&dom(a.body,param)===true)return lit(n.arguments[0]);
   }
   return null;
 }
 return {all,names,control,bad};
}

function infer(req,history=G.empty()){
 const mem=G.restore(history);
 if(!req||!ID.test(req.id||"")||!PHP.test(req.html?.file||"")||typeof req.html?.code!=="string"||req.html.code.length>240000||!Array.isArray(req.js)||req.js.length>14)
  throw Error("Controle ou fontes inválidas");
 const site=req.html.code, control=locate(site,req.id), out=[], skipped=[];
 const empty=reason=>({schema:"rip-trilha-evento/1",status:"abster",reason,candidates:[],semExecucao:true});
 if(!control)return empty("Controle ausente ou repetido no HTML selecionado.");
 const inputs=[...req.js]; const embedded=/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi;
 for(const m of site.matchAll(embedded)){
   if(/\bsrc\s*=/i.test(m[1])||(/\btype\s*=/i.test(m[1])&&!/module|javascript/i.test(m[1])))continue;
   if(m[2].trim())inputs.push({file:req.html.file,code:m[2],offset:line(site,m.index+m[0].indexOf(">")+1)-1});
 }
 if(inputs.length>20||inputs.reduce((a,x)=>a+(typeof x.code==="string"?x.code.length:0),0)>800000)throw Error("Fontes acima do limite");
 const parsed=[];
 for(const js of inputs){
  if(!PHP.test(js.file||"")||typeof js.code!=="string"||js.code.length>180000||/(^|\/)(\.\.|\.git|node_modules)(\/|$)/i.test(js.file)){skipped.push("arquivo fora do escopo");continue;}
  try{parsed.push({...js,...scan(js)});}catch(e){skipped.push(js.file+": fonte não resolvida");}
 }
 function add(ev,binding,handler){
   if(!SAFE_EVENTS.has(ev)||!handler)return;
   let pool=[];
   if(fn(handler)){pool=[{file:binding.file,base:binding.offset||0,node:handler,code:binding.code}];}
   else {
    const name=typeof handler==="string"?handler:ident(handler);
    if(!name||parsed.some(j=>j.bad.has(name)))return;
    for(const b of parsed){const same=b.names.get(name);if(same)pool.push({file:b.file,base:b.offset||0,node:same,code:b.code});else if(b.names.has(name))return;}
   }
   if(pool.length!==1)return;
   const h=pool[0], fnText=h.code.slice(h.node.start,h.node.end);
   const reviewId=digest(JSON.stringify([String(req.scope||0),req.id,req.html.file,control.line,control.column,binding.file,binding.ln,binding.col,h.file,h.base+h.node.loc.start.line,h.node.loc.start.column,fnText])).slice(0,32);
   const hist=mem.events.filter(e=>e.source==="rip:trilha:"+reviewId);
   const accepted=hist.filter(e=>e.outcome==="aceita").length,rejected=hist.filter(e=>e.outcome==="rejeitada").length;
   out.push({reviewId,event:ev,control:{file:req.html.file,line:control.line,column:control.column},
      handler:{file:binding.file,line:binding.ln,column:binding.col||1},implementation:{file:h.file,line:h.base+h.node.loc.start.line,column:h.node.loc.start.column+1},
      type:fn(handler)?"direto":"funcao_nomeada",score:10+Math.max(-3,Math.min(3,accepted-rejected)),
      feedback:{accepted,rejected},limit:"Ligação sintática única; não comprova execução ou efeito visual."});
 }
 for(const [k,v] of Object.entries(control.attrs)){
  const name=k.startsWith("on")&&/^([A-Za-z_$][\w$]*)\(\s*\)\s*;?$/.exec(v.trim());
  if(name)add(k.slice(2),{file:req.html.file,ln:control.line,col:control.column},name[1]);
 }
 for(const j of parsed)for(const n of j.all){
  let ev,handler;
  if(call(n,"addEventListener")&&j.control(n.callee.object)===req.id){ev=lit(n.arguments[0]);handler=n.arguments[1];}
  if(n.type==="AssignmentExpression"&&n.operator==="="&&n.left?.type==="MemberExpression"&&!n.left.computed&&j.control(n.left.object)===req.id&&n.left.property.name?.startsWith("on")){
    ev=n.left.property.name.slice(2);handler=n.right;
  }
  if(ev)add(ev,{...j,ln:(j.offset||0)+n.loc.start.line,col:n.loc.start.column+1},handler);
 }
 const candidates=Array.from(new Map(out.map(x=>[x.reviewId,x])).values()).sort((a,b)=>b.score-a.score||a.handler.file.localeCompare(b.handler.file)||a.handler.line-b.handler.line);
 if(!candidates.length)return {...empty("Nenhuma ligação estática única; mantenha a observação empírica da aula."),skipped};
 return {schema:"rip-trilha-evento/1",status:"candidatos",candidates:candidates.slice(0,10),skipped,semExecucao:true};
}

function review(history,candidate,decision,projectId,at){
 const g=G.restore(history);
 if(!candidate||!/^[a-f0-9]{32}$/.test(candidate.reviewId)||!["aceita","rejeitada"].includes(decision)||!ID.test(projectId))throw Error("Revisão inválida");
 const source="rip:trilha:"+candidate.reviewId;
 if(g.events.some(e=>e.source===source))return g;
 return G.record(g,{kind:"evidence",projectId,evidence:candidate.reviewId,topic:"trilha de evento",outcome:decision,source,at});
}
module.exports={infer,review};

