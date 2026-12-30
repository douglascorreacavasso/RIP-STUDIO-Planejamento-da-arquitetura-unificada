const {perguntar}=require('./dialogo-ipc.cjs');
"use strict";
const {ipcMain,app,dialog,BrowserWindow,shell}=require("electron"),path=require("node:path"),fs=require("node:fs"),{pathToFileURL}=require("node:url");
const F=require("./grafo-fontes.cjs");
function registerGrafo(){
 const expected=pathToFileURL(path.join(__dirname,"interface/app.html")).href;
 const guard=e=>{if(!e.senderFrame||e.senderFrame!==e.sender.mainFrame||e.senderFrame.url.split("#")[0]!==expected)throw Error("Origem não autorizada");};
 const docs=()=>app.getPath("documents"),repoRIP=()=>{const r=path.join(docs(),"GitHub","RIP STUDIO — Planejamento da arquitetura unificada");return fs.existsSync(path.join(r,".git"))?r:path.join(__dirname,"..");};
 const nerael=()=>path.join(app.getPath("downloads"),"ARCH-NEURAL 3D-MNLS v3");
 ipcMain.handle("rip:grafo-fontes",e=>{guard(e);
  const lig=[["BAIXAR-VIDEOS","projeto:ext-video-hunter","melhorou"],["Mesa3D","projeto:mesa3d","e-o-mesmo"],["CIS","projeto:rip-studio","recebeu-clone-httrack"]];
  const fontes=F.grafosDoRIP(repoRIP());
  try{fontes.push(require('./learning-seed.cjs').packagedGraph(path.join(__dirname,'learning-seeds','20261230')))}catch(e){console.warn('RIP seed de grafo: '+e.message)}
  return {fontes,repos:F.grafoRepos(path.join(docs(),"GitHub"),Date.now(),lig)};
 });
 ipcMain.handle("rip:grafo-nerael",async(e,grafo)=>{guard(e);
  const dir=nerael();if(!fs.existsSync(dir))throw Error("Pasta do NERAEL não encontrada: "+dir);
  const win=BrowserWindow.fromWebContents(e.sender);
  const r=await perguntar(win,{type:"question",buttons:["Cancelar","Exportar"],defaultId:1,cancelId:0,message:"Espelhar o grafo do RIP no NERAEL?",detail:"Grava um pacote de intercâmbio em\n"+path.join(dir,"ENTRADA_RIP")+"\nO cérebro (.ngb) não é alterado: o NERAEL importa quando você mandar."});
  if(r.response!==1)return null;
  const pac=F.pacoteNerael(grafo,"RIP Studio");fs.mkdirSync(path.join(dir,"ENTRADA_RIP"),{recursive:true});
  const arq=path.join(dir,"ENTRADA_RIP","rip-grafo-"+new Date().toISOString().slice(0,19).replace(/[:T]/g,"-")+".json");
  fs.writeFileSync(arq,JSON.stringify(pac,null,1));shell.showItemInFolder(arq);return {arquivo:arq,contagem:pac.contagem};
 });
}
module.exports={registerGrafo};
