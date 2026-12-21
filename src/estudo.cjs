'use strict'
const fs=require('fs'),p=require('path'),o=require('./oficina.cjs')
const code=/\.(rb|html?|[mc]?js|tsx?|jsx|css|cs|vb|py|java|go|rs|cpp|vue)$/i
function inspect(root){
 const files=[],todo=[''],types={},screens=[],symbols=[]
 let visited=0,skipped=0,budget=14e6
 while(todo.length&&visited<15000){
  const dir=todo.shift()
  let items
  try{items=fs.readdirSync(p.join(root,dir),{withFileTypes:true})}catch{skipped++;continue}
  for(const e of items){
   if(++visited>15000)break
   if(e.isSymbolicLink()||/^(?:\.|node_modules$|vendor$|dist$|bin$|obj$|build$|dependencies$|__pycache__|venv$|secrets?|credentials?)/i.test(e.name))continue
   const name=dir?dir+'/'+e.name:e.name
   if(e.isDirectory()){todo.push(name);continue}
   if(!e.isFile()||!code.test(name))continue
   try{
    const f=o.resolve(root,name),size=fs.statSync(f).size
    if(size>16e6){skipped++;continue}
    files.push(name)
    const ext=p.extname(name).slice(1).toLowerCase();types[ext]=(types[ext]||0)+1
    if(/^html?$/.test(ext))screens.push(name)
    if(size>budget||size>600000)continue
    budget-=size
    const s=fs.readFileSync(f,'utf8')
    for(const m of s.matchAll(/^\s*(?:export\s+)?(?:async\s+)?(?:class|function|def|fn|func|interface)\s+([\w$]+)/gm)){
     if(symbols.length>=1500)break
     symbols.push([name,m[1]])
    }
   }catch{skipped++}
  }
 }
 return {files,types,screens,symbols,skipped,limited:visited>=15000||budget<100000||symbols.length===1500}
}
function documentSet(root,map,name){
 if(!map.files.includes(name))throw Error('Selecione um fonte indexado')
 let left=24e6
 const docs={}
 function add(n){
  if(!map.files.includes(n)||Object.hasOwn(docs,n)||Object.keys(docs).length>=70)return
  const file=o.resolve(root,n),size=fs.statSync(file).size
  if(size>left)return
  docs[n]=fs.readFileSync(file,'utf8');left-=size
 }
 add(name)
 for(const m of docs[name].matchAll(/<(?:link|script)\b[^>]*?\b(?:href|src)=["']([^"'?#]+)/gi)){
  const ref=p.posix.join(p.posix.dirname(name),m[1])
  if(/\.(css|js|mjs)$/i.test(ref))add(ref)
 }
 return docs
}
module.exports={inspect,documentSet}
