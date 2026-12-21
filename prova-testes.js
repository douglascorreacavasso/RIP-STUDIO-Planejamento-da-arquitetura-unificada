"use strict";
/* Prova 1: roda TODAS as suítes de teste do RIP Studio no Node do PC do doug. */
const {spawnSync}=require("child_process");
const fs=require("fs"),path=require("path");
const dir=path.join(__dirname,"testes");
const files=fs.readdirSync(dir).filter(f=>f.endsWith(".test.js")).sort();
let ok=0;const falhas=[];
for(const f of files){
 const r=spawnSync(process.execPath,[path.join(dir,f)],{encoding:"utf8",timeout:60000});
 const saida=(r.stdout||"").trim().split("\n");
 const ultima=saida[saida.length-1]||"";
 if(r.status===0){ok++;console.log("PASS "+f+" :: "+ultima);}
 else{falhas.push(f);console.log("FAIL "+f+" :: exit "+r.status+" :: "+(saida.slice(-2).join(" | ")||r.stderr));}
}
console.log("RESUMO-PC: "+ok+"/"+files.length+" suites aprovadas, "+falhas.length+" falha(s)");
if(falhas.length)process.exitCode=1;
