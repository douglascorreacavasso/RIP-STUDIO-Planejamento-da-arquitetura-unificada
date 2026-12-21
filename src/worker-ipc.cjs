"use strict";
const {ipcMain}=require("electron"),{Worker}=require("node:worker_threads"),path=require("node:path"),{pathToFileURL}=require("node:url");
const B=require("./core/benchmark.js"),createJobs=require("./core/jobs.js");
function registerWorker(){
 const expected=pathToFileURL(path.join(__dirname,"interface/app.html")).href;
 const jobs=createJobs(data=>new Worker(path.join(__dirname,"benchmark-worker.cjs"),{workerData:data,resourceLimits:{maxOldGenerationSizeMb:128,maxYoungGenerationSizeMb:32,stackSizeMb:4}}),B.prepare,{set:setTimeout,clear:clearTimeout});
 const guard=e=>{if(!e.senderFrame||e.senderFrame!==e.sender.mainFrame||e.senderFrame.url.split("#")[0]!==expected)throw Error("Origem não autorizada");};
 ipcMain.handle("rip:benchmark-worker",async(e,graph,options)=>{guard(e);const owner=e.sender,close=()=>jobs.cancel(owner);owner.once("destroyed",close);try{return await jobs.run(owner,graph,options);}finally{owner.removeListener("destroyed",close);}});
 ipcMain.handle("rip:benchmark-cancel",e=>{guard(e);return jobs.cancel(e.sender);});
 return jobs;
}
module.exports={registerWorker};
