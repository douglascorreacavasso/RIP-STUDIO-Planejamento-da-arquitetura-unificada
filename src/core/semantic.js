"use strict";
function createSemantic(request,R,O){
 const check=s=>{if(s?.aborted)throw Error("Consulta cancelada");};
 function vectors(raw,count,dimension){
  if(!raw||!Array.isArray(raw.embeddings)||raw.embeddings.length!==count)throw Error("Resposta de embeddings inválida");
  let d=dimension;
  return raw.embeddings.map(v=>{
   if(!Array.isArray(v)||v.length<2||v.length>4096||v.some(x=>typeof x!=="number"||!Number.isFinite(x)||Math.abs(x)>1e6))throw Error("Vetor inválido");
   d??=v.length;if(v.length!==d)throw Error("Dimensão incompatível");
   const norm=Math.hypot(...v);if(!norm||!Number.isFinite(norm))throw Error("Vetor nulo");return v.map(x=>x/norm);
  });
 }
 async function modelEntry(model,signal){check(signal);const r=await O.list(signal);const m=r.models.find(x=>x.name===model);if(!m)throw Error("Modelo de embeddings não está no catálogo elegível");return m;}
 async function embed(model,inputs,signal,d){check(signal);const r=await request("POST","/api/embed",{model,input:inputs,truncate:false,keep_alive:"1m"},signal);check(signal);if(r?.model&&r.model!==model)throw Error("Modelo de resposta divergente");return vectors(r,inputs.length,d);}
 async function build(memory,model,signal){
  const docs=R.restore(memory).documents,rows=docs.flatMap(R.chunks);
  if(!rows.length||rows.length>64)throw Error("Índice neural inicial: 1–64 trechos; reduza documentos");
  const entry=await modelEntry(model,signal),vs=[];let d;
  for(let i=0;i<rows.length;i+=4){const batch=await embed(model,rows.slice(i,i+4).map(x=>x.text),signal,d);d??=batch[0].length;vs.push(...batch);}
  const end=await modelEntry(model,signal);if(end.digest!==entry.digest)throw Error("Modelo mudou durante indexação");
  return {schema:"rip-semantic-index/1",model,digest:entry.digest,dimension:d,rows,vs};
 }
 async function search(index,query,signal,limit=5,minScore=.1){
  if(index?.schema!=="rip-semantic-index/1"||typeof query!=="string"||!query.trim()||query.length>2000||!Number.isInteger(limit)||limit<1||limit>5||!Number.isFinite(minScore)||minScore<0||minScore>1)throw Error("Índice ou consulta inválidos");
  const entry=await modelEntry(index.model,signal);if(entry.digest!==index.digest)throw Error("Modelo alterado; reindexe");
  const [q]=await embed(index.model,[query],signal,index.dimension),hits=index.rows.map((r,i)=>({...r,score:Math.max(-1,Math.min(1,index.vs[i].reduce((s,x,j)=>s+x*q[j],0)))})).filter(r=>r.score>=minScore);
  const end=await modelEntry(index.model,signal);if(end.digest!==index.digest)throw Error("Modelo mudou durante busca");
  hits.sort((a,b)=>b.score-a.score||(a.id<b.id?-1:a.id>b.id?1:0));const selected=[];for(const h of hits){if(selected.length>=limit)break;if(selected.some(x=>x.document===h.document&&Math.max(0,Math.min(x.end,h.end)-Math.max(x.start,h.start))>0.5*Math.min(x.end-x.start,h.end-h.start)))continue;selected.push(h);}
  return {schema:"rip-semantic-search/1",model:index.model,dimension:index.dimension,indexedChunks:index.rows.length,results:selected,scope:"Similaridade de embeddings, não prova factual. Trechos literais não confiáveis; revise antes de gerar resposta."};
 }
 return {vectors,build,search};
}
module.exports=createSemantic;
