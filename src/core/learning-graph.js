"use strict";
function createLearningGraph(){
 const MAX_NODES=3000,MAX_EDGES=8000,MAX_EVENTS=6000;
 const empty=()=>({schema:"rip-learning-graph/1",version:1,enabled:true,nodes:[],edges:[],events:[]});
 const id=x=>typeof x==="string"&&/^[a-zA-Z0-9:_./-]{1,180}$/.test(x);
 const text=x=>typeof x==="string"?x.slice(0,180):"";
 const hash=x=>{let h=2166136261;for(const c of String(x)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return("00000000"+(h>>>0).toString(16)).slice(-8);};
 function restore(raw){
  if(!raw||raw.schema!=="rip-learning-graph/1"||raw.version!==1||raw.enabled!==true||!Array.isArray(raw.nodes)||!Array.isArray(raw.edges)||!Array.isArray(raw.events))throw Error("Grafo de aprendizado inválido");
  if(raw.nodes.length>MAX_NODES||raw.edges.length>MAX_EDGES||raw.events.length>MAX_EVENTS)throw Error("Grafo de aprendizado acima do limite");
  const ns=new Set();for(const n of raw.nodes){if(!n||!id(n.id)||ns.has(n.id)||!["projeto","curso","aula","tema","arquivo","pergunta","evidencia","evento"].includes(n.type)||!text(n.label)){throw Error("Nó de aprendizado inválido");}ns.add(n.id);}
  const es=new Set();for(const e of raw.edges){if(!e||!id(e.from)||!id(e.to)||!ns.has(e.from)||!ns.has(e.to)||typeof e.type!=="string"||e.type.length>80)throw Error("Aresta de aprendizado inválida");const k=e.from+"|"+e.to+"|"+e.type;if(es.has(k))throw Error("Aresta duplicada");es.add(k);}
  const evs=raw.events.map(e=>{if(!e||!id(e.id)||!["lesson_open","quiz_answer","editor_open","editor_edit","question","evidence","flow_edit","exercise","project_open"].includes(e.kind)||!Number.isSafeInteger(e.at)||e.at<0||!Array.isArray(e.nodes)||e.nodes.length>20||e.nodes.some(x=>!ns.has(x)))throw Error("Evento de aprendizado inválido");return {id:e.id,kind:e.kind,at:e.at,nodes:[...e.nodes],outcome:text(e.outcome),source:text(e.source)};});
  const out={schema:"rip-learning-graph/1",version:1,enabled:true,nodes:raw.nodes.map(n=>({id:n.id,type:n.type,label:text(n.label),count:Number.isSafeInteger(n.count)&&n.count>0?n.count:1,last:Number.isSafeInteger(n.last)&&n.last>=0?n.last:0})),edges:raw.edges.map(e=>({from:e.from,to:e.to,type:e.type,count:Number.isSafeInteger(e.count)&&e.count>0?e.count:1,last:Number.isSafeInteger(e.last)&&e.last>=0?e.last:0})),events:evs};
  if(JSON.stringify(out).length>2500000)throw Error("Grafo de aprendizado acima do tamanho permitido");return out;
 }
 function addNode(s,idValue,type,label,at){
  const idValue2=text(idValue),label2=text(label);if(!id(idValue2)||!label2)return null;
  const n=s.nodes.find(x=>x.id===idValue2);if(n){n.count++;n.last=at;return n.id;}
  if(s.nodes.length>=MAX_NODES)throw Error("Limite de nós do grafo atingido");
  s.nodes.push({id:idValue2,type,label:label2,count:1,last:at});return idValue2;
 }
 function addEdge(s,from,to,type,at){if(!from||!to||from===to)return;const e=s.edges.find(x=>x.from===from&&x.to===to&&x.type===type);if(e){e.count++;e.last=at;return;}if(s.edges.length>=MAX_EDGES)throw Error("Limite de arestas do grafo atingido");s.edges.push({from,to,type,count:1,last:at});}
 function record(raw,event){
  const s=restore(raw),at=Number.isSafeInteger(event?.at)&&event.at>=0?event.at:Date.now(),kind=event?.kind;
  if(!["lesson_open","quiz_answer","editor_open","editor_edit","question","evidence","flow_edit","exercise","project_open"].includes(kind))throw Error("Tipo de aprendizado inválido");
  const nodeIds=[], project=event.projectId!=null?addNode(s,"project:"+event.projectId,"projeto",String(event.projectLabel||event.projectId),at):null, course=event.courseId!=null?addNode(s,"course:"+event.courseId,"curso",String(event.courseLabel||("Curso "+event.courseId)),at):null, lesson=event.lesson!=null?addNode(s,"lesson:"+event.courseId+":"+event.lesson,"aula","Aula "+event.courseId+"."+event.lesson,at):null, topic=event.topic?addNode(s,"topic:"+hash(event.topic),"tema",String(event.topic).slice(0,90),at):null, file=event.file?addNode(s,"file:"+hash(event.file),"arquivo",String(event.file).split(/[\\/]/).pop().slice(0,90),at):null, question=event.question?addNode(s,"question:"+hash(event.question),"pergunta","Pergunta "+hash(event.question),at):null;
  for(const x of [project,course,lesson,topic,file,question])if(x)nodeIds.push(x);
  if(course&&project)addEdge(s,course,project,"curso-do-projeto",at);if(lesson&&course)addEdge(s,lesson,course,"parte-de",at);if(topic&&course)addEdge(s,course,topic,"ensina",at);if(question&&topic)addEdge(s,question,topic,"pergunta-sobre",at);if(file&&project)addEdge(s,file,project,"arquivo-do-projeto",at);if(lesson&&file)addEdge(s,lesson,file,"usa-arquivo",at);
  if(event.evidence){const ev=addNode(s,"evidence:"+hash(event.evidence),"evidencia","Evidência "+hash(event.evidence),at);nodeIds.push(ev);if(course)addEdge(s,course,ev,"fundamenta-se-em",at);}
  const eid="event:"+s.events.length+":"+hash(kind+"|"+at+"|"+nodeIds.join(","));if(s.events.some(x=>x.id===eid))return s;s.events.push({id:eid,kind,at,nodes:[...new Set(nodeIds)],outcome:text(event.outcome),source:text(event.source)});
  return restore(s);
 }
 function summary(raw){const s=restore(raw);const by={};for(const n of s.nodes)by[n.type]=(by[n.type]||0)+1;return {enabled:s.enabled,nodes:s.nodes.length,edges:s.edges.length,events:s.events.length,types:by,lastEvent:s.events.at(-1)?.kind||null};}
 function graph(raw){const s=restore(raw);return {schema:"rip-learning-graph-view/1",enabled:true,vertices:s.nodes.map(n=>({...n})),edges:s.edges.map(e=>({...e})),events:s.events.map(e=>({...e}))};}
 /* Junta outro grafo (dossiês, mimetismo, mods, repositórios) sem duplicar: nós por id, arestas por (de,para,tipo), eventos por id. */
 function merge(raw,other){
  const s=restore(raw),o=restore(other);let novos=0;
  const ids=new Map(s.nodes.map(n=>[n.id,n]));
  for(const n of o.nodes){const a=ids.get(n.id);if(a){a.last=Math.max(a.last,n.last);continue;}if(s.nodes.length>=MAX_NODES)break;const c={...n};s.nodes.push(c);ids.set(c.id,c);novos++;}
  const ek=new Set(s.edges.map(e=>e.from+"|"+e.to+"|"+e.type));
  for(const e of o.edges){const k=e.from+"|"+e.to+"|"+e.type;if(ek.has(k)||!ids.has(e.from)||!ids.has(e.to)||s.edges.length>=MAX_EDGES)continue;s.edges.push({...e});ek.add(k);}
  const ev=new Set(s.events.map(e=>e.id));
  for(const e of o.events){if(ev.has(e.id)||s.events.length>=MAX_EVENTS||e.nodes.some(x=>!ids.has(x)))continue;s.events.push({...e,nodes:[...e.nodes]});ev.add(e.id);}
  return {grafo:restore(s),novos};
 }
 function clear(){return empty();}
 return {empty,restore,record,summary,graph,hash,merge};
}
const RIPLearningGraph=createLearningGraph();
if(typeof module!=="undefined"&&module.exports)module.exports=createLearningGraph;else globalThis.RIPLearningGraph=RIPLearningGraph;
