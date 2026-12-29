const A=require('../src/mesas/arte.cjs')
const cp=require('child_process'),assert=require('assert'),p=require('path')
function bundle(palette,locks=Object.keys(palette).map(x=>'palette.'+x)){
 const profile={identity_id:'qa-demo',revision:1,source_sha256:'a'.repeat(64),palette,typography:{},geometry:{radius:8,stroke_width:1,motifs:[]},locked_tokens:locks}
 const script="import sys,json;sys.path.insert(0,sys.argv[1]);import identity;print(json.dumps(identity.executar({'dados':{'operation':'profile','profile':json.load(sys.stdin)}})))"
 const rr=cp.spawnSync('python',['-B','-c',script,p.resolve(__dirname,'../src/vendor/motriz-visual')],{input:JSON.stringify(profile),encoding:'utf8'})
 assert.equal(rr.status,0,rr.stderr);const r=JSON.parse(rr.stdout).resultado;return {profile:r.profile,profile_sha256:r.profile_sha256}
}
const css='body {background:#111827;color:#F8FAFC}.card{background:#1F2937;color:#FFFFFF}.btn {background:#3366AA;color:#FFFFFF}'
const project={arquivos:new Map([['a.css',css]])},baseline=A.paletas(project)
assert.equal(baseline.length,3)
for(let i=0;i<12;i++){
 const h=x=>x.toString(16).padStart(2,'0').toUpperCase()
 const colors={fundo:'#101827',painel:'#202938',borda:'#456178',texto:'#FFFFFF',fraco:'#E0E8EE',destaque:'#'+h(100+i)+'BBDD',sobre:'#101010'}
 const b=bundle(colors)
 const fixture={arquivos:new Map([['a.css',css],['rip-visual-identity.json',JSON.stringify(b)]])}
 const actual=A.paletas(fixture);assert(actual.length>0)
 for(const c of actual){for(const k of Object.keys(colors))assert.equal(c[k].toUpperCase(),colors[k]);assert(c.contraste>=4.5)}
 assert(baseline.some(c=>Object.keys(colors).some(k=>c[k].toUpperCase()!==colors[k])))
 assert.deepEqual(A.paletas(fixture),actual)
}
const bad=bundle({fundo:'#111111',painel:'#222222',texto:'#222222'})
assert.throws(()=>A.paletas({arquivos:new Map([['a.css',css],['rip-visual-identity.json',JSON.stringify(bad)]])}))
const forged=bundle({fundo:'#111111'});forged.profile_sha256='0'.repeat(64)
assert.throws(()=>A.paletas({arquivos:new Map([['a.css',css],['rip-visual-identity.json',JSON.stringify(forged)]])}))
assert.deepEqual(A.paletas(project),baseline)
console.log('12/12 scoped identity lock and contrast, deterministic; baseline violations, negative/tampered reject')

const fs=require('fs'),os=require('os'),M=require('../src/mesas/melhorar.cjs')
;(async()=>{
 const root=fs.mkdtempSync(p.join(os.tmpdir(),'rip-motriz-native-'))
 try{
  fs.writeFileSync(p.join(root,'a.html'),'<html><body style="background:#111827;color:#FFFFFF"><main>Example</main></body></html>')
  for(let i=0;i<405;i++)fs.writeFileSync(p.join(root,'fixture'+i+'.js'),'const fixture'+i+'=1;')
  const profile=bundle({fundo:'#111827',painel:'#202938',texto:'#FFFFFF',destaque:'#77BBDD',sobre:'#101010',fraco:'#E0E8EE',borda:'#456178'})
  const f=p.join(root,'rip-visual-identity.json');fs.writeFileSync(f,JSON.stringify(profile))
  const plan=await M.planejar({alvo:p.join(root,'a.html'),texto:'Adicione uma calculadora'},{memArq:p.join(root,'mem.json')})
  assert(plan.paletas.length&&plan.paletas.every(x=>x.id.startsWith('motriz-')))
  assert(plan.paletas.every(x=>x.fundo===profile.profile.palette.fundo))
  fs.writeFileSync(f,'x'.repeat(64001))
  await assert.rejects(M.planejar({alvo:p.join(root,'a.html'),texto:'Adicione uma calculadora'},{memArq:p.join(root,'mem.json')}))
  fs.unlinkSync(f)
  await assert.rejects(M.executar({alvo:p.join(root,'a.html'),texto:'Adicione uma calculadora',paleta:plan.paletas[0].id,rodar:false},{memArq:p.join(root,'mem.json')}),/Perfil visual mudou/)
  console.log('Native Mesa Melhorias: focused large project preserves explicit identity; oversized profile rejected; stale selection after removal rejected')
 }finally{const resolved=fs.realpathSync(root),parent=fs.realpathSync(os.tmpdir()),rel=p.relative(parent,resolved);if(!p.isAbsolute(rel)&&/^rip-motriz-native-[^/\\]+$/.test(rel))fs.rmSync(resolved,{recursive:true,force:true});else throw Error('Unexpected temporary fixture path')}
})().catch(e=>{console.error(e);process.exitCode=1})
