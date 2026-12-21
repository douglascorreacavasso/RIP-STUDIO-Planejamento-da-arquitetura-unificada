'use strict'
const fs=require('node:fs'),p=require('node:path'),{performance}=require('node:perf_hooks')
const o=require('./oficina.cjs')
const modules={
 unique:{title:'Remover duplicatas',io:'Lista de textos → lista distinta',a:function unique(xs){return xs.filter((x,i)=>xs.indexOf(x)===i)},b:function unique(xs){return [...new Set(xs)]}},
 spaces:{title:'Normalizar espaços',io:'Texto → texto sem espaços repetidos',a:function spaces(x){return x.split(/\s+/).filter(Boolean).join(' ')},b:function spaces(x){return x.trim().replace(/\s+/g,' ')}},
 points:{title:'Contar caracteres Unicode',io:'Texto → número de pontos de código',a:function points(x){return Array.from(x).length},b:function points(x){let total=0;for(const c of x)total++;return total}}
}
function compare(key,count=500){
 if(!Object.hasOwn(modules,key)||![100,500,2000].includes(count))throw Error('Seleção inválida')
 const mod=modules[key]
 let seed=2129
 function rnd(){seed=(seed*16807)%2147483647;return seed}
 const pool=['','ação','🪶','\t  ','\n','ã',' ','0',' ','α','\0','é']
 const cases=Array.from({length:100},(_,i)=>{
  const xs=Array.from({length:i===0?0:i===1?1000:rnd()%140},()=>pool[rnd()%pool.length])
  return key==='unique'?xs:xs.join('')
 })
 const reference=cases.map(x=>JSON.stringify(mod.a(x)))
 const a=[],b=[]
 function run(f){
  let errors=0
  const mem=process.memoryUsage().heapUsed,cpu=process.cpuUsage(),t=performance.now()
  for(let i=0;i<count;i++)try{if(JSON.stringify(f(cases[i%100]))!==reference[i%100])errors++}catch{errors++}
  const ms=performance.now()-t,c=process.cpuUsage(cpu)
  return {ms,cpu:(c.user+c.system)/1000,heap:(process.memoryUsage().heapUsed-mem)/1024,errors}
 }
 for(let i=0;i<5;i++)for(const k of i%2?['b','a']:['a','b'])(k==='a'?a:b).push(run(mod[k]))
 function stats(rows){const row=rows.sort((x,y)=>x.ms-y.ms)[2];return {...row,errors:rows.reduce((s,v)=>s+v.errors,0)}}
 const before=stats(a),after=stats(b)
 return {key,count,before,after,canPromote:!after.errors&&!before.errors&&after.ms<before.ms}
}
function code(key,version){
 if(!Object.hasOwn(modules,key)||!['a','b'].includes(version))throw Error('Módulo inválido')
 const mod=modules[key]
 return '// RIP Studio • '+mod.title+' • '+mod.io+'\nexport '+mod[version].toString()+'\n'
}
function workflow(graph){
 const T=require('./core/tools.js')
 if(!graph.nodes.some(n=>n.kind==='output'))throw Error('Inclua pelo menos uma saída conectada no fluxo.')
 const jsCode=T.generate(graph).split('\nif(typeof module!==')[0].trimEnd()+'\nreturn outputs.map(({id,value}) => ({json:{id,value}}));'
 return {name:'Fluxo RIP',active:false,settings:{executionOrder:'v1'},nodes:[
 {id:'start',name:'Iniciar',type:'n8n-nodes-base.manualTrigger',typeVersion:1,position:[0,0],parameters:{}},
 {id:'calculate',name:'Calcular',type:'n8n-nodes-base.code',typeVersion:2,position:[240,0],parameters:{jsCode}}],connections:{Iniciar:{main:[[{node:'Calcular',type:'main',index:0}]]}}}
}
async function vsix(file,dest){
 const zip=require('yauzl')
 if(fs.existsSync(dest)||fs.statSync(file).size>100000000)throw Error('Use pasta nova e pacote de até 100 MB.')
 const tmp=fs.mkdtempSync(p.join(p.dirname(dest),'rip-vsix-'))
 try{
 await new Promise((ok,no)=>zip.open(file,{lazyEntries:true,strictFileNames:true},(e,z)=>{
  if(e)return no(e)
  let total=0,items=0,done=false
  const fail=e=>{if(!done){done=true;z.close();no(e)}}
  z.on('error',fail);z.on('end',()=>{if(!done)ok()})
  z.on('entry',entry=>{
   try{
    if(++items>10000)throw Error('Muitas entradas')
    const n=entry.fileName
    if(!n.startsWith('extension/')||n.endsWith('/'))return z.readEntry()
    const rel=n.slice(10)
    if(!o.source.test(rel)&&!/\.(png|ico|jpe?g|gif|webp|woff2?|ttf|code-snippets)$/i.test(rel)||entry.uncompressedSize>2000000)return z.readEntry()
    if((entry.externalFileAttributes>>>16&61440)===40960||entry.isEncrypted())throw Error('Link ou entrada cifrada')
    let path
    try{path=o.resolve(tmp,rel)}catch{return z.readEntry()}
    z.openReadStream(entry,(e,s)=>{
     if(e)return fail(e)
     const chunks=[]
     s.on('data',chunk=>{total+=chunk.length;if(total>64000000)return s.destroy(Error('Limite descompactado de 64 MB'));chunks.push(chunk)})
     s.on('error',fail);s.on('end',()=>{if(done)return
      try{const data=Buffer.concat(chunks)
       if(require('buffer-crc32').unsigned(data)!==entry.crc32)throw Error('Conteúdo VSIX inválido')
       fs.mkdirSync(p.dirname(path),{recursive:true});fs.writeFileSync(path,data,{flag:'wx'});z.readEntry()
      }catch(e){fail(e)}
     })
    })
   }catch(e){fail(e)}
  });z.readEntry()
 }))
 const manifest=JSON.parse(o.read(tmp,'package.json'))
 if(!manifest.engines?.vscode)throw Error('Manifesto do VS Code ausente')
 fs.renameSync(tmp,dest)
 }catch(e){fs.rmSync(tmp,{recursive:true,force:true});throw e}
}
module.exports={compare,code,modules,workflow,vsix}
