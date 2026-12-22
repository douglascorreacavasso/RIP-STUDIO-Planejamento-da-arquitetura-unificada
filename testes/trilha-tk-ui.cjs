"use strict";
const {app,BrowserWindow,session}=require("electron"),fs=require("node:fs"),p=require("node:path");
const pathRoot=p.resolve(__dirname,".."),profile=p.join(pathRoot,"perfil-tk-smoke"),docs=p.join(pathRoot,"docs-tk-smoke");
const target=p.join(docs,"GitHub","fixture-tk");
fs.mkdirSync(profile,{recursive:true});fs.mkdirSync(target,{recursive:true});
fs.writeFileSync(p.join(target,"test.py"),"from tkinter import ttk\nraise RuntimeError('SOURCE MUST NOT RUN')\ndef salvar():\n    return 1\nttk.Button(root,text='Salvar',command=lambda:salvar())\n");
app.setPath("userData",profile);app.setPath("sessionData",profile);app.setPath("documents",docs);app.disableHardwareAcceleration();
app.on("ready",()=>session.defaultSession.webRequest.onBeforeRequest({urls:["https://*/*","http://*/*"]},(_,cb)=>cb({cancel:true})));
const log=x=>fs.appendFileSync(p.join(pathRoot,"gui-tk-stage.log"),x+"\n"); app.on("ready",()=>log("ready")); process.on("unhandledRejection",e=>log(e.stack));const old=BrowserWindow.prototype.loadFile;const wait=t=>new Promise(r=>setTimeout(r,t));
BrowserWindow.prototype.loadFile=async function(...args){
 this.hide();this.webContents.setBackgroundThrottling(false);const win=this;log("created");
 const run=src=>win.webContents.executeJavaScript(src);
 const poll=async(src)=>{for(let i=0;i<40;i++){if(await run(src))return true;await wait(150);}return false;};
 const output={};
 try{
  await old.apply(win,args);log("loaded");
  await run('show("lessons"); undefined');log("show_lessons");
  const details='[...document.querySelectorAll("details")].find(a=>a.firstElementChild?.textContent?.includes("Laboratorio Tk"))';
  log("poll_start");output.panel=await poll('!!('+details+')');
  if(!output.panel)throw Error("Painel Tk nao abriu");
  await run(`{ const box=${details};box.open=true;box.querySelector("input").value="Salvar";box.querySelector("button").click(); } undefined`);
  output.evidence=await poll('('+details+').textContent.includes("salvar test.py:3")');
  if(!output.evidence)throw Error("Callback nao apareceu");
  await run('('+details+').querySelectorAll("button")[1].click(); undefined');
  output.feedback=await poll('('+details+').textContent.includes("Revisao registrada em memoria")');
  output.originalGraphUntouchedByFeedback=await run('!JSON.parse(localStorage.getItem("rip-learning-graph-v1")||"{}").events?.some(x=>x.source.startsWith("rip:trilha:"))');
  if(!output.feedback||!output.originalGraphUntouchedByFeedback)throw Error("Grafo temporario nao comprovado");
 }catch(e){output.error=e.message;}
 fs.writeFileSync(p.join(pathRoot,"gui-tk-result.json"),JSON.stringify(output));
 app.exit(output.error?1:0);
};
setTimeout(()=>app.exit(4),25000);
require(p.join(pathRoot,"src","main.cjs"));
