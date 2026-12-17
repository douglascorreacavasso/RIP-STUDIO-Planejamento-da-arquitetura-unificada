"use strict";
const http=require("node:http");
function createTransport(port=11434,timeout=120000,maxBytes=1048576){
 // Port is injectable solely by trusted main-process tests, never renderer input.
 return (method,route,body,signal)=>new Promise((resolve,reject)=>{
  if(!((method==="GET"&&route==="/api/tags")||(method==="POST"&&["/api/chat","/api/embed"].includes(route)))){reject(Error("Rota não autorizada"));return;}
  if(signal?.aborted){reject(Error("Consulta cancelada"));return;}
  const data=body===null?null:JSON.stringify(body);
  if(data!==null&&Buffer.byteLength(data)>65536){reject(Error("Consulta acima do limite"));return;}
  let timer,done=false,req;
  const finish=(error,value)=>{if(done)return;done=true;clearTimeout(timer);signal?.removeEventListener("abort",abort);if(error){req?.destroy();reject(Error(error));}else resolve(value);};
  const abort=()=>finish("Consulta cancelada");
  req=http.request({hostname:"127.0.0.1",port,path:route,method,agent:false,headers:{Accept:"application/json",...(data===null?{}:{"Content-Type":"application/json","Content-Length":Buffer.byteLength(data)})}},res=>{
   if(res.statusCode!==200){res.destroy();finish("Ollama respondeu com erro HTTP "+res.statusCode);return;}
   let total=0;const chunks=[];res.on("data",chunk=>{total+=chunk.length;if(total>maxBytes){res.destroy();finish("Resposta Ollama acima do limite");return;}chunks.push(chunk);});
   res.on("error",()=>finish("Resposta Ollama interrompida"));res.on("aborted",()=>finish("Resposta Ollama interrompida"));
   res.on("end",()=>{if(done)return;try{finish(null,JSON.parse(Buffer.concat(chunks).toString("utf8")));}catch{finish("JSON Ollama inválido");}});
  });
  req.on("error",()=>finish("Ollama local indisponível ou conexão interrompida"));
  timer=setTimeout(()=>finish("Prazo Ollama excedido"),timeout);
  signal?.addEventListener("abort",abort,{once:true});if(signal?.aborted){abort();return;}req.end(data??undefined);
 });
}
module.exports={createTransport};
