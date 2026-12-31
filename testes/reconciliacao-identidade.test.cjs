'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),p=require('node:path'),crypto=require('node:crypto'),L=require('../src/rip-project-links.cjs'),P=require('../src/progresso-rip.cjs');
const sha=(x,alg='sha256')=>crypto.createHash(alg).update(x).digest('hex');
let n=0;
function check(name,fn){fn();console.log('PASS '+(++n)+' '+name)}
const tmp=fs.mkdtempSync(p.join(require('node:os').tmpdir(),'rip-reconcile-identity-'));
try{
 const folder=(r)=>{const f=p.join(tmp,r);fs.mkdirSync(f,{recursive:true});return f};
 const install=folder('installed/FOO'),sameName=folder('other/FOO'),alias=folder('profile/FOO ficha'),other=folder('profile/FOO ficha 2'),st=folder('profile/FOO ficha/RIP-ESTUDO');
 fs.writeFileSync(p.join(install,'main.js'),'// fixture');
 const c=P.recent(install),c2=P.recent(sameName);
 const ficha={entries:[{id:'ficha-a',tipo:'melhoria_de_software',origem_codigo:install,objetivo:'Melhorar app A'}]};
 fs.writeFileSync(p.join(st,'01-FICHA-TAREFA.json'),JSON.stringify(ficha));const a=P.recent(alias);const b=P.recent(other);
 check('same-name different paths stay distinct',()=>assert.deepEqual(L.decorate([c,c2]).map(x=>x.canonicalProjectId),[c.id,c2.id]));
 check('explicit metadata groups alias without deleting IDs',()=>{const x=L.decorate([a,c,c2,b]);assert.equal(x.length,4);assert.equal(x[0].id,a.id);assert.equal(x[0].canonicalProjectId,c.id);assert.equal(x[2].canonicalProjectId,c2.id);assert.equal(x[3].canonicalProjectId,b.id)});
 check('ambiguity fails closed',()=>assert.equal(L.decorate([a,c,{...c,id:c2.id}])[0].canonicalProjectId,a.id));
 check('BIM hold cannot group',()=>{const f=p.join(st,'01-FICHA-BIM.json');fs.writeFileSync(f,'{}');assert.equal(L.decorate([a,c])[0].canonicalProjectId,a.id);fs.unlinkSync(f)});
 check('case normalization Windows',()=>assert(L.same(install,install.toUpperCase())));
 const root=folder('source/FOO'),r='main.js',data=Buffer.from('// own fixture\n');fs.writeFileSync(p.join(root,r),data);
 const m={schema:'foo-analysis-source-snapshot/1',repository:'example/foo',canonical_commit:'a'.repeat(40),source_count:1,source_bytes:data.length,sources:[{path:r,size_bytes:data.length,sha256:sha(data),git_blob_sha1:sha(Buffer.concat([Buffer.from('blob '+data.length+'\0'),data]),'sha1')}]};const mf=p.join(root,'MANIFEST-GIT-ORIGEM.json');fs.writeFileSync(mf,JSON.stringify(m));
 const info=L.sourceInfo(root);const profile=folder('profile-data');
 check('snapshot bytes and Git blob checked',()=>assert.equal(info.files,1));
 check('tamper rejects',()=>{fs.writeFileSync(p.join(root,r),'bad');assert.throws(()=>L.sourceInfo(root));fs.writeFileSync(p.join(root,r),data)});
 check('unlisted source rejects',()=>{const f=p.join(root,'unlisted.js');fs.writeFileSync(f,'// unknown');assert.throws(()=>L.sourceInfo(root));fs.unlinkSync(f)});
 check('source traversal rejects',()=>{fs.writeFileSync(mf,JSON.stringify({...m,sources:[{...m.sources[0],path:'../main.js'}]}));assert.throws(()=>L.sourceInfo(root));fs.writeFileSync(mf,JSON.stringify(m))});
 check('source already registered as project rejects',()=>assert.throws(()=>L.assertBinding(c,info,[c,P.recent(root)],[],{})));
 check('busy and uncertain phases reject',()=>{for(const phase of ['native_planning','native_executing','native_execution_uncertain','native_verifying','native_verification_uncertain'])assert.throws(()=>L.assertBinding(c,info,[c],[{objectives:[{phase}]}],{}))});
 check('open objective with other native root rejects, terminal retains historical root',()=>{assert.throws(()=>L.assertBinding(c,info,[c],[{objectives:[{phase:'native_planned',nativeRoot:install}]}],{}));assert.equal(L.assertBinding(c,info,[c],[{objectives:[{phase:'native_executed',nativeRoot:install}]}],{}),'new')});
 check('prepared objective with handoff ID and no nativeRoot allowed',()=>assert.equal(L.assertBinding(c,info,[c],[{objectives:[{phase:'prepared',handoffId:'old'}]}],{}),'new'));
 const receipt=L.bind(profile,c,info,[c],[]);const f=p.join(profile,'project-source-links-v1.json'),before=sha(fs.readFileSync(f));
 check('bind one ID and root separate; stable idempotent replay',()=>{assert.equal(L.bind(profile,c,info,[c],[]).receiptId,receipt.receiptId);assert.equal(sha(fs.readFileSync(f)),before);const row=L.apply(profile,[c])[0],exec=L.apply(profile,[c],{execution:true})[0];assert.equal(row.id,c.id);assert.equal(row.root,install);assert.equal(exec.id,c.id);assert.equal(exec.root,root);assert.equal(exec.final.caminho,install)});
 check('concurrent lock denies without dropping existing lock or changing ledger',()=>{const lock=f+'.lock';fs.writeFileSync(lock,'other');assert.throws(()=>L.bind(profile,c,info,[c],[]));assert.equal(fs.readFileSync(lock,'utf8'),'other');assert.equal(sha(fs.readFileSync(f)),before);fs.unlinkSync(lock)});
 check('reopened source is grouped but cannot independently execute',()=>{const reopened=P.recent(root),r=L.apply(profile,[c,reopened],{execution:true})[1];assert.equal(r.canonicalProjectId,c.id);assert.equal(r.id,reopened.id);assert.equal(r.root,null)});
 check('another ID cannot use same linked source',()=>assert.throws(()=>L.assertBinding(c2,info,[c,c2],[],L.load(profile))));
 check('modified manifest blocks execution',()=>{fs.writeFileSync(mf,JSON.stringify({...m,canonical_commit:'b'.repeat(40)}));assert.throws(()=>L.apply(profile,[c],{execution:true}));fs.writeFileSync(mf,JSON.stringify(m))});
 check('local prep never earns delivery 100; historical ledger preserved',()=>{const old=p.join(profile,'objetivos-rip-v1.json');const data=JSON.stringify({[c.id+':preparo']:{at:1,objetivo:'Preparação local'}});fs.writeFileSync(old,data);const rows=P.panel(profile,[],[{root:install}]);assert.equal(rows[0].pct,null);assert.equal(rows[0].marco,null);assert.equal(rows[0].preparationMilestone.at,1);assert.equal(fs.readFileSync(old,'utf8'),data)});
 check('confirmed historical nonlocal 100 preserved',()=>assert.equal(P.panel(profile,[{id:'x',local:false,completo:true,confirmado:true,feitos:1,passos:[{estado:'ok'}],destino:'histórico'}],[])[0].pct,100));
 console.log('TOTAL '+n);
}finally{fs.rmSync(tmp,{recursive:true,force:true})}

