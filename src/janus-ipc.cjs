"use strict";
const {ipcMain}=require("electron"),{pathToFileURL}=require("node:url"),path=require("node:path");
const {runJanus}=require("./janus-transport.cjs");
function registerJanus(){
 const expected=pathToFileURL(path.join(__dirname,"interface/app.html")).href;let busy=false;
 ipcMain.handle("rip:janus-review",async(event,raw)=>{
  if(!event.senderFrame||event.senderFrame!==event.sender.mainFrame||event.senderFrame.url.split("#")[0]!==expected)throw Error("Origem não autorizada");
  if(busy)return {estado:"abster_motor",motivo:"revisão ocupada"};
  busy=true;try{return await runJanus(raw);}finally{busy=false;}
 });
}
module.exports={registerJanus};

