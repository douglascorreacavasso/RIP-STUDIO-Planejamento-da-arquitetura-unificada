function testRuntime(C,R,K){
 const rows=[];const test=(name,fn)=>{try{if(!fn())throw Error("resultado divergente");rows.push({name,ok:true});}catch(e){rows.push({name,ok:false,error:e.message});}};const reject=f=>{try{f();return false;}catch{return true;}};
 const g={nodes:[{id:"a",kind:"constant",value:2},{id:"b",kind:"constant",value:3},{id:"f",kind:"add"},{id:"o",kind:"output"}],edges:[{from:"a",to:"f",port:"a"},{from:"b",to:"f",port:"b"},{from:"f",to:"o",port:"a"}]};
 const job=(id,kind="once",nextAt=1000)=>({id,kind,nextAt,interval:kind==="interval"?1000:0,graph:g});
 const q=R.add(R.blank(),job("one"));
 test("antes do horário",()=>R.tick(q,999).executed.length===0);
 test("execução única",()=>{const x=R.tick(q,1000);return x.executed[0].status==="ok"&&R.tick(x.state,1001).executed.length===0&&q.jobs[0].enabled;});
 test("intervalos perdidos não disparam em cascata",()=>{const x=R.tick(R.add(R.blank(),job("repeat","interval")),3500);return x.executed.length===1&&x.state.jobs[0].nextAt===4000;});
 test("evento manual",()=>{const s=R.add(R.blank(),job("event","event"));return R.tick(s,3000).executed.length===0&&R.emit(s,"event",3000).executed.length===1;});
 test("evento errado",()=>reject(()=>R.emit(q,"one",1000)));
 test("pausa",()=>R.tick(R.toggle(q,"one",false),1000).executed.length===0);
 test("remoção",()=>R.remove(q,"one").jobs.length===0);
 test("restauração preserva execução",()=>{const s=R.tick(q,1000).state;return R.tick(R.restore(JSON.parse(JSON.stringify(s))),2000).executed.length===0;});
 test("limite por rodada",()=>{let s=R.blank();for(let i=0;i<8;i++)s=R.add(s,job("x"+i));const r=R.tick(s,1000,3);return r.executed.length===3&&R.tick(r.state,1000,5).executed.length===5;});
 test("ID duplicado",()=>reject(()=>R.add(q,job("one"))));
 test("intervalo inválido",()=>reject(()=>R.add(q,{...job("r","interval"),interval:0})));
 test("relógio inválido",()=>reject(()=>R.tick(q,NaN)));
 test("histórico limitado",()=>{let s=R.add(R.blank(),job("e","event"));for(let i=0;i<110;i++)s=R.emit(s,"e",i).state;return s.history.length===100&&s.sequence===110;});
 test("fila conserva snapshot",()=>{const spec=job("t");const s=R.add(R.blank(),spec);return s.jobs[0].graph!==spec.graph&&s.jobs[0].graph.nodes[0]!==spec.graph.nodes[0];});
 test("topologia não guarda valores",()=>!K.topology({...g,nodes:g.nodes.map(n=>n.id==="a"?{...n,value:"SECRET123"}:n)}).includes("SECRET123"));
 test("topologia invariável à ordem",()=>K.topology(g)===K.topology({nodes:[...g.nodes].reverse(),edges:[...g.edges].reverse()}));
 test("investigação não muta",()=>{const before=JSON.stringify(g),r=K.investigate(g);return r.count.equivalent>1&&r.count.divergent===0&&JSON.stringify(g)===before;});
 test("memória roundtrip",()=>{const s=K.remember(K.empty(),g).state;return K.scan(K.restore(JSON.parse(JSON.stringify(s))))[0].runs===1;});
 test("memória agrupa experiências",()=>{let s=K.empty();s=K.remember(s,g).state;s=K.remember(s,g).state;return K.scan(s)[0].runs===2;});
 test("memória rejeita falsificação estrutural",()=>reject(()=>K.restore({schema:"rip-knowledge/1",entries:[{key:'{"nodes":["bad"],"edges":[]}',runs:[]}]})));
 test("memória rejeita contagens inválidas",()=>{const s=K.remember(K.empty(),g).state;s.entries[0].runs[0].equivalent=99;return reject(()=>K.restore(s));});
 test("ramo inválido observado como inconclusivo",()=>{const b={nodes:[{id:"c",kind:"constant",value:true},{id:"v",kind:"constant",value:1},{id:"z",kind:"constant",value:0},{id:"d",kind:"divide"},{id:"f",kind:"choose"},{id:"o",kind:"output"}],edges:[{from:"v",to:"d",port:"a"},{from:"z",to:"d",port:"b"},{from:"c",to:"f",port:"a"},{from:"v",to:"f",port:"b"},{from:"d",to:"f",port:"c"},{from:"f",to:"o",port:"a"}]};return K.investigate(b).count.demandOnly>0;});
 for(let i=0;i<240;i++){const now=1000+i*137;test("agenda-"+i,()=>{const s=R.add(R.blank(),job("r","interval")),r=R.tick(s,now);return r.executed.length===1&&r.state.jobs[0].nextAt>now&&r.state.jobs[0].nextAt-now<=1000&&R.tick(r.state,now).executed.length===0;});}
 return rows;
}
const results=testRuntime(require("../src/core/core.js"),require("../src/core/runtime.js"),require("../src/core/knowledge.js"));const failed=results.filter(x=>!x.ok);console.log(JSON.stringify({total:results.length,failed},null,2));if(failed.length)process.exitCode=1;
