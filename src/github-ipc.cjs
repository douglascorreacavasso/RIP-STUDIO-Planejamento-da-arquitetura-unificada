"use strict";
const {app,ipcMain}=require("electron"),path=require("node:path"),{pathToFileURL}=require("node:url"),{execFile}=require("node:child_process");
const createGitHub=require("./core/github.js");
function runStep(step,cwd){
 return new Promise((resolve,reject)=>{
  execFile(step.cmd,step.args,{cwd,timeout:120000,maxBuffer:10*1024*1024,windowsHide:true},(err,stdout,stderr)=>{
   if(err){const e=new Error(String((stderr&&String(stderr))||err.message).slice(0,500));e.code=err.code;reject(e);return;}
   resolve(String(stdout||""));
  });
 });
}
function registerGitHub(){
 const G=createGitHub();
 const expected=pathToFileURL(path.join(__dirname,"interface/app.html")).href;
 const guard=e=>{if(!e.senderFrame||e.senderFrame!==e.sender.mainFrame||e.senderFrame.url.split("#")[0]!==expected)throw Error("Origem não autorizada");};
 ipcMain.handle("rip:github-plan",(e,action,params)=>{guard(e);return G.plan(action,params||{});});
 ipcMain.handle("rip:github-run",(e,planObj,opts)=>{
  guard(e);
  if(!planObj||!Array.isArray(planObj.steps))throw Error("Plano inválido");
  const cwd=opts&&typeof opts.cwd==="string"&&opts.cwd.trim()?path.resolve(opts.cwd):app.getPath("userData");
  if(cwd.length>240)return Promise.reject(new Error("Diretório de trabalho inválido"));
  return (async()=>{
   const results=[];
   for(const st of planObj.steps){
    if(!st||(st.cmd!=="git"&&st.cmd!=="gh")||!Array.isArray(st.args))throw Error("Comando não autorizado");
    try{results.push({cmd:st.cmd,args:st.args,out:await runStep(st,cwd)});}
    catch(err){if(st.optional&&(err.code==="ENOENT"||/ENOENT/.test(err.message))){results.push({cmd:st.cmd,args:st.args,skipped:"ferramenta não instalada"});continue;}throw err;}
   }
   return {ok:true,results};
  })();
 });
 return G;
}
module.exports={registerGitHub};
