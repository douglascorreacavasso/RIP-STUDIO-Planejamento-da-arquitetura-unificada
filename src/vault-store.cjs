"use strict";
const fs=require("node:fs"),path=require("node:path"),{randomUUID}=require("node:crypto");
function createFileStore(dir){
 const file=path.join(dir,"vault-v1.json");
 function read(){
  try{const s=fs.lstatSync(file);if(!s.isFile()||s.isSymbolicLink()||s.size>1000000)throw Error("Arquivo do cofre inválido");return JSON.parse(fs.readFileSync(file,"utf8"));}catch(e){if(e.code==="ENOENT")return null;throw Error("Não foi possível ler o cofre; arquivo preservado");}
 }
 function write(data){
  const encoded=JSON.stringify(data);if(Buffer.byteLength(encoded)>1000000)throw Error("Limite do cofre");
  fs.mkdirSync(dir,{recursive:true,mode:0o700});
  const tmp=path.join(dir,"vault-"+randomUUID()+".tmp");let fd;
  try{fd=fs.openSync(tmp,"wx",0o600);fs.writeFileSync(fd,encoded,"utf8");fs.fsyncSync(fd);fs.closeSync(fd);fd=undefined;fs.renameSync(tmp,file);}
  catch{throw Error("Não foi possível gravar o cofre; estado anterior preservado se a troca não ocorreu");}
  finally{if(fd!==undefined)try{fs.closeSync(fd);}catch{}try{fs.unlinkSync(tmp);}catch{}}
 }
 return {read,write};
}
module.exports={createFileStore};
