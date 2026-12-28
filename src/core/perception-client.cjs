"use strict";
// Node/Electron main process only. No renderer credentials or remote URLs.
const MAX=4*1024*1024;
async function otaRegions(imagePng,token){
 if(typeof token!=="string"||!/^[A-Za-z0-9_-]{32,128}$/.test(token)||typeof imagePng!=="string"||imagePng.length>MAX)throw Error("Credencial ou PNG inválido");
 const body=JSON.stringify({protocol:"perception.rpc.v1",operation:"ui.detect",payload:{image_png:imagePng}});
 if(Buffer.byteLength(body)>MAX)throw Error("Solicitação excede limite");
 const r=await fetch("http://127.0.0.1:18741/v1/invoke",{method:"POST",redirect:"error",headers:{"Content-Type":"application/json","Authorization":"Bearer "+token},body,signal:AbortSignal.timeout(10000)});
 if(!r.ok){await r.body?.cancel();throw Error("OTA indisponível ou recusado");}
 let size=0;const chunks=[];
 for await(const c of r.body){size+=c.length;if(size>MAX)throw Error("Resposta excede limite");chunks.push(Buffer.from(c));}
 const v=JSON.parse(Buffer.concat(chunks).toString("utf8"));
 if(v.protocol!=="perception.rpc.v1"||v.engine!=="ota"||v.operation!=="ui.detect"||v.ok!==true||v.execution_authorized!==false||v.result?.schema!=="ota.ui-regions.v1")throw Error("Contrato OTA inválido");
 return v.result;
}
module.exports={otaRegions};
