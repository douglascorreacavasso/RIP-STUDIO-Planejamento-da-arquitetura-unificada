"use strict";
const p=require("node:path");
const fs=require("node:fs");
const study=require("../src/estudo.cjs");
const trails=require("../src/trilha-sessao.cjs");
const [project,file,id,...rest]=process.argv.slice(2);
if(!project||!file||!id||rest.length){
 console.error("Uso: node scripts/trilha-consulta-local.cjs PASTA HTML ID");
 process.exitCode=2;
}else{
 try{
  const root=fs.realpathSync(p.resolve(project));
  const map=study.inspect(root);
  const result=trails.scan(root,map.files,file,id);
  console.log(JSON.stringify(result));
 }catch(err){console.error("Consulta local recusada:",err.message);process.exitCode=2;}
}
