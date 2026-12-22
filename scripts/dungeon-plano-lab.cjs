"use strict";
const fs=require("node:fs"),S=require("../src/core/dungeon-plano-lab.cjs");
const [mode,root,doc,lab,hash,...extra]=process.argv.slice(2);
try{
 if(extra.length||!mode)throw Error("Uso: requisitos | plano FONTE SOLICITACAO | bancada FONTE SOLICITACAO LAB HASH | conferir PASTA");
 const read=()=>{if(!doc||fs.statSync(doc).size>1700000)throw Error("Solicitacao ausente ou muito grande.");return JSON.parse(fs.readFileSync(doc,"utf8").replace(/^\uFEFF/,""));};
 let out;
 if(mode==="requisitos"&&!root)out=S.manifest;
 else if(mode==="plano"&&root&&doc&&!lab)out=S.summary(S.plan(root,read()));
 else if(mode==="bancada"&&root&&doc&&lab&&hash)out=S.stage(root,read(),lab,hash);
 else if(mode==="conferir"&&root&&!doc)out=S.verify(root);
 else if(mode==="receita-cafe"&&root&&!doc)out=require("../src/core/dungeon-cafe-build.cjs").plan(root);
 else if(mode==="compilar-cafe"&&root&&doc&&lab&&hash)out=require("../src/core/dungeon-cafe-build.cjs").execute(doc,root,lab,hash);
 else if(mode==="receita-porta"&&root&&!doc)out=require("../src/core/dungeon-cafe-build.cjs").plan(root,"porta");
 else if(mode==="compilar-porta"&&root&&doc&&lab&&hash)out=require("../src/core/dungeon-cafe-build.cjs").execute(doc,root,lab,hash,"porta");
 else if(mode==="compor-checkpoint"&&root&&doc&&lab&&!hash)out=S.compose(root,doc,lab);
 else if(mode==="receita-monstros"&&root&&!doc)out=require("../src/core/dungeon-cafe-build.cjs").plan(root,"monstros");
 else if(mode==="compilar-monstros"&&root&&doc&&lab&&hash)out=require("../src/core/dungeon-cafe-build.cjs").execute(doc,root,lab,hash,"monstros");
 else if(mode==="receita-sala"&&root&&!doc)out=require("../src/core/dungeon-cafe-build.cjs").plan(root,"sala");
 else if(mode==="compilar-sala"&&root&&doc&&lab&&hash)out=require("../src/core/dungeon-cafe-build.cjs").execute(doc,root,lab,hash,"sala");
 else if(mode==="receita-corneta"&&root&&!doc)out=require("../src/core/dungeon-cafe-build.cjs").plan(root,"corneta");
 else if(mode==="compilar-corneta"&&root&&doc&&lab&&hash)out=require("../src/core/dungeon-cafe-build.cjs").execute(doc,root,lab,hash,"corneta");
 else if(mode==="provar-novos-monstros"&&root&&!doc){
  if(fs.statSync(root).size>32768)throw Error("Fixture extensa.");
  const x=JSON.parse(fs.readFileSync(root,"utf8").replace(/^\uFEFF/,""));
  const e=require("../src/core/dungeon-regras-bancada.cjs").policyMonsters(x);
  const queue=[e.first],defeats=[];
  while(queue.length){const n=queue.shift(),step=e.death(n.id);defeats.push({creature:n,reward:step.reward,children:step.spawn.length});queue.push(...step.spawn);}
  out={fixtureOnly:true,defeats,stats:e.stats(),duplicate:e.death(e.first.id),runtime:false};
 }
 else if(mode==="provar-corredores"&&root&&!doc){
  if(fs.statSync(root).size>32768)throw Error("Fixture extensa.");
  const x=JSON.parse(fs.readFileSync(root,"utf8").replace(/^\uFEFF/,""));
  const e=require("../src/core/dungeon-regras-bancada.cjs").corridors(x.corridors);
  if(!Array.isArray(x.routes)||x.routes.length>12||!Array.isArray(x.links)||x.links.length>12||x.links.some(v=>!Array.isArray(v)||v.length!==2))throw Error("Fixture invalida.");
  out={fixtureOnly:true,routes:x.routes.map(id=>e.ruta(id)),links:x.links.map(([a,b])=>e.connect(a,b)),runtime:false};
 }
 else if(mode==="preparar-qa"&&root&&doc&&lab&&!hash)out=require("../src/core/dungeon-qa-lab.cjs").prepare(root,doc,lab);
 else if(mode==="conferir-qa"&&root&&!doc)out=require("../src/core/dungeon-qa-lab.cjs").report(root);
 else if(mode==="preflight-qa"&&root&&!doc)out=require("../src/core/dungeon-qa-lab.cjs").preflight(root);
 else if(mode==="rodar-qa-local"&&root&&doc&&lab&&!hash){ require("../src/core/dungeon-qa-lab.cjs").runLocal(root,doc,lab,m=>process.stderr.write(m)).then(r=>{console.log(JSON.stringify(r,null,2));if(!r.ok)process.exitCode=1;}).catch(e=>{console.error(e.message);process.exitCode=2;}); }
 else if(mode==="receita-reparo"&&root&&!doc)out=require("../src/core/dungeon-cafe-build.cjs").plan(root,"reparo");
 else if(mode==="compilar-reparo"&&root&&doc&&lab&&hash)out=require("../src/core/dungeon-cafe-build.cjs").execute(doc,root,lab,hash,"reparo");
 else if(mode==="preparar-qa-reparo"&&root&&doc&&lab&&!hash)out=require("../src/core/dungeon-qa-lab.cjs").prepare(root,doc,lab,"prova-reparo-qa.json");
 else if(mode==="receita-qa3"&&root&&!doc)out=require("../src/core/dungeon-cafe-build.cjs").plan(root,"qa3");
 else if(mode==="compilar-qa3"&&root&&doc&&lab&&hash)out=require("../src/core/dungeon-cafe-build.cjs").execute(doc,root,lab,hash,"qa3");
 else if(mode==="preparar-qa3"&&root&&doc&&lab&&!hash)out=require("../src/core/dungeon-qa-lab.cjs").prepare(root,doc,lab,"prova-qa3.json");
 else if(mode==="receita-qa4"&&root&&!doc)out=require("../src/core/dungeon-cafe-build.cjs").plan(root,"qa4");
 else if(mode==="compilar-qa4"&&root&&doc&&lab&&hash)out=require("../src/core/dungeon-cafe-build.cjs").execute(doc,root,lab,hash,"qa4");
 else if(mode==="preparar-qa4"&&root&&doc&&lab&&!hash)out=require("../src/core/dungeon-qa-lab.cjs").prepare(root,doc,lab,"prova-qa4.json");
 else if(mode==="receita-corneta-smoke"&&root&&!doc)out=require("../src/core/dungeon-cafe-build.cjs").plan(root,"smoke");
 else if(mode==="compilar-corneta-smoke"&&root&&doc&&lab&&hash)out=require("../src/core/dungeon-cafe-build.cjs").execute(doc,root,lab,hash,"smoke");
 else if(mode==="preparar-qa-smoke"&&root&&doc&&lab&&!hash)out=require("../src/core/dungeon-qa-lab.cjs").prepare(root,doc,lab,"prova-qa-smoke.json");
 else if(mode==="rodar-qa-smoke"&&root&&doc&&lab&&!hash){require("../src/core/dungeon-qa-lab.cjs").runLocal(root,doc,lab,m=>process.stderr.write(m),true).then(r=>{console.log(JSON.stringify(r,null,2));if(!r.ok)process.exitCode=1;}).catch(e=>{console.error(e.message);process.exitCode=2;});}
 else if(mode==="receita-qa5"&&root&&!doc)out=require("../src/core/dungeon-cafe-build.cjs").plan(root,"qa5");
 else if(mode==="compilar-qa5"&&root&&doc&&lab&&hash)out=require("../src/core/dungeon-cafe-build.cjs").execute(doc,root,lab,hash,"qa5");
 else if(mode==="preparar-qa5"&&root&&doc&&lab&&!hash)out=require("../src/core/dungeon-qa-lab.cjs").prepare(root,doc,lab,"prova-qa5.json");
 else if(mode==="receita-qa6"&&root&&!doc)out=require("../src/core/dungeon-cafe-build.cjs").plan(root,"qa6");
 else if(mode==="compilar-qa6"&&root&&doc&&lab&&hash)out=require("../src/core/dungeon-cafe-build.cjs").execute(doc,root,lab,hash,"qa6");
 else if(mode==="preparar-qa6"&&root&&doc&&lab&&!hash)out=require("../src/core/dungeon-qa-lab.cjs").prepare(root,doc,lab,"prova-qa6.json");
 else if(mode==="receita-qa7"&&root&&!doc)out=require("../src/core/dungeon-cafe-build.cjs").plan(root,"qa7");
 else if(mode==="compilar-qa7"&&root&&doc&&lab&&hash)out=require("../src/core/dungeon-cafe-build.cjs").execute(doc,root,lab,hash,"qa7");
 else if(mode==="preparar-qa7"&&root&&doc&&lab&&!hash)out=require("../src/core/dungeon-qa-lab.cjs").prepare(root,doc,lab,"prova-qa7.json");
 else if(mode==="exportar-clone-parcial"&&root&&doc&&lab&&hash)out=require("../src/core/dungeon-qa-lab.cjs").exportPartial(root,doc,lab,hash);
 else throw Error("Parametros invalidos. Nenhum procedimento executado.");
 if(!["rodar-qa-local","rodar-qa-smoke"].includes(mode))console.log(JSON.stringify(out,null,2));
}catch(e){console.error(e.message);process.exitCode=2;}
