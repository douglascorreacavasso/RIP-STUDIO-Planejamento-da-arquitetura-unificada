'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const B=path.resolve(__dirname,'..'),M=require(path.join(B,'src','cain-mesas.cjs')),tests=[];
const ask=(a,scope,table,labels=['A','B','C'])=>a.suggest(scope,{desk:'software',table,labels});
const cases=(n,fn)=>{try{tests.push({name:n,ok:true,detail:fn()})}catch(e){tests.push({name:n,ok:false,error:String(e.stack)})}};
const complete=x=>assert(x.status==='validado-tecnicamente'&&x.proof.exact&&x.proof.rows.length===8&&x.used<=100000);
const a=M.create();
cases('cold, feedback, replay, equal table, new rule, separate project',()=>{
 let c=ask(a,'fixture-a','00000001');complete(c);
 assert.equal(c.method,'exact_strategy');let v=a.feedback('fixture-a',{desk:'software',id:c.id,accept:true});assert.equal(v.ruleRecords,1);
 assert.throws(()=>a.feedback('fixture-a',{desk:'software',id:c.id,accept:true}),/expirado/);
 let hot=ask(a,'fixture-a','00000001');complete(hot);assert(hot.used<c.used);
 let fresh=ask(a,'fixture-b','00000001');complete(fresh);assert.equal(fresh.used,c.used);
 let other=ask(a,'fixture-a','01111111');complete(other);assert(other.used<fresh.used);assert(other.methodProgram.some(x=>x.node==='join_nand'&&x.attempted_structures>0));
 let baseline=ask(M.create(),'cold-or','01111111');complete(baseline);assert.equal(JSON.stringify(other.proof.rows.map(x=>x.value)),JSON.stringify(baseline.proof.rows.map(x=>x.value)));
 assert.throws(()=>a.feedback('fixture-a',{desk:'software',id:hot.id,accept:true}),/expirado/);
 let rejected=a.feedback('fixture-a',{desk:'software',id:other.id,accept:false});assert.equal(rejected.ruleRecords,1);assert.equal(rejected.feedbackRecords,2);
 return {cold:c.used,hot:hot.used,newRule:other.used,sameInputColdCAIN:baseline.used,lookupBaselineRows:8,isolatedFresh:fresh.used,feedback:v,rejected};
});
cases('independent exhaustive holdout majority, sparse abstention, stale ticket',()=>{
 const x=ask(a,'fixture-a','00010111');complete(x);
 for(const row of x.proof.rows){const expected=[0,1,2].filter(i=>row.row&(1<<i)).length>=2?1:0;assert.equal(row.value,expected)}
 const sparse=ask(a,'fixture-a','000???11');assert.equal(sparse.status,'abstencao');assert(!sparse.ast&&!sparse.proof);
 assert.throws(()=>a.feedback('fixture-a',{desk:'software',id:x.id,accept:true}),/expirado/);
 return {majorityUsed:x.used,majorityMethod:x.method,question:sparse.question,sparseStatus:sparse.cainStatus};
});
cases('logo generation, native PNG/ICO receipt, negative geometry and scope',()=>{
 const x=a.suggest('fixture-a',{desk:'logo',palette:'oceano',authorized:true});complete(x);
 assert.equal(x.candidates.length,4);assert.equal(x.candidates.filter(c=>c.selected).length,3);assert(x.candidates.every(c=>c.selected===c.baselineSelected));
 const bad=x.candidates.find(c=>!c.selected);assert(bad.metrics.margin<24);assert.throws(()=>a.feedback('fixture-a',{desk:'logo',id:x.id,accept:true,candidateId:bad.id}),/nao validado/);
 assert.throws(()=>a.feedback('fixture-a',{desk:'software',id:x.id,accept:true}),/expirado/);
 assert.throws(()=>a.feedback('fixture-other',{desk:'logo',id:x.id,accept:true,candidateId:'orbita'}),/expirado/);
 const ok=a.feedback('fixture-a',{desk:'logo',id:x.id,accept:true,candidateId:'orbita'});assert.equal(ok.ruleRecords,1);
 const y=a.suggest('fixture-a',{desk:'logo',palette:'terra',authorized:true});complete(y);assert(y.used<x.used);assert.notEqual(x.candidates[0].pngSha,y.candidates[0].pngSha);
 const z=a.feedback('fixture-a',{desk:'logo',id:y.id,accept:false,candidateId:'orbita'});assert.equal(z.ruleRecords,1);
 return {cold:x.used,hot:y.used,positive:ok,negative:z,candidates:x.candidates.map(({id,pngSha,icoSha,metrics,flags,selected})=>({id,pngSha,icoSha,metrics,flags,selected}))};
});
cases('unsupported, injection, invalid project payload',()=>{
 for(const i of [{desk:'logo',palette:'oceano',authorized:false},{desk:'logo',palette:'javascript:alert(1)',authorized:true},{desk:'software',table:'process.exit()',labels:['a','b','c']},{desk:'unknown',foo:1},{desk:'software',table:'00000001',labels:['a','b','c'],source:'anything'}])assert.throws(()=>a.suggest('fixture-a',i));
 assert.throws(()=>M.buildGraph({op:'eval',source:'process.exit()'},0),/bloqueado/);
 const x=ask(a,'fixture-input','00000001',['<script>','constructor','require("fs")']);complete(x);assert(!x.code.includes('script')&&!x.code.includes('require'));
 return {sourceNeverExecuted:true,scope:'fixed DSL and RIP core, labels rendered as text'};
});
const proof={version:'rip-cain-r19-test/1',tests,passed:tests.filter(t=>t.ok).length,total:tests.length,scope:'native Node adapter; GUI tested separately'};
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(proof,null,2));console.log(JSON.stringify(proof));if(proof.passed!==proof.total)process.exitCode=1;
