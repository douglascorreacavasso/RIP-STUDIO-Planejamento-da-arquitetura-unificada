"use strict";
const {ipcMain}=require("electron"),path=require("node:path"),{pathToFileURL}=require("node:url");
const createOllama=require("./core/ollama.js"),{createTransport}=require("./ollama-transport.cjs");
function registerOllama(request=createTransport()){
 const api=createOllama(request),expected=pathToFileURL(path.join(__dirname,"interface/app.html")).href;let active=null;
 const guard=e=>{if(!e.senderFrame||e.senderFrame!==e.sender.mainFrame||e.senderFrame.url!==expected)throw Error("Origem não autorizada");};
 async function invoke(e,fn){guard(e);if(active)throw Error("Ollama ocupado");const owner=e.sender,controller=new AbortController(),job={owner,controller},close=()=>controller.abort();active=job;owner.once("destroyed",close);try{return await fn(controller.signal);}finally{owner.removeListener("destroyed",close);if(active===job)active=null;}}
 ipcMain.handle("rip:ollama-list",e=>invoke(e,s=>api.list(s)));
 ipcMain.handle("rip:ollama-chat",(e,raw)=>invoke(e,s=>api.chat(raw,s)));
 ipcMain.handle("rip:ollama-cancel",e=>{guard(e);if(!active||active.owner!==e.sender)return false;active.controller.abort();return true;});
}
module.exports={registerOllama};
