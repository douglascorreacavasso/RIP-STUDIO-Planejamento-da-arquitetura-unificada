'use strict'
const assert=require('node:assert/strict'),fs=require('fs'),p=require('path'),crypto=require('crypto'),{spawnSync}=require('child_process'),R=require('../src/project-intake.cjs')
const base=p.join(__dirname,'..','fixture-'+crypto.randomUUID());fs.mkdirSync(base)
const app={getPath:()=>base},hash=b=>crypto.createHash('sha256').update(b).digest('hex')
const orig={schema:'rip.project-receipt.v1',id:'fixture-parent',objective:'Synthetic fixture',status:'queued',provenance:'Authorial fixture',evidence:'No external result yet'}
R.append(app,orig,base)
R.append(app,{...orig,id:'fixture-second'},base)
const original=p.join(base,'project-intake-v1.json'),before=fs.readFileSync(original),side=p.join(base,'project-evidence-v1.json')
const e={schema:'rip.project-evidence.v1',projectId:orig.id,status:'external-verified',verdict:'rejected',commit:'a'.repeat(40),proofSha256:hash('authorial failure'),scope:'synthetic',provenance:'operator-verified-public-commit'}
const withId=o=>({...o,eventId:'event-'+hash(o.projectId+'|'+o.commit+'|'+o.proofSha256)})
const ev=withId(e),ev2=withId({...e,verdict:'approved-limited',proofSha256:hash('authorial limited')})
const checks={}
function check(k,f){f();checks[k]=true}
check('legacy_cards_no_evidence',()=>assert.deepEqual(R.cards(app,()=>({})).map(c=>c.externalEvidence),[[],[]]))
check('missing_parent_refused',()=>assert.throws(()=>R.addEvidence(app,withId({...e,projectId:'unknown-parent'}))))
check('bad_schema',()=>assert.throws(()=>R.addEvidence(app,{...ev,schema:'bad'})))
check('raw_refused',()=>assert.throws(()=>R.addEvidence(app,{...ev,raw:'fixture'})))
check('path_refused',()=>assert.throws(()=>R.addEvidence(app,{...ev,path:'C:/secret'})))
check('secret_field_refused',()=>assert.throws(()=>R.addEvidence(app,{...ev,token:'mock-key'})))
check('arbitrary_event_id_refused',()=>assert.throws(()=>R.addEvidence(app,{...ev,eventId:'arbitrary-token'})))
check('wrong_status',()=>assert.throws(()=>R.addEvidence(app,{...ev,status:'rip-executed'})))
check('bad_proof',()=>assert.throws(()=>R.addEvidence(app,{...ev,proofSha256:'bad'})))
check('full_approval_refused',()=>assert.throws(()=>R.addEvidence(app,{...ev,verdict:'complete'})))
check('first_rejected',()=>assert.equal(R.addEvidence(app,ev).added,true))
check('duplicate_noop',()=>assert.equal(R.addEvidence(app,ev).added,false))
check('same_id_conflict',()=>assert.throws(()=>R.addEvidence(app,{...ev,verdict:'approved-limited'})))
check('second_limited',()=>assert.equal(R.addEvidence(app,ev2).added,true))
check('original_byte_identical',()=>assert.deepEqual(fs.readFileSync(original),before))
check('card_parent_progress_unchanged',()=>{const [a,b]=R.cards(app,()=>({}));assert.equal(a.id,'intake-fixture-parent');assert.equal(a.completo,false);assert.equal(a.feitos,1);assert.equal(a.passos.length,2);assert.equal(a.passos[1].estado,'pendente');assert.equal(a.externalEvidence.length,2);assert.equal(b.externalEvidence.length,0)})
const childCode="const R=require("+JSON.stringify(p.join(__dirname,'../src/project-intake.cjs'))+");const app={getPath:()=>"+JSON.stringify(base)+"};console.log(JSON.stringify(R.cards(app,()=>({})).map(c=>({id:c.id,complete:c.completo,events:c.externalEvidence.length}))))"
check('restart_readback',()=>{const r=spawnSync(process.execPath,['-e',childCode],{encoding:'utf8',windowsHide:true});assert.equal(r.status,0);assert.deepEqual(JSON.parse(r.stdout),[{id:'intake-fixture-parent',complete:false,events:2},{id:'intake-fixture-second',complete:false,events:0}])})
check('concurrent_lock_preserved',()=>{const lock=side+'.lock';fs.writeFileSync(lock,'other writer',{flag:'wx'});const r=spawnSync(process.execPath,['-e',"const R=require("+JSON.stringify(p.join(__dirname,'../src/project-intake.cjs'))+");R.addEvidence({getPath:()=>"+JSON.stringify(base)+"},"+JSON.stringify(ev)+")"],{windowsHide:true});assert.notEqual(r.status,0);assert.equal(fs.readFileSync(lock,'utf8'),'other writer');fs.unlinkSync(lock)})
const intact=fs.readFileSync(side)
check('corrupt_sidecar_fail_closed',()=>{fs.writeFileSync(side,'{corrupt');assert.throws(()=>R.cards(app,()=>({})));assert.throws(()=>R.addEvidence(app,ev));assert.equal(fs.readFileSync(side,'utf8'),'{corrupt');fs.writeFileSync(side,intact)})
check('orphan_fail_closed',()=>{const doc=JSON.parse(intact);doc.events.push(withId({...e,projectId:'missing-parent'}));fs.writeFileSync(side,JSON.stringify(doc));assert.throws(()=>R.cards(app,()=>({})));fs.writeFileSync(side,intact)})
check('original_end_byte_identical',()=>assert.deepEqual(fs.readFileSync(original),before))
const proof={schema:'rip-evidence-qa.v1',checks,passed:Object.keys(checks).length,originalSha256:hash(before),sidecarSha256:hash(intact),nativeCards:true,rendererVisualTest:false,productionTouched:false,limits:['operator attestation not cryptographic verification of public proof','stale lock fails closed needs explicit operator diagnosis','no live GUI proof']}
fs.writeFileSync(p.join(__dirname,'..','proof-sanitized.json'),JSON.stringify(proof,null,2));console.log(JSON.stringify(proof))
