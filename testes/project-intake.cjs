const assert=require('node:assert/strict'),fs=require('fs'),p=require('path'),r=require('../src/project-intake.cjs')
const root=process.argv[2],app={getPath:()=>root}
let x={schema:r.VERSION,id:'cis-library-20261223',objective:'Original CSS concepts',status:'external-verified',provenance:'External candidate',evidence:'26/26 browser tests'}
assert.equal(r.append(app,x,root).added,true); assert.equal(r.append(app,x,root).added,false);assert.equal(r.read(app).length,1)
assert.throws(()=>r.append(app,{...x,objective:'Different'},root))
assert.throws(()=>r.append(app,{...x,id:'dungeon'},root))
assert.throws(()=>r.append(app,{...x,id:'new-task',status:'rip-executed'},root))
let c=r.cards(app,(key,rotulo,caminho)=>({key,rotulo,caminho}))[0];assert.equal(c.registrado,true);assert.equal(c.completo,false);assert.equal(c.passos[1].estado,'pendente');console.log('8 verificações OK; registro persistente e sem autoexecução')
