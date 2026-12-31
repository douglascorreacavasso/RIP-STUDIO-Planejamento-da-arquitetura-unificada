'use strict'
const fs=require('node:fs'),p=require('node:path'),{createHash}=require('node:crypto')
function read(file){
 try{const s=fs.lstatSync(file);if(s.isFile()&&s.size<4000000)return JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''))}
 catch(e){if(e.code!=='ENOENT')console.warn('Arquivo indisponível',file,e.message)}
}
function recent(root){
 const id='local-'+createHash('sha256').update(p.resolve(root).toLowerCase()).digest('hex')
 let files=[],exists=false
 try{files=fs.readdirSync(root,{withFileTypes:true}).filter(e=>e.isFile()).map(e=>e.name);exists=true}
 catch(e){console.warn('Projeto indisponível',root,e.message)}
 const final={rotulo:'Projeto',caminho:root,existe:exists}
 const passos=[]
 function step(titulo,ok,detalhe,caminho){passos.push({titulo,estado:ok?'ok':'pendente',detalhe,caminho})}
 const lang=files.some(f=>/\.py$/i.test(f))?'Python':files.some(f=>/\.js$/i.test(f))?'JS':'—'
 const c={id,root,local:true,nome:p.basename(root).toUpperCase()==='PROGRAMA'?p.basename(p.dirname(root)):p.basename(root),tag:'Projeto',linguagem:lang,destino:'Preparação local',resumo:'Verificação da pasta e dos fontes. Esta etapa não certifica o produto final.',final,pastas:[final],passos}
 step('Pasta acessível',exists,exists?'Localizada':'Confira se a unidade está conectada.',root)
 const src=files.find(f=>/\.(cs|vb|py|js|html|ts|java|cpp|rs|go|c|tsx|jsx|php)$/i.test(f))
 step('Código-fonte',src,src||'Nenhum fonte reconhecido na raiz.',src&&p.join(root,src))
 for(const dir of [p.join(root,'RIP-ESTUDO'),root]){
  if(!exists||!fs.existsSync(dir)||!fs.lstatSync(dir).isDirectory())continue
  const names=dir===root?files:fs.readdirSync(dir)
  const find=re=>p.join(dir,names.find(n=>re.test(n))||'ausente.json')
  const ficha=find(/^\d+-.*FICHA.*\.json$/i),info=read(ficha)?.entries?.[0]
  if(!info?.objetivo)continue
  c.objetivo=info.id||info.objetivo
  c.destino='Estudo funcional';c.tag='Estudo';c.resumo=String(info.objetivo)
  step('Objetivo registrado',true,info.programa,ficha)
  for(const [label,re] of [['Inventário',/^\d+-INVENTARIO.*json$/i],['Matriz de integração',/^\d+-MATRIZ.*json$/i]]){
   const path=find(re),obj=read(path),ok=obj&&typeof obj==='object'&&Object.keys(obj).length
   step(label,ok,ok?'Registro localizado':'Verifique o arquivo do estudo.',path)
  }
  const qa=find(/^\d+-QA-.*json$/i),q=read(qa)
  step('Testes em simulação',Number.isInteger(q?.tests)&&q.tests>0&&q.passed===q.tests&&!q.failures?.length,q?q.passed+'/'+q.tests+' aprovados no relatório salvo.':'Relatório ausente ou inválido.',qa)
  break
 }
 c.feitos=passos.filter(s=>s.estado==='ok').length;c.completo=c.feitos===passos.length
 return c
}
function panel(dir,base,events){
 const seen=new Set(),rows=[]
 for(const {root} of events){
  if(!root||seen.has(root.toLowerCase()))continue
  seen.add(root.toLowerCase())
  try{rows.push(recent(root))}catch(e){console.warn('Falha ao conferir',root,e.message)}
  if(rows.length===32)break
 }
 rows.push(...base)
 const path=p.join(dir,'objetivos-rip-v1.json'),saved=read(path)
 const ledger=saved||{},tmp=path+'.'+process.pid+'.tmp'
 let changed=false
 for(const c of rows){
  const old=c.local&&!c.objetivo&&Object.entries(ledger).find(([k])=>k.startsWith(c.id+':')&&!k.endsWith(':preparo'))?.[1]
  if(old){c.completo=false;c.destino=old.objetivo;c.resumo='Ficha de estudo indisponível. As verificações abaixo cobrem somente a pasta e o código.'}
  const key=c.local?c.id+':'+(c.objetivo||'preparo'):c.id
  if(c.completo&&!c.local&&!ledger[key]){ledger[key]={at:Date.now(),origem:c.confirmado?'Conclusão anterior confirmada pelo usuário':'Verificação do RIP',objetivo:c.destino};changed=true}
  c.marco=old||ledger[key]||(!c.objetivo&&c.local?Object.entries(ledger).find(([k])=>k.startsWith(c.id+':')&&!k.endsWith(':preparo'))?.[1]:null)
  if(c.marco&&!c.completo&&c.local&&!c.objetivo)c.destino=c.marco.objetivo
  if(c.local){c.preparationMilestone=c.marco;c.marco=null;c.pct=null;}else c.pct=c.marco?100:Math.round(100*c.feitos/c.passos.length)
 }
 if(changed)try{
  if(!saved&&fs.existsSync(path))throw Error('Registro inválido, preservado para recuperação')
  fs.writeFileSync(tmp,JSON.stringify(ledger,null,2));fs.renameSync(tmp,path)
 }catch(e){for(const c of rows)c.aviso='Falha ao salvar marcos. '+e.message}
 return rows
}
module.exports={panel,recent}
