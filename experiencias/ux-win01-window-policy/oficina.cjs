'use strict'
const fs=require('node:fs'), p=require('node:path'), crypto=require('node:crypto'), acorn=require('acorn')
const hash=s=>crypto.createHash('sha256').update(s).digest('hex')
const skip=/^(?:\.|node_modules$|dist$|build$|__pycache__$|vendor$|credentials|secrets?|id_rsa|desktop.ini$)|\.(key|pem|pfx|p12|kdbx)$/i
const source=/\.(?:js|cjs|mjs|ts|tsx|jsx|json|css|html|md|txt|py|cs|vb|xml|svg|java|cpp|c|h|rs|go|sql)$/i
function resolve(root,name){
 if(typeof name!=='string'||!name||name.length>220)throw Error('Nome inválido')
 let file=root
 for(const part of name.split(/[\\/]/)){
  if(!part||skip.test(part)||/[. ]$|[<>:"|?*\x00-\x1f]|^(con|nul|prn|aux|com\d|lpt\d)(\.|$)/i.test(part))throw Error('Caminho protegido')
  file=p.join(file,part)
  let st=fs.lstatSync(file,{throwIfNoEntry:false})
  if(st&&(st.isSymbolicLink()||(!st.isDirectory()&&st.nlink>1)))throw Error('Link bloqueado')
 }
 return file
}
function list(root,assets=false){
 let out=[],count=0
 function walk(dir){
  for(const e of fs.readdirSync(dir,{withFileTypes:true})){
   if(skip.test(e.name)||e.isSymbolicLink())continue
   if(++count>10000)throw Error('Mais de 10 mil itens. Selecione uma subpasta.')
   const name=dir===root?e.name:p.relative(root,p.join(dir,e.name)).split(p.sep).join('/')
   let path
   try{path=resolve(root,name)}catch{continue}
   if(e.isDirectory())walk(path)
   else if(e.isFile()&&(source.test(name)||assets&&/\.(png|ico|jpe?g|gif|webp|woff2?|ttf|code-snippets|webmanifest)$/i.test(name))&&fs.statSync(path).size<=2000000)out.push(name)
  }
 }
 walk(root);return out.sort()
}
function read(root,name){
 const file=resolve(root,name)
 if(!source.test(name)||fs.statSync(file).size>2000000)throw Error('Tipo ou tamanho incompatível')
 const data=fs.readFileSync(file),s=data.toString('utf8')
 if(s.includes('\0')||!data.equals(Buffer.from(s)))throw Error('Use UTF-8')
 return s
}
function analyze(name,s){
 let issues=[],js=/\.(?:c|m)?js$/i.test(name),tree
 const parse=t=>{for(let sourceType of ['module','script'])try{return acorn.parse(t,{ecmaVersion:'latest',sourceType,allowHashBang:true})}catch(e){if(sourceType==='script')throw e}}
 try{if(js)tree=parse(s);else if(/\.json$/i.test(name))JSON.parse(s.replace(/^\uFEFF/,''))}
 catch(e){return [{line:e.loc?.line||Number(e.message.match(/line (\d+)/)?.[1])||1,why:e.message}]}
 const lines=s.split(/\r?\n/),clean=s.replace(/[ \t]+(?=\r?$)/gm,'')
 if(!js&&!/\.json$/i.test(name))return lines.flatMap((l,i)=>/[ \t]+$/.test(l)?[{line:i+1,why:'Espaços finais. Revise o significado neste formato.'}]:[])
 const ast=t=>JSON.stringify(t,(k,v)=>['start','end'].includes(k)?undefined:typeof v==='bigint'?String(v):v)
 if(js&&ast(tree)!==ast(parse(clean)))return []
 lines.forEach((l,i)=>{if(l.trimEnd()!==l&&/[ \t]$/.test(l))issues.push({line:i+1,why:'Retirar espaços finais sem mudar a estrutura analisada.',after:l.replace(/[ \t]+$/,'')})
 if(js&&/\b(debugger|console\.log)\b/.test(l))issues.push({line:i+1,why:'Revise este possível diagnóstico antes de distribuir.'})})
 return issues
}
function plan(root){
 let files=[],findings=[],total=0
 for(let name of list(root)){
  let s;try{s=read(root,name)}catch(e){findings.push({name,why:e.message});continue}
  if((total+=s.length)>15000000)throw Error('Selecione um módulo menor que 15 MB')
  let issues=analyze(name,s)
  for(const i of issues)findings.push({name,...i})
  if(issues.some(i=>i.after!=null))files.push({name,before:hash(s),text:s.replace(/[ \t]+(?=\r?$)/gm,'')})
 }
 return {files,findings}
}
function transaction(root,files){
 if(!files.length)throw Error('Nenhuma alteração aplicável')
 const dir=fs.mkdtempSync(p.join(root,'.rip-')),log=[]
 for(const [i,f] of files.entries()){
  let old=read(root,f.name)
  if(hash(old)!==f.before||typeof f.text!=='string'||Buffer.byteLength(f.text)>2000000)throw Error('Conflito ou tamanho inválido em '+f.name)
  fs.writeFileSync(p.join(dir,String(i)),old,{flag:'wx'})
  log.push({name:f.name,before:f.before,after:hash(f.text)})
 }
 fs.writeFileSync(p.join(dir,'relatorio.json'),JSON.stringify(log,null,2))
 let done=0
 try{for(let f of files){
  if(hash(read(root,f.name))!==f.before)throw Error('Arquivo alterado externamente')
  done++;fs.writeFileSync(resolve(root,f.name),f.text)
 }}catch(e){for(let i=0;i<done;i++)fs.copyFileSync(p.join(dir,String(i)),resolve(root,files[i].name));throw e}
 return {dir,log}
}
function undo(root,{dir,log}){
 return transaction(root,log.map(({name,before,after},i)=>{
  let text=fs.readFileSync(p.join(dir,String(i)),'utf8')
  if(hash(text)!==before)throw Error('Cópia corrompida')
  return {name,before:after,text}
 }))
}
function replicate(input,dest,extension=false){
 const dir=fs.statSync(input).isDirectory(),base=dir?input:p.dirname(input)
 if(fs.lstatSync(input).isSymbolicLink()||fs.existsSync(dest)||dir&&!p.relative(input,dest).startsWith('..'))throw Error('Escolha um novo destino fora do original')
 const names=dir?list(input,extension):[p.basename(input)]
 if(!names.length)throw Error('Nenhum fonte compatível')
 fs.mkdirSync(dest)
 let report=[]
 for(const n of names){
  const a=resolve(base,n),b=resolve(dest,n)
  fs.mkdirSync(p.dirname(b),{recursive:true});fs.copyFileSync(a,b,fs.constants.COPYFILE_EXCL)
  report.push(n+' • '+fs.statSync(b).size+' bytes')
 }
 fs.writeFileSync(p.join(dest,'RIP-'+Date.now()+'.md'),'# Réplica local\n\n'+(extension?'Fontes e recursos gráficos compatíveis de até 2 MB por arquivo. Confira os caminhos do manifesto e reconstrua as dependências.':dir?'Fontes selecionados, sem dependências, pastas ocultas ou binários.':'Cópia do arquivo selecionado, sem reconstrução de fontes ou dependências.')+'\n\n'+report.join('\n\n'))
 return report
}
module.exports={resolve,list,read,hash,analyze,plan,transaction,undo,replicate,source}

// Homologação de executáveis gráficos: regra UX-WIN-01 é obrigatória, sem desativação por feedback.
module.exports.homologarJanela=function(proofs, feedback){const g=require("./guard-janela-ux-win-01.cjs");if(!Array.isArray(proofs)||proofs.length<2)throw Error("Duas provas nativas obrigatórias");return {ok:true,rule:g.sha,proofs:proofs.map(proof=>g.gate(proof,feedback))};};
