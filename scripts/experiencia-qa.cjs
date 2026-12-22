"use strict";
const fs=require("node:fs"),p=require("node:path"),M=require("../src/core/experiencia-qa.cjs"),G=require("../src/core/learning-graph.js")();
function json(path){return JSON.parse(fs.readFileSync(path,"utf8").replace(/^\uFEFF/,""));}
const [mode,store,arg,prev,...extra]=process.argv.slice(2);
try{
 if(!store||extra.length)throw Error("Uso: consultar BANCA CASO.JSON | registrar BANCA PROVA.JSON ENTRADA.JSON");
 const base=fs.realpathSync(store);
 if(!/^experiencia-[a-z0-9._-]+$/i.test(p.basename(base)))throw Error("Grafo somente em uma bancada nomeada experiencia-.");
 const data=p.join(base,"experiencia-grafo.json"),internal=fs.existsSync(data)?json(data):G.empty();
 if(mode==="consultar"&&arg&&!prev)console.log(JSON.stringify(M.consult(internal,json(arg)),null,2));
 else if(mode==="registrar"&&arg&&prev){
  const e=json(prev),r=M.ingest(arg,e.previous??null,internal,e);
  if(!r.audit.duplicate&&r.audit.status!=="abster"){
   const tmp=data+".tmp";fs.writeFileSync(tmp,JSON.stringify(r.graph),{flag:"wx"});fs.renameSync(tmp,data);
   fs.appendFileSync(p.join(base,"auditoria.jsonl"),JSON.stringify(r.audit)+"\n");
  }
  console.log(JSON.stringify(r.audit,null,2));
 }else throw Error("Parametros invalidos.");
}catch(e){console.error(e.message);process.exitCode=2;}
