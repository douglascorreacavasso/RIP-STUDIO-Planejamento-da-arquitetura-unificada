async function testOllama(create){
 const rows=[],test=async(name,f)=>{try{if(!await f())throw Error("resultado divergente");rows.push({name,ok:true});}catch(e){rows.push({name,ok:false,error:e.message});}},reject=async f=>{try{await f();return false;}catch{return true;}};
 const model={name:"fixture:1",size:12345,digest:"a".repeat(64)},raw={model:model.name,question:"Como funciona?",context:[{document:"doc",title:"Fonte",start:2,end:6,text:"RIP!"}]};
 const fixture=(response={done:true,message:{role:"assistant",content:"Resposta [F1]."}})=>{const calls=[];const api=create(async(method,route,body)=>{calls.push({method,route,body});return route==="/api/tags"?{models:[model]}:response;});return {api,calls};};
 await test("lista modelo permitido",async()=> (await fixture().api.list()).models[0].name===model.name);
 await test("filtra modelos remotos e sem digest",()=>fixture().api.models({models:[model,{...model,name:"x-cloud"},{...model,name:"x",remote_host:"remote"},{...model,name:"y",digest:""},{...model,name:"z",size:0}]}).length===1);
 await test("filtra duplicatas",()=>fixture().api.models({models:[model,model]}).length===1);
 await test("rejeita catálogo inválido",()=>reject(()=>fixture().api.models({})));
 await test("rejeita URL como modelo",()=>reject(()=>fixture().api.prepare({...raw,model:"https://host?query"})));
 await test("rejeita modelo cloud",()=>reject(()=>fixture().api.prepare({...raw,model:"model:cloud"})));
 await test("rejeita pergunta vazia",()=>reject(()=>fixture().api.prepare({...raw,question:" "})));
 await test("rejeita pergunta longa",()=>reject(()=>fixture().api.prepare({...raw,question:"a".repeat(4001)})));
 await test("rejeita mais de cinco fontes",()=>reject(()=>fixture().api.prepare({...raw,context:Array(6).fill(raw.context[0])})));
 await test("rejeita offsets inválidos",()=>reject(()=>fixture().api.prepare({...raw,context:[{...raw.context[0],end:5}]})));
 await test("rejeita fonte duplicada",()=>reject(()=>fixture().api.prepare({...raw,context:[raw.context[0],raw.context[0]]})));
 await test("contexto literal",()=>{const p=fixture().api.prepare(raw);return JSON.parse(p.body.messages[1].content).fontes[0].text==="RIP!"&&p.body.stream===false&&!Object.hasOwn(p.body,"tools");});
 await test("chat usa somente rotas previstas",async()=>{const f=fixture(),r=await f.api.chat(raw);return f.calls.map(x=>x.method+" "+x.route).join(",")==="GET /api/tags,POST /api/chat"&&r.references[0]==="F1"&&r.unknownReferences.length===0;});
 await test("modelo ausente bloqueia POST",async()=>{const f=fixture();return await reject(()=>f.api.chat({...raw,model:"outro"}))&&f.calls.length===1;});
 await test("referência inventada sinalizada",async()=> (await fixture({done:true,message:{role:"assistant",content:"[F8] [F1] [F8]"}}).api.chat(raw)).unknownReferences.join(",")==="F8");
 await test("tool calls rejeitadas",()=>reject(()=>fixture({done:true,message:{role:"assistant",content:"texto",tool_calls:[{}]}}).api.chat(raw)));
 await test("resposta incompleta rejeitada",()=>reject(()=>fixture({done:false,message:{role:"assistant",content:"texto"}}).api.chat(raw)));
 await test("resposta longa rejeitada",()=>reject(()=>fixture({done:true,message:{role:"assistant",content:"x".repeat(32001)}}).api.chat(raw)));
 await test("consulta sem documentos permitida",async()=> (await fixture().api.chat({...raw,context:[]})).unknownReferences[0]==="F1");
 await test("entrada não mutada",async()=>{const before=JSON.stringify(raw);await fixture().api.chat(raw);return before===JSON.stringify(raw);});
 for(let i=0;i<40;i++)await test("referência-"+i,async()=>{const f=fixture({done:true,message:{role:"assistant",content:"[F"+(i+2)+"]"}});return (await f.api.chat(raw)).unknownReferences.length===1;});
 return rows;
}
(async()=>{const create=require("../src/core/ollama.js"),{createTransport}=require("../src/ollama-transport.cjs"),http=require("node:http"),rows=await testOllama(create);
const server=http.createServer((req,res)=>{if(req.url==="/api/tags"){res.end(JSON.stringify({models:[{name:"fixture:1",size:100,digest:"a".repeat(64)}]}));return;}if(req.url==="/api/chat"){let text="";req.on("data",c=>text+=c);req.on("end",()=>{const body=JSON.parse(text);res.end(JSON.stringify({done:true,message:{role:"assistant",content:body.model==="fixture:1"?"Resposta de teste [F1]":"incorreto"}}));});return;}res.writeHead(404);res.end();});
await new Promise(r=>server.listen(0,"127.0.0.1",r));try{const transport=createTransport(server.address().port,2000),api=create(transport),answer=await api.chat({model:"fixture:1",question:"Teste",context:[{document:"doc",title:"Doc",start:0,end:4,text:"RIP!"}]});rows.push({name:"HTTP loopback real",ok:answer.answer==="Resposta de teste [F1]"&&answer.unknownReferences.length===0});let denied=false;try{await transport("GET","/api/pull",null);}catch{denied=true;}rows.push({name:"rota bloqueada",ok:denied});let capped=false;try{await createTransport(server.address().port,2000,8)("GET","/api/tags",null);}catch{capped=true;}rows.push({name:"limite resposta HTTP",ok:capped});}finally{await new Promise(r=>server.close(r));}
const failed=rows.filter(t=>!t.ok);console.log(JSON.stringify({total:rows.length,failed},null,2));if(failed.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
