"use strict";
function createCompanion(C,A,K){
 const normalize=graph=>C.project({schema:"rip-project/1",graph,cells:[],code:""}).graph;
 const signature=g=>JSON.stringify(normalize(g),(_k,v)=>Object.is(v,-0)?{signedZero:true}:v);
 const same=(a,b)=>a.length===b.length&&a.every(x=>b.some(y=>x.id===y.id&&Object.is(x.value,y.value)));
 function plan(graph){
  const original=normalize(graph),{nodes,incoming}=C.validate(original),roots=[...nodes.values()].filter(n=>n.kind==="output").map(n=>n.id);
  if(!roots.length)throw Error("Fluxo precisa de saída explícita");
  const reachable=new Set(),stack=[...roots];while(stack.length){const id=stack.pop();if(reachable.has(id))continue;reachable.add(id);for(const from of incoming.get(id).values())stack.push(from);}
  const removed=original.nodes.filter(n=>!reachable.has(n.id)).map(n=>n.id);
  const candidate={nodes:original.nodes.filter(n=>reachable.has(n.id)),edges:original.edges.filter(e=>reachable.has(e.from)&&reachable.has(e.to))};
  const before=original.nodes.length,after=candidate.nodes.length;
  const attempt=fn=>{try{return {ok:true,result:fn()};}catch{return {ok:false};}};
  const eagerBefore=attempt(()=>C.execute(original)),eagerAfter=attempt(()=>C.execute(candidate)),demandBefore=attempt(()=>A.executeDemand(original)),demandAfter=attempt(()=>A.executeDemand(candidate));
  const check=(a,b)=>a.ok&&b.ok?same(a.result.outputs,b.result.outputs)? "equivalente":"divergente":"inconclusivo";
  const eager=check(eagerBefore,eagerAfter),demand=check(demandBefore,demandAfter);
  const status=!removed.length?"sem-proposta":eager==="equivalente"&&demand==="equivalente"?"verificado":eager==="divergente"||demand==="divergente"?"divergente":"bloqueado";
  return {signature:signature(original),candidate,removed,before,after,eager,demand,status,scope:"remoção de nós sem caminho para saída; equivalência comparada nas entradas atuais, não benchmark de tempo"};
 }
 function apply(graph,proposal){
  const p=plan(graph);
  if(!proposal||proposal.signature!==p.signature)throw Error("Fluxo mudou; gere nova proposta");
  if(p.status!=="verificado")throw Error("Proposta não verificada");
  return p.candidate;
 }
 const empty=()=>({schema:"rip-companion/1",next:1,records:[]});
 const integer=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
 const marks=["equivalente","divergente","inconclusivo"],states=["sem-proposta","verificado","divergente","bloqueado"];
 function restore(raw,external=false){
  if(!raw||raw.schema!=="rip-companion/1"||!integer(raw.next,1,Number.MAX_SAFE_INTEGER-1)||!Array.isArray(raw.records)||raw.records.length>60)throw Error("Memória cognitiva inválida");
  let last=0;const records=raw.records.map(r=>{
   if(!r||!integer(r.id,last+1,raw.next-1)||!integer(r.at,0,8640000000000000)||typeof r.key!=="string"||r.key.length>20000||!["observado","aplicado"].includes(r.decision)||!["local","importado"].includes(r.origin)||!states.includes(r.status)||!marks.includes(r.eager)||!marks.includes(r.demand)||!integer(r.before,1,200)||!integer(r.after,1,r.before))throw Error("Registro inválido");
   last=r.id;
   K.restore({schema:"rip-knowledge/1",entries:[{key:r.key,runs:[r.count]}]});
   const shape=JSON.parse(r.key);if(shape.nodes.length!==r.before)throw Error("Contagem incompatível");
   const expected=r.before===r.after?"sem-proposta":r.eager==="equivalente"&&r.demand==="equivalente"?"verificado":r.eager==="divergente"||r.demand==="divergente"?"divergente":"bloqueado";
   if(expected!==r.status||r.decision==="aplicado"&&r.status!=="verificado")throw Error("Decisão ou estado inconsistente");
   const count={};for(const k of ["equivalent","divergent","inconclusive","demandOnly"])count[k]=r.count[k];
   return {id:r.id,at:r.at,key:r.key,count,before:r.before,after:r.after,eager:r.eager,demand:r.demand,status:r.status,decision:r.decision,origin:external?"importado":r.origin};
  });
  const result={schema:"rip-companion/1",next:raw.next,records};if(JSON.stringify(result).length>1500000)throw Error("Memória acima do limite");return result;
 }
 function record(raw,graph,at,decision="observado"){
  const s=restore(raw);if(s.records.length>=60)throw Error("Limite de 60 registros; exporte e exclua antes de continuar");
  const p=plan(graph),study=K.investigate(graph);
  if(decision==="aplicado"&&p.status!=="verificado")throw Error("Aplicação não autorizada pelo resultado");
  const r={id:s.next,at,key:study.key,count:study.count,before:p.before,after:p.after,eager:p.eager,demand:p.demand,status:p.status,decision,origin:"local"};
  return restore({schema:s.schema,next:s.next+1,records:[...s.records,r]});
 }
 function remove(raw,id){const s=restore(raw);if(!s.records.some(r=>r.id===id))throw Error("Registro ausente");return {...s,records:s.records.filter(r=>r.id!==id)};}
 function graph(raw){
  const s=restore(raw),groups=new Map(),vertices=[],edges=[];
  const add=(id,type,label)=>vertices.push({id,type,label});
  const edge=(from,to,type)=>edges.push({from,to,type});
  for(const r of s.records){
   let g=groups.get(r.key);
   if(!g){const id="t"+(groups.size+1);g={id,runs:0,local:0,imported:0,applied:0,equivalent:0,divergent:0,inconclusive:0,demandOnly:0,verified:0,blocked:0};groups.set(r.key,g);add(id,"topologia","Topologia "+(groups.size));add(id+":h","hipótese","Equivalência integral/sob demanda em casos amostrados");edge(id,id+":h","possui hipótese");}
   g.runs++;g[r.origin==="local"?"local":"imported"]++;g.applied+=Number(r.decision==="aplicado");g.verified+=Number(r.status==="verificado");g.blocked+=Number(r.status==="bloqueado"||r.status==="divergente");
   for(const k of ["equivalent","divergent","inconclusive","demandOnly"])g[k]+=r.count[k];
   const exp="r"+r.id,ev=exp+":e",proposal=exp+":p";
   add(exp,"experimento","Experimento #"+r.id+" · "+r.origin);edge(g.id,exp,"investigado por");
   add(ev,"evidência",r.count.equivalent+" equivalentes, "+r.count.divergent+" divergentes, "+r.count.inconclusive+" inconclusivos");edge(exp,ev,"produz");
   if(r.count.equivalent)edge(ev,g.id+":h","apoia nos casos");
   if(r.count.divergent)edge(ev,g.id+":h","contradiz");
   if(r.count.inconclusive)edge(ev,g.id+":h","inconclusivo");
   add(proposal,"proposta",r.status+" · "+r.before+"→"+r.after+" nós · "+r.decision);edge(exp,proposal,"avalia");
  }
  const summary=[...groups.values()].map(g=>({...g,verdict:g.divergent?"contradição observada":g.inconclusive?"casos inconclusivos":"sem divergência nos casos",observedAgreement:g.equivalent+g.divergent?g.equivalent/(g.equivalent+g.divergent):null}));
  return {schema:"rip-companion-graph/1",vertices,edges,summary,scope:"agrupamento por topologia indexada; registros importados não são revalidados por execução; proporção descritiva, não confiança estatística"};
 }
 function sample(){return {nodes:[{id:"a",kind:"constant",value:2},{id:"b",kind:"constant",value:3},{id:"m",kind:"multiply"},{id:"o",kind:"output"},{id:"unused",kind:"constant",value:9},{id:"orphan",kind:"upper"},{id:"word",kind:"constant",value:"teste"}],edges:[{from:"a",to:"m",port:"a"},{from:"b",to:"m",port:"b"},{from:"m",to:"o",port:"a"},{from:"word",to:"orphan",port:"a"}]};}
 return {plan,apply,empty,restore,record,remove,graph,sample};
}
const RIPCompanion=createCompanion(typeof module!=="undefined"&&module.exports?require("./core.js"):globalThis.RIPCore,typeof module!=="undefined"&&module.exports?require("./advanced.js"):globalThis.RIPAdvanced,typeof module!=="undefined"&&module.exports?require("./knowledge.js"):globalThis.RIPKnowledge);
if(typeof module!=="undefined"&&module.exports)module.exports=RIPCompanion;else globalThis.RIPCompanion=RIPCompanion;
