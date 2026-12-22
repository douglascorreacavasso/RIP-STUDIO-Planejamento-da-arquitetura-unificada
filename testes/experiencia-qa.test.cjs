"use strict";
const A=require("node:assert/strict"),M=require("../src/core/experiencia-qa.cjs"),G=require("../src/core/learning-graph.js")();
const holdout=[
 ["animacao-web","tempo-de-observacao",["cycles","late-sample"],"medir-durante-ciclo"],
 ["mesh-cad","ancaora",["attachment","native-contract"],null],
 ["mobiliario-cad","encaixe-capacidade",["placement","catalogue-evidence"],"consultar-geometria-real"],
 ["asset-audio","proveniencia-runtime",["expected-artifact","observed-mismatch"],"conferir-artefato-lido"],
 ["arquivo-node","precondicao-colecao",["exception","empty-collection"],"consultar-precondicao-da-colecao"],
 ["figura-render","visibilidade",["declared-geometry","visible-proof-failed"],"comparar-renderizacao"],
 ["asset-ator","ancora-nativa",["attachment","native-contract"],"inspecionar-ancora-nativa"],
 ["arquivo-node","precondicao-colecao",["exception"],null]
 ];
const manual=(x)=>{const k=M.RULES[x.kind];return k&&k.need.every(s=>x.signals.includes(s))?k.rule:null;};
let a=0,b=0;
for(const [domain,kind,signals,gold] of holdout){
 const x={domain,kind,signals};
 const fresh=M.consult(G.empty(),x);
 A.equal(fresh.rule,gold);a+=Number(fresh.rule===gold);b+=Number(manual(x)===gold);
}
A.deepEqual(M.metric({provas:[{nome:"a",ok:false},{nome:"b",ok:true}]},{segundos:2,provas:[{nome:"a",ok:true},{nome:"b",ok:false},{nome:"c",ok:true}]}),{seconds:2,total:3,accepted:2,common:2,corrected:1,regressions:1,repeated:0});
console.log(JSON.stringify({holdout:a,total:holdout.length,baselineManualForte:b,semExecucao:true,semTreinoNeural:true}));
