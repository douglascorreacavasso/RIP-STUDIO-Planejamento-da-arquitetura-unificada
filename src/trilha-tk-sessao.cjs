"use strict";
const fs=require("node:fs"),p=require("node:path"),cp=require("node:child_process");
const C=require("./core/trilha-evento.cjs"),G=require("./core/learning-graph.js")();
function prepare(root,allowed,file,control){
 if(!Array.isArray(allowed)||!allowed.includes(file)||typeof file!=="string"||
  !/^[\p{L}\p{N}_. ()/-]+\.py$/iu.test(file)||p.isAbsolute(file)||file.split("/").some(t=>!t||t.startsWith("."))||
  typeof control!=="string"||!control.trim()||control.length>100||/[\x00-\x1f]/.test(control))throw Error("Selecione fonte Python indexado e controle literal.");
 const base=fs.realpathSync(root),target=fs.realpathSync(p.resolve(base,file)),relative=p.relative(base,target);
 if(!relative||relative===".."||relative.startsWith(".."+p.sep)||p.isAbsolute(relative))throw Error("Fonte fora da sessao.");
 return {base,file,control};
}
async function scan(root,allowed,file,control,history){
 const x=prepare(root,allowed,file,control),windows=process.platform==="win32";
 const exe=windows?p.join(process.env.SystemRoot||"C:\\Windows","py.exe"):"python3";
 const args=[...(windows?["-3"]:[]),"-I",p.join(__dirname,"core","trilha-tk.py"),x.base,x.file,x.control];
 let result;try{
  const output=await new Promise((yes,no)=>cp.execFile(exe,args,{windowsHide:true,timeout:3500,maxBuffer:64000,encoding:"utf8",cwd:__dirname},(e,s)=>e?no(e):yes(s)));
  result=JSON.parse(output);
 }catch{throw Error("Python 3.10+ indisponivel, ou fonte fora do limite/sem sintaxe valida.");}
 if(result?.schema!=="rip-trilha-tk/1"||result.semExecucao!==true||!Array.isArray(result.candidates)||result.candidates.length>1)throw Error("Resposta invalida do analisador.");
 const g=G.restore(history??G.empty());
 for(const t of result.candidates){
  if(!/^[a-f0-9]{32}$/.test(t.reviewId))throw Error("Evidencia invalida.");
  const read=g.events.find(e=>e.source==="rip:trilha:"+t.reviewId);
  t.feedback={accepted:Number(read?.outcome==="aceita"),rejected:Number(read?.outcome==="rejeitada")};
 }
 return result;
}
async function review(root,allowed,file,control,history,reviewId,decision){
 const x=await scan(root,allowed,file,control,history);
 const trail=x.candidates.find(t=>t.reviewId===reviewId);
 if(!trail)throw Error("A fonte mudou ou a evidencia nao pertence a consulta.");
 const key=require("node:crypto").createHash("sha256").update(fs.realpathSync(root).toLowerCase()).digest("hex").slice(0,20);
 return C.review(history??G.empty(),trail,decision,"tk"+key);
}
module.exports={scan,review};

