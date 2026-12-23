'use strict'
/* Optional verified source-only RIP clone. No installers, binaries, hidden backup or generated code execution.
   Uses the existing Oficina list/resolve/hash/analyze/plan contracts. */
const fs=require('node:fs'),p=require('node:path'),crypto=require('node:crypto')
const o=require('./oficina.cjs')
const MANIFEST='RIP-verified-manifest.json'
const norm=x=>process.platform==='win32'?p.resolve(x).toLowerCase():p.resolve(x)
const inside=(root,file)=>{const r=p.relative(norm(root),norm(file));return r!==''&&!p.isAbsolute(r)&&r!=='..'&&!r.startsWith('..'+p.sep)}
function realDirectory(x){
 if(typeof x!=='string'||!p.isAbsolute(x))throw Error('Diretório absoluto explícito')
 const s=fs.lstatSync(x);if(!s.isDirectory()||s.isSymbolicLink())throw Error('Diretório real exigido')
 const r=fs.realpathSync(x);if(norm(r)!==norm(x))throw Error('Link/alias de diretório bloqueado')
 return r
}
function info(file){
 const s=fs.lstatSync(file);if(!s.isFile()||s.isSymbolicLink()||s.nlink!==1)throw Error('Arquivo/link incompatível')
 return {size:s.size,sha256:o.hash(fs.readFileSync(file))}
}
function sameInfo(a,b){return a.size===b.size&&a.sha256===b.sha256}
function identity(s){return [s.dev,s.ino]}
function ownSame(file,id){const s=fs.lstatSync(file,{throwIfNoEntry:false});return !!s&&!s.isSymbolicLink()&&s.dev===id[0]&&s.ino===id[1]}
function cleanup(owned){
 // Delete ONLY objects created by this attempt, matching identity, no recursive deletion.
 const left=[]
 for(const q of [...owned].reverse()){
  try{if(!ownSame(q.file,q.id)){left.push(q.file);continue}if(q.dir)fs.rmdirSync(q.file);else fs.unlinkSync(q.file)}catch(e){if(e.code!=='ENOENT')left.push(q.file)}
 }
 return left
}
function mkdirOwned(file,owned){fs.mkdirSync(file);owned.push({file,dir:true,id:identity(fs.lstatSync(file))})}
function writeOwned(file,data,owned){
 const fd=fs.openSync(file,'wx');const row={file,dir:false,id:identity(fs.fstatSync(fd))};owned.push(row)
 try{fs.writeFileSync(fd,data);fs.fsyncSync(fd)}finally{fs.closeSync(fd)}
 return row
}
function ensureDirs(root,rel,owned){
 let dir=root
 for(const name of rel.split('/').slice(0,-1)){dir=p.join(dir,name);if(!inside(root,dir))throw Error('Caminho inesperado')
  const s=fs.lstatSync(dir,{throwIfNoEntry:false});if(!s)mkdirOwned(dir,owned);else if(!s.isDirectory()||s.isSymbolicLink())throw Error('Diretório incompatível')}
}
function replicateVerified(input,dest,extension=false){
 const origin=realDirectory(input)
 if(typeof dest!=='string'||!p.isAbsolute(dest)||!p.basename(dest))throw Error('Destino explícito absoluto')
 const parent=realDirectory(p.dirname(dest)),target=p.join(parent,p.basename(dest))
 if(norm(target)===norm(origin)||inside(origin,target)||fs.lstatSync(target,{throwIfNoEntry:false}))throw Error('Destino novo fora da origem')
 const names=o.list(origin,extension)
 if(!names.length||names.some(n=>n.toLowerCase()===MANIFEST.toLowerCase())||new Set(names.map(n=>n.toLowerCase())).size!==names.length)throw Error('Fontes incompatíveis ou conflito de manifesto')
 const rows=[];let bytes=0
 for(const n of names){const a=o.resolve(origin,n),stat=info(a);if((bytes+=stat.size)>15000000)throw Error('Limite 15 MB para fontes da réplica verificada');rows.push({name:n,...stat})}
 const owned=[]
 try{
  mkdirOwned(target,owned)
  for(const row of rows){
   const a=o.resolve(origin,row.name),b=o.resolve(target,row.name),data=fs.readFileSync(a)
   if(!sameInfo(row,{size:data.length,sha256:o.hash(data)}))throw Error('Origem mudou antes da cópia')
   ensureDirs(target,row.name,owned);writeOwned(b,data,owned)
   if(!sameInfo(row,info(b))||!sameInfo(row,info(a)))throw Error('SHA divergente')
  }
  if(JSON.stringify(o.list(origin,extension))!==JSON.stringify(names)||rows.some(r=>!sameInfo(r,info(o.resolve(origin,r.name)))))throw Error('Inventário de origem mudou')
  const manifest={schema:'rip-verified-source-clone/1',origin,target,scope:'selected_sources_no_dependencies_or_binaries',extension:!!extension,files:rows,bytes,verified:true,originalUnchanged:true,installed:false,executed:false}
  writeOwned(p.join(target,MANIFEST),Buffer.from(JSON.stringify(manifest,null,2),'utf8'),owned)
  return manifest
 }catch(e){const left=cleanup(owned);if(left.length)throw Error('Cópia incompleta; itens não removidos por segurança: '+left.length);throw e}
}
function loadManifest(origin,target){
 origin=realDirectory(origin);target=realDirectory(target)
 if(origin===target||inside(origin,target)||inside(target,origin))throw Error('Origem/destino inválidos')
 const f=p.join(target,MANIFEST);info(f);const m=JSON.parse(fs.readFileSync(f,'utf8'))
 if(m.schema!=='rip-verified-source-clone/1'||m.verified!==true||norm(m.origin)!==norm(origin)||norm(m.target)!==norm(target)||!Array.isArray(m.files))throw Error('Manifesto incompatível')
 return {origin,target,m}
}
function atomicReplace(file,expected,data){
 if(info(file).sha256!==expected)throw Error('Conflito de SHA')
 const t=p.join(p.dirname(file),'RIP-visible-edit-'+crypto.randomBytes(8).toString('hex')+'.tmp'),owned=[]
 try{
  const row=writeOwned(t,data,owned)
  if(!ownSame(t,row.id)||info(file).sha256!==expected)throw Error('Arquivo alterado externamente')
  fs.renameSync(t,file);owned.pop()
  if(info(file).sha256!==o.hash(data))throw Error('Verificação pós-edicao falhou')
 }finally{cleanup(owned)}
}
function applyVerifiedWhitespace(origin,target,name,before){
 const x=loadManifest(origin,target),r=x.m.files.find(q=>q.name===name);if(!r||r.sha256!==before)throw Error('Arquivo fora do manifesto')
 const a=o.resolve(x.origin,name),b=o.resolve(x.target,name)
 if(!sameInfo(r,info(a))||!sameInfo(r,info(b)))throw Error('Conflito com manifesto')
 const entries=o.plan(x.target).files.filter(q=>q.name===name&&q.before===before)
 if(entries.length!==1)throw Error('Sem mudança segura no plano Oficina')
 const text=entries[0].text,original=o.read(x.target,name)
 if(text!==original.replace(/[ \t]+(?=\r?$)/gm,'')||!o.analyze(name,original).some(q=>q.after!=null)||text===original)throw Error('Mudança fora de whitespace aprovado')
 const data=Buffer.from(text,'utf8');atomicReplace(b,before,data)
 return {schema:'rip-verified-whitespace/1',name,before,after:o.hash(data),semanticPlan:'oficina/analyze-and-plan',originalUnchanged:sameInfo(r,info(a)),hiddenBackup:false}
}
function rollbackVerifiedWhitespace(origin,target,change){
 const x=loadManifest(origin,target);if(change?.schema!=='rip-verified-whitespace/1')throw Error('Mudança desconhecida')
 const r=x.m.files.find(q=>q.name===change.name);if(!r||r.sha256!==change.before)throw Error('Mudança fora do manifesto')
 const a=o.resolve(x.origin,change.name),b=o.resolve(x.target,change.name)
 if(!sameInfo(r,info(a))||info(b).sha256!==change.after)throw Error('Conflito: não restaurar conteúdo alheio')
 const data=fs.readFileSync(a);atomicReplace(b,change.after,data)
 return {restored:sameInfo(r,info(b)),originalUnchanged:sameInfo(r,info(a)),hiddenBackup:false}
}
module.exports={replicateVerified,applyVerifiedWhitespace,rollbackVerifiedWhitespace}
