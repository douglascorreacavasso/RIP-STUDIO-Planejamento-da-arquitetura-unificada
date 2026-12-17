async function testSemantic(create,R,O){
 const rows=[],test=async(name,f)=>{try{if(!await f())throw Error("resultado divergente");rows.push({name,ok:true});}catch(e){rows.push({name,ok:false,error:e.message});}},reject=async f=>{try{await f();return false;}catch{return true;}};
 const memory=R.restore({schema:"rip-document-memory/1",documents:[{id:"a",title:"Fluxo",text:"checkpoint regressão"},{id:"b",title:"Vídeo",text:"quadros movimento"},{id:"c",title:"Dados",text:"SQLite consulta"}]});
 const model={name:"fixture:embed",digest:"a".repeat(64),size:123};
 function fixture(){let digest=model.digest,calls=[];const request=async(method,p,b,s)=>{calls.push({method,p,b,s});if(p==="/api/tags")return {models:[{...model,digest}]};return {model:b.model,embeddings:b.input.map(t=>/sqlite|dados/i.test(t)?[0,0,1]:/video|vídeo|quadros/i.test(t)?[0,1,0]:[1,0,0])};};return {S:create(request,R,O(request)),calls,change:()=>digest="b".repeat(64)};}
 await test("normalização",()=>fixture().S.vectors({embeddings:[[3,4]]},1)[0][0]===.6);
 await test("vetor nulo",()=>reject(()=>fixture().S.vectors({embeddings:[[0,0]]},1)));
 await test("dimensão incompatível",()=>reject(()=>fixture().S.vectors({embeddings:[[1,0],[1,2,3]]},2)));
 await test("NaN rejeitado",()=>reject(()=>fixture().S.vectors({embeddings:[[1,NaN]]},1)));
 await test("contagem inválida",()=>reject(()=>fixture().S.vectors({embeddings:[[1,0]]},2)));
 await test("dimensão limitada",()=>reject(()=>fixture().S.vectors({embeddings:[Array(4097).fill(1)]},1)));
 await test("indexação e recuperação",async()=>{const f=fixture(),i=await f.S.build(memory,model.name),r=await f.S.search(i,"SQLite");return i.rows.length===3&&r.results[0].document==="c"&&r.results[0].score===1;});
 await test("origem literal",async()=>{const f=fixture(),i=await f.S.build(memory,model.name),r=await f.S.search(i,"quadros");const x=r.results[0];return x.document==="b"&&memory.documents[1].text.slice(x.start,x.end)===x.text;});
 await test("modelo alterado",async()=>{const f=fixture(),i=await f.S.build(memory,model.name);f.change();return reject(()=>f.S.search(i,"SQLite"));});
 await test("modelo ausente",()=>reject(()=>fixture().S.build(memory,"outro")));
 await test("memória vazia",()=>reject(()=>fixture().S.build(R.empty(),model.name)));
 await test("cancelamento",()=>reject(()=>fixture().S.build(memory,model.name,{aborted:true})));
 await test("orçamento",()=>reject(()=>fixture().S.build({schema:memory.schema,documents:Array.from({length:3},(_,i)=>({id:"a"+i,title:"d",text:"x".repeat(40000)}))},model.name)));
 await test("consulta vazia",async()=>{const f=fixture();return reject(()=>f.S.search({schema:"rip-semantic-index/1"}," "));});
 await test("sem truncamento",async()=>{const f=fixture();await f.S.build(memory,model.name);return f.calls.filter(c=>c.p==="/api/embed").every(c=>c.b.truncate===false&&c.b.input.length<=4);});
 for(let i=0;i<20;i++)await test("rank-"+i,async()=>{const f=fixture(),ix=await f.S.build(memory,model.name),r=await f.S.search(ix,"dados "+i);return r.results[0].document==="c";});
 return rows;
}
(async()=>{const create=require("../src/core/semantic.js"),R=require("../src/core/retrieval.js"),O=require("../src/core/ollama.js"),{createTransport}=require("../src/ollama-transport.cjs"),http=require("node:http"),rows=await testSemantic(create,R,O);
const model={name:"fixture:embed",size:100,digest:"a".repeat(64)};let closed=false,started;
const begin=new Promise(r=>started=r);
const server=http.createServer((req,res)=>{if(req.url==="/api/tags"){res.end(JSON.stringify({models:[model]}));return;}let body="";req.on("data",c=>body+=c);req.on("end",()=>{const b=JSON.parse(body);if(req.url==="/api/embed"){res.end(JSON.stringify({model:b.model,embeddings:b.input.map(t=>/SQLite/i.test(t)?[1,0]:[0,1])}));return;}if(req.url==="/api/chat"){res.on("close",()=>{closed=true;});started();return;}res.writeHead(404);res.end();});});
await new Promise(r=>server.listen(0,"127.0.0.1",r));try{const transport=createTransport(server.address().port,3000),S=create(transport,R,O(transport)),idx=await S.build(R.sample(),model.name),hits=await S.search(idx,"SQLite");rows.push({name:"HTTP embed real, vetores simulados pelo servidor fixture",ok:hits.results[0].document==="dados"});const c=new AbortController();const pending=transport("POST","/api/chat",{wait:true},c.signal).catch(e=>e.message);await Promise.race([begin,new Promise((_,rej)=>setTimeout(()=>rej(Error("Servidor fixture não iniciou")),1000))]);c.abort();const result=await pending;for(let i=0;i<20&&!closed;i++)await new Promise(r=>setTimeout(r,25));rows.push({name:"HTTP real: servidor fixture observou fechamento da conexão",ok:closed&&result==="Consulta cancelada"});}finally{server.closeAllConnections();await new Promise(r=>server.close(r));}
const failed=rows.filter(x=>!x.ok);console.log(JSON.stringify({total:rows.length,failed},null,2));if(failed.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
