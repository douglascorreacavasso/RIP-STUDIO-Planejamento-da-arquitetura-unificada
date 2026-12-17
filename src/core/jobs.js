"use strict";
function createJobs(start,prepare,timers){
 let active=null,sequence=0;
 function run(owner,graph,options={}){
  if(active)throw Error("Já existe benchmark em execução");
  const p=prepare(graph,options),limit=options.timeoutMs??15000;
  if(!Number.isInteger(limit)||limit<100||limit>30000)throw Error("Prazo de 100 a 30000 ms");
  const job={id:++sequence,owner,worker:null,timer:null,done:false};active=job;
  return new Promise((resolve,reject)=>{
   function finish(reason,result){
    if(job.done)return;
    job.done=true;timers.clear(job.timer);
    if(active===job)active=null;
    try{const stop=job.worker?.terminate();if(stop&&typeof stop.catch==="function")stop.catch(()=>{});}catch{}
    if(reason==="completed")resolve({schema:"rip-worker-result/1",status:reason,report:result});
    else if(reason==="cancelled"||reason==="timeout")resolve({schema:"rip-worker-result/1",status:reason,report:null});
    else reject(Error("Worker terminou sem relatório válido"));
   }
   job.finish=finish;
   try{
    job.worker=start({graph:p.graph,options:{iterations:p.iterations,warmup:p.warmup}});
    job.worker.on("message",m=>{if(m?.schema==="rip-benchmark/1"&&m.requested===p.iterations&&m.completed===p.iterations)finish("completed",m);else finish("error");});
    job.worker.on("error",()=>finish("error"));
    job.worker.on("exit",()=>finish("error"));
    job.timer=timers.set(()=>finish("timeout"),limit);
   }catch{finish("error");}
  });
 }
 function cancel(owner){if(!active||active.owner!==owner)return false;active.finish("cancelled");return true;}
 return {run,cancel,busy:()=>active!==null};
}
module.exports=createJobs;
