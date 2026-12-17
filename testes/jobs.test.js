async function testsJobs(J){
 const rows=[],test=async(name,f)=>{try{if(!await f())throw Error("resultado divergente");rows.push({name,ok:true});}catch(e){rows.push({name,ok:false,error:e.message});}};
 function fixture(){
  let worker,deadline,terminated=0,cleared=0,started=0;
  const start=()=>{started++;const handlers={};worker={on:(n,f)=>handlers[n]=f,emit:(n,v)=>handlers[n]?.(v),terminate:()=>{terminated++;return Promise.resolve();}};return worker;};
  const jobs=J(start,(g,o)=>{if(!g)throw Error("inválido");return {graph:g,iterations:o.iterations??2,warmup:0};},{set:f=>{deadline=f;return 1;},clear:()=>{cleared++;}});
  return {jobs,worker:()=>worker,timeout:()=>deadline(),counts:()=>({terminated,cleared,started})};
 }
 const report={schema:"rip-benchmark/1",requested:2,completed:2};
 await test("conclusão",async()=>{const f=fixture(),p=f.jobs.run("a",{});f.worker().emit("message",report);return (await p).status==="completed"&&!f.jobs.busy()&&f.counts().terminated===1;});
 await test("cancelamento",async()=>{const f=fixture(),p=f.jobs.run("a",{});return f.jobs.cancel("a")&&(await p).status==="cancelled"&&!f.jobs.busy();});
 await test("outro dono não cancela",async()=>{const f=fixture(),p=f.jobs.run("a",{});const ok=!f.jobs.cancel("b")&&f.jobs.busy();f.jobs.cancel("a");await p;return ok;});
 await test("tempo limite",async()=>{const f=fixture(),p=f.jobs.run("a",{});f.timeout();return (await p).status==="timeout"&&f.counts().terminated===1;});
 await test("worker ocupado",async()=>{const f=fixture(),p=f.jobs.run("a",{});let ok=false;try{f.jobs.run("b",{});}catch{ok=true;}f.jobs.cancel("a");await p;return ok;});
 await test("mensagem inválida",async()=>{const f=fixture(),p=f.jobs.run("a",{});f.worker().emit("message",{});try{await p;return false;}catch{return !f.jobs.busy();}});
 await test("saída prematura",async()=>{const f=fixture(),p=f.jobs.run("a",{});f.worker().emit("exit",0);try{await p;return false;}catch{return !f.jobs.busy();}});
 await test("erro sanitizado",async()=>{const f=fixture(),p=f.jobs.run("a",{});f.worker().emit("error",Error("privado"));try{await p;return false;}catch(e){return !e.message.includes("privado");}});
 await test("evento atrasado não encerra nova tarefa",async()=>{const f=fixture(),p=f.jobs.run("a",{}),w=f.worker();f.jobs.cancel("a");await p;const q=f.jobs.run("b",{});w.emit("exit",0);const ok=f.jobs.busy();f.worker().emit("message",report);return ok&&(await q).status==="completed";});
 await test("prazo inválido",()=>{const f=fixture();try{f.jobs.run("a",{},{timeoutMs:99});return false;}catch{return f.counts().started===0;}});
 await test("preparação rejeita antes de iniciar",()=>{const f=fixture();try{f.jobs.run("a",null);return false;}catch{return f.counts().started===0;}});
 await test("cancelamento sem tarefa",()=>!fixture().jobs.cancel("a"));
 for(let i=0;i<20;i++)await test("ciclo-"+i,async()=>{const f=fixture(),p=f.jobs.run("a",{});f.worker().emit("message",report);await p;const q=f.jobs.run("a",{});f.timeout();return (await q).status==="timeout"&&f.counts().terminated===2;});
 return rows;
}
(async()=>{const J=require("../src/core/jobs.js"),B=require("../src/core/benchmark.js"),{Worker}=require("node:worker_threads"),path=require("node:path");
const r=await testsJobs(J),j=J(data=>new Worker(path.resolve(__dirname,"../src/benchmark-worker.cjs"),{workerData:data,resourceLimits:{maxOldGenerationSizeMb:128}}),B.prepare,{set:setTimeout,clear:clearTimeout});
const result=await j.run("test",B.sample(),{iterations:5,warmup:1});
r.push({name:"worker Node real",ok:result.status==="completed"&&result.report.equivalent===5});
const p=j.run("test",B.sample(),{iterations:100});j.cancel("test");r.push({name:"cancelamento Node real",ok:(await p).status==="cancelled"});
const failed=r.filter(t=>!t.ok);console.log(JSON.stringify({total:r.length,failed},null,2));if(failed.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
