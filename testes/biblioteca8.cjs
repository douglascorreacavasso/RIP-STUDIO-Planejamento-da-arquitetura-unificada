'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),p=require('node:path'),os=require('node:os')
const {catalog,generate}=require('../src/biblioteca.cjs'),o=require('../src/oficina.cjs')
const base=fs.mkdtempSync(p.join(os.tmpdir(),'rip8-'))
try{
 const root=p.join(base,'fonte'),dest=p.join(base,'saida')
 fs.mkdirSync(root)
 const items=[{text:'Salvar "x"',kind:'Button',action:'Salvo'}]
 for(const k of ['browser','mobile','vscode']){
  const files=generate(k,items)
  assert.equal(JSON.parse(files['projeto.rip.json']).controls[0].label,items[0].text)
  new Function(files['app.js']||files['extension.js'])
  if(k==='browser')assert.equal(JSON.parse(files['manifest.json']).manifest_version,3)
  if(k==='mobile')assert.equal(JSON.parse(files['app.webmanifest']).display,'standalone')
  if(k==='vscode')assert.equal(JSON.parse(files['package.json']).contributes.commands.length,1)
  for(const [n,data] of Object.entries(files))fs.writeFileSync(p.join(root,n),data)
 }
 assert.throws(()=>generate('misc',items))
 assert.throws(()=>generate('mobile',Array(501).fill({})))
 fs.writeFileSync(p.join(root,'test.js'),'\nfunction motorTeste(){}\nrequestAnimationFrame(test)')
 fs.writeFileSync(p.join(root,'.env'),'excluded')
 fs.writeFileSync(p.join(root,'logo.png'),Buffer.from([0,10,20]))
 const x=catalog(root,{files:['test.js']})
 assert.deepEqual(x.filter(i=>i.type==='Extensões'&&!i.name.startsWith('Comando')).map(i=>i.file).sort(),['manifest.json','package.json'])
 assert(x.some(i=>i.name==='Comando · '+items[0].text))
 assert.equal(x.find(i=>i.type==='Motores').line,2)
 assert.equal(x.find(i=>i.type==='Receitas').line,3)
 o.replicate(root,dest,true)
 assert(!fs.existsSync(p.join(dest,'.env')))
 assert.deepEqual(fs.readFileSync(p.join(dest,'logo.png')),Buffer.from([0,10,20]))
 assert.throws(()=>o.replicate(root,dest,true))
 console.log('OK Biblioteca, origens, 3 geradores, réplica com recursos e destino protegido')
}finally{fs.rmSync(base,{recursive:true,force:true})}
