"use strict";
function createGuard(C,P,Q,H){
 const encode=p=>JSON.stringify(p,(_k,v)=>Object.is(v,-0)?{signedZero:true}:v);
 const signature=p=>encode(C.project(p)),suiteSignature=s=>encode(Q.restore(s));
 function inspect(raw,suite){
  const project=C.project(raw),s=Q.restore(suite),plan=P.plan(project.graph),initial=Q.run(project.graph,s);
  let candidate=null,after=null,reason;
  if(plan.status!=="verificado")reason="sem poda verificada";
  else if(initial.passed!==initial.total)reason="regressão anterior não passou";
  else{candidate=C.project({...project,graph:P.apply(project.graph,plan)});after=Q.run(candidate.graph,s);reason=after.passed===after.total?"aprovável":"regressão posterior não passou";}
  const count=r=>r?{total:r.total,passed:r.passed,failed:r.failed,errors:r.errors}:null;
  return {schema:"rip-guarded-change/1",projectSignature:signature(project),suiteSignature:suiteSignature(s),status:reason==="aprovável"?"verified":"blocked",reason,removed:plan.removed,before:count(initial),after:count(after),nodesBefore:plan.before,nodesAfter:plan.after,document:candidate?Q.document(candidate).summary:null,scope:"Poda restrita; suíte explícita deve passar nos dois modos antes e depois; não garante todos os comportamentos."};
 }
 function publicReport(p){const {projectSignature,suiteSignature,...report}=p;return report;}
 function apply(raw,suite,proposal,history,memory,at){
  if(!proposal||proposal.projectSignature!==signature(raw)||proposal.suiteSignature!==suiteSignature(suite))throw Error("Projeto ou suíte mudou; reavalie");
  const check=inspect(raw,suite);if(check.status!=="verified")throw Error("Alteração bloqueada: "+check.reason);
  const current=C.project(raw),candidate=C.project({...current,graph:P.apply(current.graph,P.plan(current.graph))});
  const nextHistory=H.save(history,current,"Antes de otimização com regressão",at),nextMemory=P.record(memory,current.graph,at,"aplicado");
  return {project:candidate,history:nextHistory,memory:nextMemory,report:publicReport(check)};
 }
 return {inspect,apply,publicReport};
}
const RIPGuard=createGuard(...(typeof module!=="undefined"&&module.exports?[require("./core.js"),require("./companion.js"),require("./qa.js"),require("./history.js")]:[globalThis.RIPCore,globalThis.RIPCompanion,globalThis.RIPQA,globalThis.RIPHistory]));
if(typeof module!=="undefined"&&module.exports)module.exports=RIPGuard;else globalThis.RIPGuard=RIPGuard;
