'use strict'
const fs=require('node:fs'),p=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto')
const path=p.resolve(process.argv[2]||'')
if(!p.isAbsolute(process.argv[2]||'')||p.basename(path)!=='RIP-DEMO-WORK-V1'||fs.existsSync(path))throw Error('Use pasta de teste nova RIP-DEMO-WORK-V1')
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')
const baselinePath=p.resolve(process.argv[3]||'')
if(!process.argv[3]||hash(baselinePath)!=='227e40735c8b3d6f70a36e9ad21b346fddc7f3cb8e2cfc43e94c51dabba0fae9')throw Error('Baseline RIP SHA incompatível')
const o=require('../src/oficina.cjs'),old=require(baselinePath),v=require('../src/oficina-verified.cjs')
const source=p.join(path,'ORIGEM-DEMO'),demo=p.join(source,'src','calc.cjs'),legacy=p.join(path,'REPLICA-LEGACY'),clone=p.join(path,'REPLICA-VERIFICADA'),failed=p.join(path,'FALHA-INJETADA')
const contents={
 'src/calc.cjs':"'use strict'  \nmodule.exports.total = xs => {  \n if (!Array.isArray(xs) || xs.some(x=>typeof x!=='number'||!Number.isFinite(x))) throw new TypeError('numeros');  \n return xs.reduce((a,b)=>a+b,0);  \n};  \n",
 'package.json':'{"name":"rip-demo-authorial","version":"1.0.0","main":"src/calc.cjs"}\n',
 'README.md':'DEMO autoral: soma de números finitos.\n',
 'data/examples.json':'{"values":[2,4,8],"expected":14}\n',
 'node_modules/ignored.txt':'fixture dependency excluded\n',
 '.ignored':'fixture hidden excluded\n'
}
function allFiles(root){const r=[];for(const e of fs.readdirSync(root,{withFileTypes:true})){const f=p.join(root,e.name);if(e.isSymbolicLink())throw Error('unexpected link');if(e.isDirectory())r.push(...allFiles(f));else r.push(f)}return r}
function relativeHashes(root){return Object.fromEntries(allFiles(root).map(f=>[p.relative(root,f).split(p.sep).join('/'),hash(f)]).sort(([a],[b])=>a.localeCompare(b)))}
function expectReject(fn){try{fn();return false}catch{return true}}
function pure(file,expectedHash){assert.equal(hash(file),expectedHash);delete require.cache[require.resolve(file)];const {total}=require(file);return [total([2,4,8]),total([]),total([-3,1.5]),expectReject(()=>total([Infinity])),expectReject(()=>total(['2']))]}
function removeOwned(root){if(p.basename(path)!=='RIP-DEMO-WORK-V1'||p.relative(path,root).startsWith('..')||p.isAbsolute(p.relative(path,root)))throw Error('cleanup outside explicit staging')
 const s=fs.lstatSync(root,{throwIfNoEntry:false});if(!s)return;if(s.isSymbolicLink()||p.resolve(fs.realpathSync(root)).toLowerCase()!==p.resolve(root).toLowerCase())throw Error('cleanup refused link/alias')
 if(s.isDirectory()){for(const n of fs.readdirSync(root))removeOwned(p.join(root,n));fs.rmdirSync(root)}else fs.unlinkSync(root)}
fs.mkdirSync(path);let rec
try{
 fs.mkdirSync(source)
 for(const [n,s] of Object.entries(contents)){const f=p.join(source,n);fs.mkdirSync(p.dirname(f),{recursive:true});fs.writeFileSync(f,s,{flag:'wx'})}
 const before=relativeHashes(source),baseline=old.replicate(source,legacy,false),legacyReport=allFiles(legacy).find(f=>p.basename(f).startsWith('RIP-')&&f.endsWith('.md'))
 const m=o.replicate(source,clone,false,{verified:true})
 const expected=['README.md','data/examples.json','package.json','src/calc.cjs'].sort(),actual=m.files.map(q=>q.name).sort()
 const same=m.files.every(q=>hash(p.join(source,q.name))===q.sha256&&hash(p.join(clone,q.name))===q.sha256)
 const legacyShape=Array.isArray(baseline)&&baseline.length===4&&!!legacyReport&&!/[a-f0-9]{64}/.test(fs.readFileSync(legacyReport,'utf8'))
 const calcBefore=pure(p.join(clone,'src','calc.cjs'),before['src/calc.cjs'])
 const ch=v.applyVerifiedWhitespace(source,clone,'src/calc.cjs',before['src/calc.cjs'])
 const calcAfter=pure(p.join(clone,'src','calc.cjs'),ch.after)
 const noHidden=allFiles(clone).every(f=>!p.relative(clone,f).split(p.sep).some(q=>q.startsWith('.rip-')||q.startsWith('RIP-visible-edit-')))
 const stale=expectReject(()=>v.applyVerifiedWhitespace(source,clone,'src/calc.cjs',before['src/calc.cjs']))
 const roll=v.rollbackVerifiedWhitespace(source,clone,ch),calcRollback=pure(p.join(clone,'src','calc.cjs'),before['src/calc.cjs'])
 // Inject a failure only at the explicitly named own destination file, never in the origin.
 const oldOpen=fs.openSync,failAt=p.join(failed,'src','calc.cjs')
 let failedRejected=false
 try{fs.openSync=function(file,...args){if(typeof file==='string'&&p.resolve(file)===p.resolve(failAt)&&args[0]==='wx')throw Error('injected known fixture failure');return oldOpen.call(fs,file,...args)};failedRejected=expectReject(()=>o.replicate(source,failed,false,{verified:true}))}finally{fs.openSync=oldOpen}
 const checks={legacy_real_replica:legacyShape,exact_inventory:JSON.stringify(actual)===JSON.stringify(expected),sha_all_exact:same,protected_excluded:!fs.existsSync(p.join(clone,'node_modules'))&&!fs.existsSync(p.join(clone,'.ignored')),manifest_present:fs.existsSync(p.join(clone,'RIP-verified-manifest.json')),pure_contract_before_after_rollback:JSON.stringify(calcBefore)===JSON.stringify([14,0,-1.5,true,true])&&JSON.stringify(calcBefore)===JSON.stringify(calcAfter)&&JSON.stringify(calcBefore)===JSON.stringify(calcRollback),controlled_change:ch.before!==ch.after&&ch.originalUnchanged,stale_rejected:stale,rollback_exact:roll.restored&&roll.originalUnchanged&&hash(p.join(clone,'src','calc.cjs'))===before['src/calc.cjs'],no_hidden_backup:noHidden&&!ch.hiddenBackup&&!roll.hiddenBackup,existing_dest_rejected:expectReject(()=>o.replicate(source,clone,false,{verified:true})),nested_dest_rejected:expectReject(()=>o.replicate(source,p.join(source,'nested'),false,{verified:true})),copy_failure_cleanup:failedRejected&&!fs.existsSync(failed),original_unchanged:JSON.stringify(before)===JSON.stringify(relativeHashes(source))}
 rec={checks,gate:Object.values(checks).every(Boolean),manifest:{schema:m.schema,files:m.files,bytes:m.bytes,scope:m.scope},controlled_change:ch,rollback:roll,legacy_count:baseline.length,contract:calcBefore,scope:'actual RIP Oficina replicate baseline and opt-in verified API, autoral tiny Node source demo only; no dependencies copied, install, arbitrary generated code, third-party software or gameplay'}
}finally{
 removeOwned(path)
 if(rec){rec.temporaries_removed=!fs.existsSync(path);rec.gate=rec.gate&&rec.temporaries_removed;console.log(JSON.stringify(rec))}
}
if(!rec?.gate)process.exitCode=1
