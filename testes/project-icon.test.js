const fs=require('node:fs'),assert=require('node:assert/strict'),p=require('node:path')
const logo=require('../src/project-icon.cjs'),photo=require('../src/foto.cjs')
const root=fs.realpathSync(fs.mkdtempSync(p.join(require('os').tmpdir(),'rip-test-')))
try{
const ico=fs.readFileSync(p.resolve(__dirname,'../assets/rip.ico'))
const img=ico.subarray(ico.readUInt32LE(18+16*(ico.readUInt16LE(4)-1)))
const data='data:image/png;base64,'+img.toString('base64')
const old=logo.load(root)
assert(!old.name)
assert.throws(()=>logo.apply(root,'no',old.version))
const r=logo.apply(root,data,old.version)
assert.equal(logo.load(root).url,data)
assert.equal(fs.readFileSync(p.join(root,'icone.ico')).readUInt32LE(18),22)
assert.throws(()=>logo.apply(root,data,old.version))
const backup=logo.apply(root,data,r.version).backup
assert.deepEqual(fs.readFileSync(p.join(backup,'logo.png')),img)
fs.unlinkSync(p.join(root,'logo.png'));assert.equal(logo.load(root).url,data)
fs.mkdirSync(p.join(root,'assets'));fs.writeFileSync(p.join(root,'assets','logo.png'),img)
fs.unlinkSync(p.join(root,'icone.ico'));const previous=logo.load(root)
assert.equal(previous.name,'assets/logo.png')
assert(logo.apply(root,data,previous.version).files.includes('assets/logo.png'))
console.log('Projetos: 8 verificações de seleção, PNG, ICO, conflito e backup aprovadas')
}finally{fs.rmSync(root,{recursive:true,force:true})}

