"use strict";
const {ipcMain}=require("electron"),path=require("node:path"),{pathToFileURL}=require("node:url");
const createOllama=require("./core/ollama.js"),{createTransport}=require("./ollama-transport.cjs");
function registerOllama(request=createTransport()){
 const api=createOllama(request),expected=pathToFileURL(path.join(__dirname,"interface/app.html")).href;
 let busy=false;
 const guard=e=>{if(!e.senderFrame||e.senderFrame!==e.sender.mainFrame||e.senderFrame.url!==expected)throw Error("Origem não autorizada");};
 ipcMain.handle("rip:ollama-list",async e=>{guard(e);if(busy)throw Error("Ollama ocupado");busy=true;try{return await api.list();}finally{busy=false;}});
 ipcMain.handle("rip:ollama-chat",async(e,raw)=>{guard(e);if(busy)throw Error("Ollama ocupado");busy=true;try{return await api.chat(raw);}finally{busy=false;}});
}
module.exports={registerOllama};
