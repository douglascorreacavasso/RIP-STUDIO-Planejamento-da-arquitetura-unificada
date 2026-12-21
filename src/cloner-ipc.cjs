"use strict";
const {app,ipcMain}=require("electron"),path=require("node:path"),fs=require("node:fs"),{pathToFileURL}=require("node:url");
const createCloner=require("./core/cloner.js");
const SKIP=new Set([".git","node_modules"]);
function walk(root,out,depth){
 if(depth>6||out.length>=5000)return;
 let entries;try{entries=fs.readdirSync(root,{withFileTypes:true});}catch{return;}
 for(const en of entries){
  if(out.length>=5000)return;
  if(en.name.startsWith("$")||SKIP.has(en.name))continue;
  const full=path.join(root,en.name);
  if(en.isDirectory())walk(full,out,depth+1);
  else if(en.isFile()){let sz=0;try{sz=fs.statSync(full).size;}catch{}out.push({path:full,size:sz});}
 }
}
function registerCloner(){
 const CL=createCloner();
 const expected=pathToFileURL(path.join(__dirname,"interface/app.html")).href;
 const guard=e=>{if(!e.senderFrame||e.senderFrame!==e.sender.mainFrame||e.senderFrame.url.split("#")[0]!==expected)throw Error("Origem não autorizada");};
 ipcMain.handle("rip:clone-scan",(e,dir)=>{
  guard(e);
  const root=path.resolve(String(dir||""));
  if(!root||root.length>240)throw Error("Caminho inválido");
  const files=[];walk(root,files,0);
  if(!files.length)throw Error("Nenhum arquivo localizado na pasta informada");
  return CL.report(files);
 });
 ipcMain.handle("rip:clone-assembly",(e,filePath)=>{
  guard(e);
  const p=path.resolve(String(filePath||""));
  const st=fs.statSync(p);
  if(!st.isFile()||st.size>64*1024*1024)throw Error("Assembly fora do limite (64 MB) ou inexistente");
  return CL.parseDotNetNames(fs.readFileSync(p));
 });
 return CL;
}
module.exports={registerCloner};
