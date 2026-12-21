"use strict";
const fs=require("fs"),path=require("path"),{spawnSync}=require("child_process");
const repo=__dirname;
const out={ts:new Date().toISOString(),repo:repo,node:process.version,testes:[],cloner:null,erros:[]};
function tdir(){return path.join(repo,"testes");}
try{
 const files=fs.readdirSync(tdir()).filter(x=>x.endsWith(".test.js")).sort();
 for(const f of files){
  const r=spawnSync(process.execPath,[path.join(tdir(),f)],{encoding:"utf8",timeout:180000});
  const txt=(r.stdout||"")+(r.stderr||"");
  const m=txt.match(/(\d+) testes aprovados/);
  out.testes.push({arquivo:f,ok:r.status===0,aprovados:m?Number(m[1]):null,exit:r.status});
 }
}catch(e){out.erros.push("testes: "+e.message);}
try{
 const CL=require(path.join(repo,"src","core","cloner.js"))();
 const ROOT="C:\\Users\\Douglas\\Downloads\\Dungeon-Tycoon-SteamRIP.com\\Dungeon Tycoon";
 const SKIP=new Set([".git","node_modules"]);
 const files=[];
 (function walk(root,depth){
  if(depth>6||files.length>=5000)return;
  let entries;try{entries=fs.readdirSync(root,{withFileTypes:true});}catch(e){return;}
  for(const en of entries){
   if(files.length>=5000)return;
   if(en.name.startsWith("$")||SKIP.has(en.name))continue;
   const full=path.join(root,en.name);
   if(en.isDirectory())walk(full,depth+1);
   else if(en.isFile()){let sz=0;try{sz=fs.statSync(full).size;}catch(e){}files.push({path:full,size:sz});}
  }
 })(ROOT,0);
 const report=CL.report(files,{exeName:"DungeonTycoon.exe"});
 const dll=path.join(ROOT,"DungeonTycoon_Data","Managed","Assembly-CSharp.dll");
 const names=CL.parseDotNetNames(fs.readFileSync(dll));
 out.cloner={raiz:ROOT,arquivos_lidos:files.length,plataforma:report.platform,confianca:report.confidence,motor:report.engine,entradas:report.entryPoints,install:report.install,titulo_aula:report.lesson.title,passos_aula:report.lesson.steps,assembly:{identificadores:names.count,amostra:names.types.slice(0,40),textos:names.strings.length}};
}catch(e){out.erros.push("cloner: "+e.stack||e.message);}
try{fs.writeFileSync("C:\\Users\\Douglas\\AppData\\Roaming\\gensparkaio\\workspace\\rip-run-results.json",JSON.stringify(out,null,1));}catch(e){}
console.log("RESUMO: "+JSON.stringify({testes_ok:out.testes.filter(t=>t.ok).length,testes_total:out.testes.length,plataforma:out.cloner&&out.cloner.plataforma,assembly:out.cloner&&out.cloner.assembly&&out.cloner.assembly.identificadores,erros:out.erros.length}));
