"use strict";
const https=require("node:https");
const Engine=require("./core/course-refresh.js"),catalog=require("../tutoriais/catalogo.json");
const allow=Engine.allowlist(catalog.concat(require("./core/course-refresh-proposals.js")));
let inFlight=false,last=0,count=0,windowStart=0;
function getJSON(path){
 return new Promise((resolve,reject)=>{
 const req=https.get({hostname:"api.github.com",port:443,path,method:"GET",headers:{"User-Agent":"RIP-Course-Refresh/1","Accept":"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28"},timeout:8000},res=>{
 if(res.statusCode!==200){res.resume();return reject(Object.assign(Error("HTTP "+res.statusCode),{reason:res.statusCode===429||res.statusCode===403&&res.headers["x-ratelimit-remaining"]==="0"?"limite":res.statusCode===404||res.statusCode===401||res.statusCode===403?"sem-acesso":"sem-evidencia"}));}
 let length=0;const chunks=[];res.on("data",c=>{length+=c.length;if(length>2*1024*1024){req.destroy(Error("Limite de metadados"));return;}chunks.push(c);});res.on("end",()=>{try{resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));}catch(e){reject(e);}});res.on("error",reject);
 });req.on("timeout",()=>req.destroy(Error("Tempo esgotado")));req.on("error",reject);
 });
}
async function inspect(id,request=getJSON){const p=allow[id];if(!p)return {id,ok:false,reason:"sem-acesso"};try{const prefix="/repos/"+Engine.OWNER+"/"+encodeURIComponent(p.repo);const commits=await request(prefix+"/commits?per_page=1");const c=commits?.[0],ref={commit:c?.sha,tree:c?.commit?.tree?.sha};if(!/^[a-f0-9]{40}$/.test(ref.commit)||!/^[a-f0-9]{40}$/.test(ref.tree))throw Error("Referência inválida");const tree=await request(prefix+"/git/trees/"+ref.tree+"?recursive=1");return {id,ok:true,snapshot:Engine.snapshot(p,ref,tree)};}catch(e){return {id,ok:false,reason:e.reason||"offline"};}}
function registerCourseRefresh(){const {ipcMain}=require("electron");ipcMain.handle("rip:course-refresh",async(event,ids)=>{const url=event.senderFrame?.url||"";if(!url.startsWith("file:")||!url.endsWith("/src/interface/app.html"))throw Error("Origem não autorizada");if(!Array.isArray(ids)||ids.length<1||ids.length>3||ids.some(id=>!Number.isInteger(id)||!allow[id])||new Set(ids).size!==ids.length)throw Error("Seleção inválida");const now=Date.now();if(now-windowStart>3600000){windowStart=now;count=0;}if(inFlight||now-last<3000||count+ids.length>15) return ids.map(id=>({id,ok:false,reason:"limite"}));inFlight=true;last=now;count+=ids.length;try{const rows=[];for(const id of ids)rows.push(await inspect(id));return rows;}finally{inFlight=false;}});}
module.exports={registerCourseRefresh,inspect};
