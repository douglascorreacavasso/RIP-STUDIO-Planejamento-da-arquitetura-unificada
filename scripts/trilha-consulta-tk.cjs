"use strict";
const p=require("node:path"),S=require("../src/trilha-tk-sessao.cjs");
const [project,file,control,...extra]=process.argv.slice(2);
if(!project||!file||!control||extra.length){console.error("Uso: node scripts/trilha-consulta-tk.cjs PASTA ARQUIVO.PY SELETOR");process.exitCode=2;}
else S.scan(p.resolve(project),[file],file,control).then(r=>console.log(JSON.stringify(r))).catch(e=>{console.error(e.message);process.exitCode=2;});
