"use strict";
function createBench(C,A){
 function sample(unused=30){
  if(!Number.isInteger(unused)||unused<0||unused>190)throw Error("Quantidade inválida");
  return {nodes:[{id:"a",kind:"constant",value:2},{id:"b",kind:"constant",value:3},{id:"m",kind:"multiply"},{id:"o",kind:"output"},...Array.from({length:unused},(_,i)=>({id:"unused"+i,kind:"constant",value:i}))],edges:[{from:"a",to:"m",port:"a"},{from:"b",to:"m",port:"b"},{from:"m",to:"o",port:"a"}]};
 }
 function prepare(raw,options={}){
  const graph=C.project({schema:"rip-project/1",graph:raw,cells:[],code:""}).graph;
  C.validate(graph);
  if(!graph.nodes.some(n=>n.kind==="output"))throw Error("Fluxo exige saída");
  const iterations=options.iterations??50,warmup=options.warmup??5;
  if(!Number.isInteger(iterations)||iterations<1||iterations>500||!Number.isInteger(warmup)||warmup<0||warmup>20)throw Error("Limites: 1–500 medições, 0–20 aquecimentos");
  if(graph.nodes.length*(iterations+warmup)*2>100000||JSON.stringify(graph).length>1000000)throw Error("Orçamento de benchmark excedido");
  return {graph,iterations,warmup};
 }
 function summarize(xs){
  if(!Array.isArray(xs)||!xs.length||xs.length>500||xs.some(x=>typeof x!=="number"||!Number.isFinite(x)||x<0||x>1e9))throw Error("Amostras inválidas");
  const a=[...xs].sort((a,b)=>a-b),n=a.length,total=a.reduce((s,x)=>s+x,0);
  return {count:n,minMs:a[0],maxMs:a[n-1],meanMs:total/n,medianMs:n%2?a[(n-1)/2]:(a[n/2-1]+a[n/2])/2,p95Ms:a[Math.ceil(n*.95)-1],totalMs:total};
 }
 async function run(raw,options={},hooks={}){
  const {graph,iterations,warmup}=prepare(raw,options),clock=hooks.clock??(()=>performance.now()),yieldNow=hooks.yieldNow??(()=>new Promise(r=>setTimeout(r,0))),cancel=hooks.cancel??(()=>false);
  const modes=["eager","demand"],samples={eager:[],demand:[]},visits={eager:null,demand:null},failures={eager:0,demand:0},errors={eager:null,demand:null};let pairs=0,equivalent=0,divergent=0,inconclusive=0,cancelled=false;
  const check=(x,y)=>x.length===y.length&&x.every(a=>y.some(b=>a.id===b.id&&Object.is(a.value,b.value)));
  for(let i=0;i<warmup+iterations;i++){
   if(cancel()){cancelled=true;break;}
   const warm=i<warmup,results={};
   for(const mode of i%2?[...modes].reverse():modes){
    const start=clock();let r=null,err=null;
    try{r=(mode==="eager"?C.execute:A.executeDemand)(graph);}catch(e){err=String(e.message).slice(0,300);}
    const duration=clock()-start;if(!Number.isFinite(duration)||duration<0||duration>1e9)throw Error("Relógio inválido");
    if(!warm){if(r){samples[mode].push(duration);visits[mode]=r.trace.length;results[mode]=r.outputs;}else{failures[mode]++;errors[mode]=err;}}
   }
   if(!warm){pairs++;if(results.eager&&results.demand){if(check(results.eager,results.demand))equivalent++;else divergent++;}else inconclusive++;}
   if((i+1)%5===0)await yieldNow();
  }
  const reports=Object.fromEntries(modes.map(mode=>[mode,{successes:samples[mode].length,failures:failures[mode],executedNodes:visits[mode],lastError:errors[mode],timing:samples[mode].length?summarize(samples[mode]):null}]));
  return {schema:"rip-benchmark/1",requested:iterations,completed:pairs,warmup,cancelled,nodes:graph.nodes.length,edges:graph.edges.length,equivalent,divergent,inconclusive,modes:reports,scope:"tempo de parede local por execução, inclui validação; não mede CPU exclusiva, memória, n8n ou desempenho geral; aquecimento excluído, falhas excluídas das estatísticas de tempo"};
 }
 return {sample,prepare,summarize,run};
}
const RIPBench=createBench(typeof module!=="undefined"&&module.exports?require("./core.js"):globalThis.RIPCore,typeof module!=="undefined"&&module.exports?require("./advanced.js"):globalThis.RIPAdvanced);
if(typeof module!=="undefined"&&module.exports)module.exports=RIPBench;else globalThis.RIPBench=RIPBench;
