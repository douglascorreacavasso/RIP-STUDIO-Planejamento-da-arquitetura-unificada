/* node experiencias/revisar-popup-origami.cjs <checkout ORIGAMI c6d26d7> */
const fs=require("node:fs"), path=require("node:path"), assert=require("node:assert/strict");
const {execFileSync}=require("node:child_process");
const acorn=require("acorn"), HIP=require("../src/core/ast.js"), graph=require("../src/core/learning-graph.js")();
const root=path.resolve(process.argv[2]), arquivo="js/popup180.js";
const rev=execFileSync("git",["-C",root,"rev-parse","HEAD"],{encoding:"utf8"}).trim();
assert.equal(rev,"c6d26d7df8c22c0488c831f4afeea99caf8f5c5a");
const src=fs.readFileSync(path.join(root,arquivo),"utf8"), ferramentas=new Set(["resolverV","resolverCena","poligonos3D","soltas","conferir","ajustar","cortaCola","abasPolis","moldeSVG180","enfeite2D"]);
let limiteArquivo;
try{HIP.analyze(src,"script",acorn);}catch(e){limiteArquivo=e.message;}
const tree=acorn.parse(src,{ecmaVersion:2024,locations:true});
const membros=tree.body[0].expression.callee.body.body;
const revisao=membros.filter(n=>ferramentas.has(n.id?.name)).map(n=>{
 const {report:r}=HIP.analyze(src.slice(n.start,n.end),"script",acorn);
 return {funcao:n.id.name,linha:n.loc.start.line,nos:r.total,chamadas:r.calls.length,escopo:r.scope};
});
assert.equal(revisao.length,ferramentas.size);
const p=require(path.join(root,arquivo));
const q={id:1,nome:"V",a:45,phi:80,dir:1,y0:0,forma:[[0,-2],[3,-2],[3,2],[0,2]]};
const testes=[["controle",q,90,{poligonos:2,nan:false,avisosGraves:0}],
 ["angulo-invalido",q,NaN,{poligonos:2,nan:true,avisosGraves:0}],
 ["contorno-vazio",{...q,forma:[]},90,{poligonos:0,nan:false,avisosGraves:0}],
 ["contorno-colinear",{...q,forma:[[0,0],[1,0],[2,0]]},90,{poligonos:2,nan:false,avisosGraves:0}],
 ["contorno-ausente",{...q,forma:null},90,{erro:"TypeError"}],
 ["vinco-invalido",{...q,phi:NaN},90,{poligonos:0,nan:false,avisosGraves:0}]];
let memoria=graph.empty();
const casos=testes.map(([id,peca,angulo,esperado],i)=>{
 let observado;
 try{
  const out=p.poligonos3D([peca],angulo);
  observado={poligonos:out.polis.length,nan:out.polis.some(x=>x.pts.flat().some(v=>!Number.isFinite(v))),avisosGraves:p.conferir([peca],{largura:20,altura:20},{angulos:[90]}).filter(x=>x.grave).length};
 }catch(e){observado={erro:e.name};}
 assert.deepEqual(observado,esperado,id);
 memoria=graph.record(memoria,{kind:"evidence",at:1797937200000+i,projectId:"origami",projectLabel:"ORIGAMI",courseId:"popup-v1",file:arquivo,evidence:rev+"/"+id,outcome:id,source:"hip-ast + ORIGAMI runtime"});
 return {id,observado,defeito:id!=="controle"};
});
assert.deepEqual(graph.restore(JSON.parse(JSON.stringify(memoria))),memoria);
console.log(JSON.stringify({origami:rev,limiteArquivo,revisao,casos,resumo:graph.summary(memoria),memoria},null,2));
