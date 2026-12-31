'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),os=require('node:os'),C=require('node:crypto'),{spawnSync}=require('node:child_process')
const tmp=fs.mkdtempSync(P.join(os.tmpdir(),'rip-review-synthetic-')),base=P.resolve(__dirname,'../..'),overlay=P.resolve(__dirname),sha=b=>C.createHash('sha256').update(b).digest('hex')
let n=0
function check(name,f){f();console.log('PASS '+(++n)+' '+name)}
async function checkAsync(name,f){await f();console.log('PASS '+(++n)+' '+name)}
const put=(f,b)=>{fs.mkdirSync(P.dirname(f),{recursive:true});fs.writeFileSync(f,b)}
function reconstruct(patch,before){
 assert.equal(sha(before),patch.before);let cursor=0,parts=[]
 for(const s of patch.splices){assert(Number.isInteger(s.start)&&Number.isInteger(s.end)&&cursor<=s.start&&s.start<=s.end&&s.end<=before.length);assert.equal(sha(before.subarray(s.start,s.end)),s.removed_sha256);parts.push(before.subarray(cursor,s.start),Buffer.from(s.insert_base64,'base64'));cursor=s.end}
 parts.push(before.subarray(cursor));const out=Buffer.concat(parts);assert.equal(out.length,patch.size);assert.equal(sha(out),patch.after);return out
}
async function main(){
 const manifest=JSON.parse(fs.readFileSync(P.join(overlay,'MANIFEST.json'),'utf8'))
 for(const e of manifest.files.filter(x=>x.before===null))check('payload pin '+e.path,()=>{assert.equal(sha(fs.readFileSync(P.join(overlay,e.artifact))),e.after)})
 const isolated=P.join(tmp,'overlay');fs.cpSync(P.join(overlay,'payload'),isolated,{recursive:true})
 const src=P.join(isolated,'src')
 const linksPatch=JSON.parse(fs.readFileSync(P.join(overlay,'patches/src/rip-project-links.cjs.json'),'utf8'))
 const linkBefore=fs.readFileSync(P.join(base,'src/rip-project-links.cjs'))
 check('R2 link preimage pin',()=>assert.equal(sha(linkBefore),linksPatch.before))
 put(P.join(src,'rip-project-links.cjs'),reconstruct(linksPatch,linkBefore))
 check('changed preimage rejected',()=>assert.throws(()=>reconstruct(linksPatch,Buffer.from('tampered'))))
 const H=require(P.join(src,'rip-native-observation-host.cjs')),W=require(P.join(src,'rip-typed-workflow-r2.cjs')),I=require(P.join(src,'rip-compound-intent.cjs')),L=require(P.join(src,'rip-project-links.cjs')),R=require(P.join(src,'rip-compound-mesa.cjs'))
 const native=P.join(tmp,'native'),source=P.join(tmp,'source'),profile=P.join(tmp,'profile'),installation=P.join(tmp,'install');[native,source,profile,installation].forEach(d=>fs.mkdirSync(d))
 // Source pins from public base and pinned Acorn; LF→CRLF permitted only when exact SHA matches.
 const acornRoot=P.dirname(require.resolve('acorn/package.json'))
 for(const [f,h] of Object.entries(H.PIN)){
  const b=fs.readFileSync(f.startsWith('node_modules/acorn/')?P.join(acornRoot,f.slice('node_modules/acorn/'.length)):P.join(base,f))
  const text=b.toString('utf8').replace(/\r\n/g,'\n'),c=[b,Buffer.from(text),Buffer.from(text.replace(/\n/g,'\r\n'))].find(x=>sha(x)===h)
  assert.ok(c,'native pin unavailable '+f);put(P.join(native,f),c)
 }
 check('native pin closure from public code',()=>assert.equal(H.pinNative(native),W.digest(H.PIN)))
 const authored={'main.mjs':Buffer.from("import { amount } from './amount.mjs';\nexport function total() { return amount + 2; }\n"),'amount.mjs':Buffer.from('export const amount = 3;\n'),'extra.py':Buffer.from('def fixture():\n    return 1\n')}
 const records=Object.entries(authored).map(([path,b])=>{put(P.join(source,path),b);return {path,size_bytes:b.length,sha256:sha(b),git_blob_sha1:C.createHash('sha1').update(Buffer.concat([Buffer.from('blob '+b.length+'\0'),b])).digest('hex')}})
 const m={schema:'player-analysis-source-snapshot/1',repository:'example/synthetic',canonical_commit:'a'.repeat(40),source_count:records.length,source_bytes:records.reduce((s,x)=>s+x.size_bytes,0),sources:records,analysis_documents:[]}
 const mf=P.join(source,'MANIFEST-GIT-ORIGEM.json');put(mf,JSON.stringify(m));const manifestSha=sha(fs.readFileSync(mf))
 check('synthetic snapshot exact closure',()=>assert.equal(H.sourceSnapshot(source,manifestSha).m.source_count,3))
 check('source tamper rejected',()=>{put(P.join(source,'main.mjs'),'other');assert.throws(()=>H.sourceSnapshot(source,manifestSha));put(P.join(source,'main.mjs'),authored['main.mjs'])})
 const objective='Minere referências autorizadas. Clone funcionalmente as capacidades faltantes. Integre os módulos em código próprio.'
 check('compound request recognized',()=>assert.equal(I.classifyCompound(objective),true))
 for(const t of ['Documente como minerar, clonar funcionalmente e integrar módulos.','Não minere. Clone funcionalmente e integre módulos.','Aplique melhoria geral.','Minere referências. Clone funcionalmente, mas não integre módulos.'])check('not compound '+n,()=>assert.equal(I.classifyCompound(t),false))
 const projectId='local-'+sha(Buffer.from(installation.toLowerCase())),q={projectId,handoffId:'fixture-handoff',objective,nativeRoot:source}
 const rm=R.createCompoundMesa({profile,nativeRoot:native})
 await checkAsync('unbound compound cannot operate',async()=>{const r=await rm.plan(q);assert.equal(r.pode,false);assert.equal(r.clarificationRequired,true);assert.equal(r.itens.length,0)})
 const c={id:projectId,root:installation,local:true,objetivo:null,final:{existe:true,caminho:installation}},info=L.sourceInfo(source)
 L.bind(profile,c,info,[c],[])
 let plan=await rm.plan(q),wf=plan.workflow.workflowId
 await checkAsync('six stages, no premature execution or plan',async()=>{assert.equal(plan.pode,false);assert.equal(plan.workflow.total,6);assert.equal(plan.workflow.verifiedCount,0);assert.equal(plan.itens.length,0)})
 await checkAsync('unregistered role rejected',async()=>assert.rejects(rm.step(q,wf,'functionalClone')))
 let observed=await rm.step(q,wf,'inventory');check('actual inventory motor observes 3 sources',()=>{assert.equal(observed.workflow.verifiedCount,1);assert.equal(observed.observation.metric.files,3);assert.equal(observed.observation.executionConfirmed,false);assert.equal(observed.observation.codeChanged,false)})
 let repeated=await rm.step(q,wf,'inventory');check('repeat reuses native receipt',()=>assert.equal(repeated.observation.receiptId,observed.observation.receiptId))
 let mapped=await rm.step(q,wf,'moduleMap');check('actual module-map motor resolves ESM relationship',()=>{assert.equal(mapped.workflow.verifiedCount,2);assert.equal(mapped.observation.metric.files,2);assert.equal(mapped.observation.metric.edges,1);assert.equal(mapped.observation.metric.parseErrors,0)})
 check('three unavailable stages do not count as done',()=>{assert.equal(mapped.workflow.complete,false);assert.equal(mapped.workflow.steps.filter(s=>s.status==='capability_missing').length,3);assert.equal(H.sourceSnapshot(source,manifestSha).digest,manifestSha)})
 await checkAsync('repeat plan resumes same workflow',async()=>{const r=await rm.plan(q,{resumeId:wf});assert.equal(r.workflow.workflowId,wf);assert.equal(r.workflow.verifiedCount,2)})
 await checkAsync('foreign workflow rejected',async()=>assert.rejects(rm.plan(q,{resumeId:'00000000-0000-0000-0000-000000000000'})))
 // Independent source association must never transfer a HOLD approval.
 const cleanInstall=P.join(tmp,'clean-install'),cleanSource=P.join(tmp,'clean-source'),holdRoot=P.join(tmp,'hold');[cleanInstall,cleanSource,holdRoot].forEach(d=>fs.mkdirSync(d))
 const cb=Buffer.from('export const synthetic = 1;\n'),entry={path:'clean.mjs',size_bytes:cb.length,sha256:sha(cb)}
 put(P.join(cleanInstall,entry.path),cb);put(P.join(cleanSource,entry.path),cb)
 const receiptFile='source-receipt.json',receiptBytes=Buffer.from(JSON.stringify({files:[entry]}));put(P.join(cleanInstall,receiptFile),receiptBytes)
 const cleanManifest={schema:'rip.authorized-source-snapshot/1',origin:{kind:'local-independent-source',scope:'source_only',legacy_hold_unchanged:true,label:'Synthetic independent source',receipt_file:receiptFile,receipt_sha256:sha(receiptBytes)},source_count:1,source_bytes:cb.length,sources:[entry],analysis_documents:[]}
 put(P.join(cleanSource,'MANIFEST-ORIGEM.json'),JSON.stringify(cleanManifest))
 const clean={id:'local-'+sha(Buffer.from(cleanInstall)),local:true,root:cleanInstall,objetivo:null,final:{existe:true,caminho:cleanInstall},pastas:[]},hold={id:'local-'+sha(Buffer.from(holdRoot)),local:true,root:holdRoot,objetivo:'fixture-hold',final:{existe:true,caminho:holdRoot},pastas:[]}
 const holdFile=P.join(holdRoot,'RIP-ESTUDO','01-FICHA-BIM.json');put(holdFile,JSON.stringify({entries:[{id:'fixture-hold',origem:'BIM',admitted_for_development:false,status:'review'}]}));const holdHash=sha(fs.readFileSync(holdFile))
 const ci=L.sourceInfo(cleanSource)
 check('HOLD identity cannot bind source for execution',()=>assert.throws(()=>L.bind(profile,hold,ci,[hold,clean],[])))
 check('clean-source bytes match own install receipt',()=>assert.equal(L.verifyLocalOrigin(clean,ci).legacyApproval,false))
 const lc=L.bind(profile,clean,ci,[hold,clean],[])
 check('association preview explicitly review-only',()=>{const r=L.associationPreview(profile,hold,clean,[hold,clean]);assert.equal(r.scope,'review_only');assert.equal(r.legacyApproval,false)})
 const assoc=L.associateReview(profile,hold,clean,[hold,clean])
 check('HOLD association idempotent, legacy remains blocked',()=>{assert.equal(L.associateReview(profile,hold,clean,[hold,clean]).receiptId,assoc.receiptId);const rows=L.apply(profile,[hold,clean],{execution:true});assert.equal(rows[0].id,hold.id);assert.equal(rows[0].root,null);assert.equal(rows[0].reviewOnly,true);assert.equal(rows[1].id,clean.id);assert.equal(rows[1].root,cleanSource);assert.equal(sha(fs.readFileSync(holdFile)),holdHash)})
 check('clean installation tampering rejected',()=>{put(P.join(cleanInstall,entry.path),'changed');assert.throws(()=>L.verifyLocalOrigin(clean,ci));put(P.join(cleanInstall,entry.path),cb)})
 check('hold state changes invalidate review grouping',()=>{put(holdFile,JSON.stringify({entries:[{id:'fixture-hold',origem:'BIM',admitted_for_development:false,status:'changed'}]}));const rows=L.apply(profile,[hold,clean]);assert.notEqual(rows[0].reviewOnly,true);})
 // Own synthetic RGBA image; no original/external icon or asset.
 const F=require(P.join(src,'rip-foton-frames.cjs'))
 const img=spawnSync(process.platform==='win32'?'python':'python3',['-c','import io,sys; from PIL import Image; x=Image.new("RGBA",(20,20),(255,128,0,255)); x.putpixel((0,0),(17,18,19,0)); x.putpixel((1,0),(0,0,255,255)); f=io.BytesIO(); x.save(f,"PNG"); sys.stdout.buffer.write(f.getvalue())'],{encoding:null,shell:false,timeout:10000})
 assert.equal(img.status,0)
 const b=img.stdout,bhash=sha(b),preview=F.preview(true,b,'#FF8000',0)
 check('actual FOTON preview multiframe receipt for synthetic PNG',()=>{assert.equal(preview.receipt.autoriza_aplicar,false);assert.equal(preview.receipt.alpha_preservado,true);assert.equal(preview.receipt.frames[0].pixels_alterados,398);assert.deepEqual(F.directory(preview.ico,{png:true}).map(x=>[x.w,x.h]),[[20,20]]);assert.equal(sha(b),bhash)})
 check('missing authorization cannot preview',()=>assert.throws(()=>F.preview(false,b,'#FF8000',0)))
 check('not selected color abstains',()=>assert.throws(()=>F.preview(true,b,'#001100',0)))
 check('malformed ICO refused',()=>assert.throws(()=>F.directory(Buffer.alloc(22))))
 console.log('TOTAL '+n)
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>fs.rmSync(tmp,{recursive:true,force:true}))

