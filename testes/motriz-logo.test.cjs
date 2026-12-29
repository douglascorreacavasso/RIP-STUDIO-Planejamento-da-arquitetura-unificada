const fs=require('fs'),p=require('path'),os=require('os'),assert=require('assert'),cp=require('child_process')
const L=require(process.env.RIP_LOGO_MODULE||'../src/project-icon.cjs'),A=require('../src/mesas/arte.cjs')
const profile={identity_id:'demo-logo',revision:1,source_sha256:'a'.repeat(64),palette:{primary:'#AA22CC',accent:'#20CC88'},typography:{},geometry:{radius:0,stroke_width:0,motifs:[]},locked_tokens:['palette.primary','palette.accent']}
const py="import sys,json;sys.path.insert(0,sys.argv[1]);import identity;print(json.dumps(identity.executar({'dados':{'operation':'profile','profile':json.load(sys.stdin)}})))"
const out=cp.spawnSync('python',['-B','-c',py,p.resolve(__dirname,'../src/vendor/motriz-visual')],{input:JSON.stringify(profile),encoding:'utf8'})
assert.equal(out.status,0,out.stderr);const r=JSON.parse(out.stdout).resultado,bundle={scope:'icon-exact-palette',profile:r.profile,profile_sha256:r.profile_sha256,min_locked_pixels:16}
function image(i,mode){
 const px=new Uint8Array(256*256*4);for(let y=0;y<256;y++)for(let x=0;x<256;x++){
  const j=(y*256+x)*4,ca=(x%32<16)?[170,34,204,255]:[32,204,136,255];if(mode==='missing'&&x%32>=16)ca[1]=44;if(mode==='transparent'&&x%32>=16)ca[3]=0;px.set(ca,j)
  if(y===i)px[j+3]=128
 }
 return A.png(256,256,px)
}
// Independent encoder for all PNG row filters; uses the raw fixture, not the motor decoder.
const zlib=require('zlib')
function filteredPNG(i){
 const rows=[],channels=4,stride=256*channels;let prev=Buffer.alloc(stride)
 for(let y=0;y<256;y++){
  const row=Buffer.alloc(stride),mode=(y+i)%5
  for(let x=0;x<256;x++){const rgba=x%32<16?[170,34,204,255]:[32,204,136,255];row.set(rgba,x*4)}
  const encoded=Buffer.alloc(stride+1);encoded[0]=mode
  for(let x=0;x<stride;x++){const a=x>=4?row[x-4]:0,b=prev[x],c=x>=4?prev[x-4]:0,k=a+b-c,ds=[Math.abs(k-a),Math.abs(k-b),Math.abs(k-c)];const pr=[a,b,c][ds.indexOf(Math.min(...ds))];encoded[x+1]=(row[x]-[0,a,b,Math.floor((a+b)/2),pr][mode]+256)&255}
  rows.push(encoded);prev=row
 }
 function chunk(tag,data){const out=Buffer.alloc(12+data.length);out.writeUInt32BE(data.length);out.write(tag,4);data.copy(out,8);let crc=0xffffffff;for(const v of out.subarray(4,8+data.length)){crc^=v;for(let k=0;k<8;k++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}out.writeUInt32BE((crc^0xffffffff)>>>0,8+data.length);return out}
 const header=Buffer.alloc(13);header.writeUInt32BE(256);header.writeUInt32BE(256,4);header[8]=8;header[9]=6
 return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),chunk('IDAT',zlib.deflateSync(Buffer.concat(rows))),chunk('IEND',Buffer.alloc(0))])
}
const root=fs.realpathSync(fs.mkdtempSync(p.join(os.tmpdir(),'rip-logo-motriz-')))
const f=p.join(root,'rip-logo-identity.json'),url=b=>'data:image/png;base64,'+b.toString('base64')
const before=()=>JSON.stringify(fs.readdirSync(root).sort())
try{
 const missing=image(0,'missing'),old=L.load(root),baseline=L.apply(root,url(missing),old.version)
 assert(!baseline.visual);assert.deepEqual(fs.readFileSync(p.join(root,'logo.png')),missing)
 fs.writeFileSync(f,JSON.stringify(bundle))
 for(let i=0;i<12;i++){
  const good=image(i,'good'),current=L.load(root),got=L.apply(root,url(good),current.version)
  assert(got.visual.accepted&&got.visual.counts['palette.primary']>=16&&got.visual.counts['palette.accent']>=16)
  assert.deepEqual(fs.readFileSync(p.join(root,'logo.png')),good)
  assert.deepEqual(fs.readFileSync(p.join(root,'icone.ico')).subarray(22),good)
  const listing=before(),prev=L.load(root)
  for(const m of ['missing','transparent']){
    assert.throws(()=>L.apply(root,url(image(i,m)),prev.version),/MOTRIZ logo recusado/)
    assert.equal(before(),listing);assert.equal(L.load(root).version,prev.version)
  }
 }
 for(let i=0;i<5;i++){
  const result=L.apply(root,url(filteredPNG(i)),L.load(root).version)
  assert.equal(result.visual.counts['palette.primary'],32768)
  assert.equal(result.visual.counts['palette.accent'],32768)
 }
 const prev=L.load(root),listing=before(),bad={...bundle,profile_sha256:'0'.repeat(64)};fs.writeFileSync(f,JSON.stringify(bad))
 assert.throws(()=>L.apply(root,url(image(1,'good')),prev.version));assert.equal(before(),listing);assert.equal(L.load(root).version,prev.version)
 fs.writeFileSync(f,JSON.stringify(bundle));const broken=image(1,'good');broken[broken.length-1]^=1
 assert.throws(()=>L.apply(root,url(broken),prev.version));assert.equal(before(),listing)
 console.log('Native logo.apply: default unchanged; 12/12 positive; 24/24 missing/transparent rejected before writes; five mixed-filter PNG exact count proofs; forged hash, bad PNG rejected')
}finally{const rel=p.relative(fs.realpathSync(os.tmpdir()),fs.realpathSync(root));if(!p.isAbsolute(rel)&&/^rip-logo-motriz-[^/\\]+$/.test(rel))fs.rmSync(root,{recursive:true,force:true});else throw Error('Unexpected fixture path')}
