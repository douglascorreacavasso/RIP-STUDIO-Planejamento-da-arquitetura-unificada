"use strict";
const {inspect}=require("../src/course-refresh-ipc.cjs"),assert=require("node:assert/strict"),sha=n=>String(n).repeat(40);
(async()=>{
let calls=[];const ok=await inspect(10,async p=>{calls.push(p);return p.includes("/commits?")?[{sha:sha(1),commit:{tree:{sha:sha(2)}}}]:{sha:sha(2),tree:[{path:"src/main.js",type:"blob",mode:"100644",sha:sha(3),size:21}],truncated:false}});
assert(ok.ok);assert.equal(calls.length,2);assert.equal(calls[0],"/repos/douglascorreacavasso/ORIGAMI/commits?per_page=1");assert.equal(calls[1],"/repos/douglascorreacavasso/ORIGAMI/git/trees/"+sha(2)+"?recursive=1");
console.log("PASS: somente endpoints metadata de origem pinada (2 chamadas inertes)");
calls=[];const n=await inspect(999,async p=>{calls.push(p);throw Error("não deveria chamar")});assert(!n.ok);assert.equal(calls.length,0);console.log("PASS: id não autorizado gera zero chamadas");
for(const reason of ["sem-acesso","limite","offline"]){const res=await inspect(10,async()=>{throw Object.assign(Error("fixture"),{reason})});assert.equal(res.reason,reason);console.log("PASS: estado "+reason);}
const malformed=await inspect(10,async()=>[{sha:"../foo",commit:{tree:{sha:sha(2)}}}]);assert(!malformed.ok);console.log("PASS: referência inválida recusada antes da árvore");
console.log("6/6 transport tests, ZERO network");
})().catch(e=>{console.error(e);process.exitCode=1;});
