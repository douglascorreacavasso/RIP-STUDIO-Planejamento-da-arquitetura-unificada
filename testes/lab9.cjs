const assert=require('node:assert/strict'),p=require('node:path'),fs=require('node:fs'),os=require('node:os')
const lab=require('../src/lab9.cjs'),catalog=require('../src/biblioteca.cjs').catalog
async function test(){
 for(const k of Object.keys(lab.modules)){
  const r=lab.compare(k,2000)
  assert.equal(r.after.errors,0)
  assert.equal(r.before.errors,0)
  assert(lab.code(k,'b').startsWith('// RIP'))
  console.log(r)
 }
 assert.throws(()=>lab.compare('constructor',100))
 assert.throws(()=>lab.compare('unique',999999))
 const x={nodes:[{id:'a',kind:'constant',value:42},{id:'b',kind:'output'}],edges:[{from:'a',to:'b',port:'a'}]}
 const w=lab.workflow(x)
 assert.equal(w.active,false)
 assert.deepEqual(new Function(w.nodes[1].parameters.jsCode)(),[{json:{id:'b',value:42}}])
 assert.throws(()=>lab.workflow({nodes:[],edges:[]}))
 const tmp=fs.mkdtempSync(p.join(os.tmpdir(),'rip9-'))
 try{
  const dest=p.join(tmp,'clone'),file=p.join(tmp,'teste.vsix')
  fs.writeFileSync(file,Buffer.from('UEsDBBQAAAAIAC+UlV1ipTxyYQAAAHgAAAAWAAAAZXh0ZW5zaW9uL3BhY2thZ2UuanNvbqtWSs1Lz8xLLVayUqhWKitOzk9JVbJSUIoz1LMw1TNQqtVRUMpLzAWLhaQWl6Qq6SgoJefnlRRlJpWWQLUl5+fmJualgDjRcB5IR2JSMkh9SWZJDtgEx6SizCKl2tjaWgBQSwMEFAAAAAgAL5SVXXWrrq4aAAAAGgAAABYAAABleHRlbnNpb24vc3JjL2luZGV4LmpzK0jMS83RSy5KTSxJDU9NKstMLQ8ACWloAgBQSwMEFAAAAAgAL5SVXfEFWeEGAAAABAAAAA4AAABleHRlbnNpb24vLmVudsvPzSwBAFBLAQIUABQAAAAIAC+UlV1ipTxyYQAAAHgAAAAWAAAAAAAAAAAAAACAAQAAAABleHRlbnNpb24vcGFja2FnZS5qc29uUEsBAhQAFAAAAAgAL5SVXXWrrq4aAAAAGgAAABYAAAAAAAAAAAAAAIABlQAAAGV4dGVuc2lvbi9zcmMvaW5kZXguanNQSwECFAAUAAAACAAvlJVd8QVZ4QYAAAAEAAAADgAAAAAAAAAAAAAAgAHjAAAAZXh0ZW5zaW9uLy5lbnZQSwUGAAAAAAMAAwDEAAAAFQEAAAAA','base64'))
  await lab.vsix(file,dest)
  assert(!fs.existsSync(p.join(dest,'.env')))
  const records=catalog(dest,{files:['src/index.js']})
  assert(records.find(r=>r.name==='Comando · Abrir'))
  assert(records.find(r=>r.name==='Webview VS Code'))
  await assert.rejects(()=>lab.vsix(file,dest))
  console.log('VSIX + referências OK')
 }finally{fs.rmSync(tmp,{force:true,recursive:true})}
}
test().catch(e=>{console.error(e);process.exitCode=1})