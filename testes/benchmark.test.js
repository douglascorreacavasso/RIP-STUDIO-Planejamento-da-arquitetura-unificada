async function testBench(B){
 const rows=[],test=async(name,f)=>{try{if(!await f())throw Error("resultado divergente");rows.push({name,ok:true});}catch(e){rows.push({name,ok:false,error:e.message});}},reject=f=>{try{f();return false;}catch{return true;}};
 const g=B.sample(),hooks=()=>{let time=0;return {clock:()=>time++,yieldNow:async()=>{}};};
 await test("estatística par",()=>B.summarize([4,1,3,2]).medianMs===2.5);
 await test("percentil",()=>B.summarize(Array.from({length:20},(_,i)=>i+1)).p95Ms===19);
 await test("média e total",()=>{const s=B.summarize([1,2,3]);return s.meanMs===2&&s.totalMs===6;});
 await test("amostra inválida",()=>reject(()=>B.summarize([NaN])));
 await test("amostra vazia",()=>reject(()=>B.summarize([])));
 await test("limite repetições",()=>reject(()=>B.prepare(g,{iterations:501})));
 await test("limite aquecimento",()=>reject(()=>B.prepare(g,{warmup:21})));
 await test("orçamento de visitas",()=>reject(()=>B.prepare(B.sample(190),{iterations:500})));
 await test("sem saída",()=>reject(()=>B.prepare({nodes:[{id:"a",kind:"constant",value:1}],edges:[]})));
 await test("pares e aquecimento",async()=>{const r=await B.run(g,{iterations:7,warmup:3},hooks());return r.completed===7&&r.equivalent===7&&r.modes.eager.timing.count===7&&r.modes.demand.timing.meanMs===1;});
 await test("nós visitados",async()=>{const r=await B.run(g,{iterations:2,warmup:0},hooks());return r.modes.eager.executedNodes===34&&r.modes.demand.executedNodes===4;});
 await test("sem mutação",async()=>{const before=JSON.stringify(g);await B.run(g,{iterations:3},hooks());return before===JSON.stringify(g);});
 await test("cancelamento",async()=>{let calls=0;const r=await B.run(g,{iterations:20,warmup:0},{...hooks(),cancel:()=>calls++>=3});return r.cancelled&&r.completed===3;});
 await test("cancelamento inicial",async()=>{const r=await B.run(g,{iterations:20},{...hooks(),cancel:()=>true});return r.cancelled&&r.completed===0&&r.modes.eager.timing===null;});
 await test("erro nos dois modos",async()=>{const x=B.sample(0);x.nodes[0].value="x";const r=await B.run(x,{iterations:2,warmup:0},hooks());return r.inconclusive===2&&r.modes.eager.failures===2&&r.modes.demand.timing===null;});
 await test("erro em ramo não visitado",async()=>{const x=B.sample(0);x.nodes.push({id:"bad",kind:"divide"},{id:"z",kind:"constant",value:0});x.edges.push({from:"a",to:"bad",port:"a"},{from:"z",to:"bad",port:"b"});const r=await B.run(x,{iterations:2,warmup:0},hooks());return r.inconclusive===2&&r.modes.eager.failures===2&&r.modes.demand.successes===2;});
 await test("relógio não monotônico",async()=>{let t=1;try{await B.run(g,{iterations:1,warmup:0},{...hooks(),clock:()=>t--});return false;}catch{return true;}});
 await test("intervalo cede execução",async()=>{let yields=0;await B.run(g,{iterations:11,warmup:0},{...hooks(),yieldNow:async()=>{yields++;}});return yields===2;});
 for(let i=0;i<60;i++)await test("carga-estrutural-"+i,async()=>{const r=await B.run(B.sample(i),{iterations:3,warmup:0},hooks());return r.equivalent===3&&r.modes.eager.executedNodes===i+4&&r.modes.demand.executedNodes===4;});
 return rows;
}
(async()=>{const B=require("../src/core/benchmark.js"),r=await testBench(B);const live=await B.run(B.sample(30),{iterations:50,warmup:5});r.push({name:"relógio real Node",ok:live.completed===50&&live.equivalent===50&&live.modes.eager.timing.count===50});const failed=r.filter(x=>!x.ok);console.log(JSON.stringify({total:r.length,failed,live},null,2));if(failed.length)process.exitCode=1;})().catch(e=>{console.error(e);process.exitCode=1;});
