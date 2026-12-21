'use strict'
const fs=require('fs'),p=require('path'),assert=require('assert/strict'),o=require('../src/oficina.cjs')
const root=fs.mkdtempSync(p.join(require('os').tmpdir(),'rip-tests-'))
try{
 const a=p.join(root,'a');fs.mkdirSync(a)
 for(let bad of ['../x','.env','./a','/a','C:\\file','a:ads','nul.txt'])assert.throws(()=>o.resolve(a,bad))
 let orig='const x = "ação";  \r\n'
 fs.writeFileSync(p.join(a,'a.js'),orig)
 fs.writeFileSync(p.join(a,'b.json'),'{"a":true} \n')
 fs.writeFileSync(p.join(a,'.env'),'private')
 assert.equal(o.list(a).length,2)
 assert.equal(o.analyze('a.js','let !')[0].line,1)
 const plan=o.plan(a);assert.equal(plan.files.length,2)
 let back=o.transaction(a,plan.files)
 assert.equal(o.read(a,'a.js'),'const x = "ação";\r\n')
 assert.throws(()=>o.transaction(a,plan.files))
 o.undo(a,back);assert.equal(o.read(a,'a.js'),orig)
 assert.throws(()=>o.replicate(a,p.join(a,'sub')))
 let b=p.join(root,'b');o.replicate(a,b)
 assert.equal(o.read(b,'a.js'),orig);assert(!fs.existsSync(p.join(b,'.env')))
 console.log('Oficina: edição, backup, reversão, réplica e conflitos aprovados')
}finally{fs.rmSync(root,{recursive:true,force:true})}
