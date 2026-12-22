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
 else throw Error("Parametros invalidos. Nenhum procedimento executado.");
 console.log(JSON.stringify(out,null,2));
}catch(e){console.error(e.message);process.exitCode=2;}
