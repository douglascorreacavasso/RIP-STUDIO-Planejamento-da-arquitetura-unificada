'use strict'
/* Copiar e apagar pastas sem fs.cpSync/fs.rmSync: no Windows, a versão nativa deles derruba o programa inteiro
   quando o caminho tem acento ou travessão, como a própria pasta do RIP. */
const fs=require('fs'),p=require('path')
function copiar(de,para,filtro){
 if(filtro&&!filtro(de))return 0
 const s=fs.lstatSync(de);if(s.isSymbolicLink())return 0
 if(!s.isDirectory()){fs.mkdirSync(p.dirname(para),{recursive:true});fs.copyFileSync(de,para);fs.utimesSync(para,s.atime,s.mtime);return 1}
 let n=0;fs.mkdirSync(para,{recursive:true});for(const e of fs.readdirSync(de))n+=copiar(p.join(de,e),p.join(para,e),filtro);return n
}
function apagar(f){
 let s;try{s=fs.lstatSync(f)}catch{return}
 if(s.isDirectory()&&!s.isSymbolicLink()){for(const e of fs.readdirSync(f))apagar(p.join(f,e));fs.rmdirSync(f);return}
 try{fs.unlinkSync(f)}catch(e){if(e.code!=='EPERM')throw e;fs.chmodSync(f,0o666);fs.unlinkSync(f)}
}
module.exports={copiar,apagar}
