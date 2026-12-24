'use strict'
const fs=require('fs'), p=require('path'), crypto=require('crypto')
const VERSION='rip.project-receipt.v1', ID=/^[a-z0-9][a-z0-9-]{2,79}$/
const file=app=>p.join(app.getPath('userData'),'project-intake-v1.json')
function bounded(v,max=500){if(typeof v!=='string'||!v.trim()||v.length>max||/[\x00-\x1f]/.test(v))throw Error('Campo inválido');return v.trim()}
function normalize(input,root){
 if(!input||input.schema!==VERSION||!ID.test(input.id)||['httrack','videohunter','dungeon'].includes(input.id))throw Error('Recibo inválido')
 if(!['queued','external-verified'].includes(input.status))throw Error('Importação não comprova execução pelo RIP')
 const target=bounded(root,1000);if(!p.isAbsolute(target)||!fs.statSync(target).isDirectory())throw Error('Diretório escolhido inválido')
 return {schema:VERSION,id:input.id,root:target,objective:bounded(input.objective,1000),status:input.status,provenance:bounded(input.provenance,1000),evidence:bounded(input.evidence||'Sem evidência de execução',1000)}
}
function read(app){const f=file(app);if(!fs.existsSync(f))return [];const r=JSON.parse(fs.readFileSync(f,'utf8'));if(!Array.isArray(r)||r.length>1000)throw Error('Registro de projetos inválido');return r}
function append(app,input,root){
 const next=normalize(input,root),rows=read(app),prev=rows.find(r=>r.id===next.id)
 if(prev){if(JSON.stringify(prev)!==JSON.stringify(next))throw Error('ID já registrado com outros dados');return {added:false,receipt:prev}}
 if(rows.length>=1000)throw Error('Limite de registros atingido')
 const f=file(app),tmp=f+'.'+crypto.randomUUID()+'.tmp';fs.mkdirSync(p.dirname(f),{recursive:true});fs.writeFileSync(tmp,JSON.stringify([...rows,next],null,2),{flag:'wx'});try{fs.renameSync(tmp,f)}catch(e){fs.unlinkSync(tmp);throw e}return {added:true,receipt:next}
}
function recordAnalysis(app,id,result){
 const rows=read(app),idx=rows.findIndex(r=>r.id===id);if(idx<0||rows[idx].status!=='queued'||result?.schema!=='rip.brief-analysis.v1')throw Error('Projeto não está na fila ou análise inválida');const next={...rows[idx],status:'rip-analysis',analysis:result};rows[idx]=next;const f=file(app),tmp=f+'.'+crypto.randomUUID()+'.tmp';fs.writeFileSync(tmp,JSON.stringify(rows,null,2),{flag:'wx'});try{fs.renameSync(tmp,f)}catch(e){fs.unlinkSync(tmp);throw e}return next
}
function addEvidence(app,input){return require('./project-evidence.cjs').add(app,read(app),input)}
function cards(app,pasta){
 const rows=read(app), evidence=require('./project-evidence.cjs').read(app,rows)
 return rows.map(r=>{const ext=r.status==='external-verified',an=r.status==='rip-analysis',f=pasta('intake-'+r.id,'Diretório escolhido pelo operador',r.root),passos=[{titulo:'Recibo registrado',estado:'ok',detalhe:r.provenance},...(an?[{titulo:'Análise visual RIP executada',estado:'ok',detalhe:r.analysis.engine+' · '+r.analysis.decision+' · tracks ROI: '+r.analysis.roiTracks}]:[]),{titulo:'Execução pelo RIP',estado:'pendente',detalhe:ext?'Verificação externa: '+r.evidence+'; não executado pelo RIP.':'Aguardando execução autorizada pelo RIP; '+r.evidence}]
 return {id:'intake-'+r.id,tag:an?'Análise RIP':ext?'Externo verificado':'Fila',nome:r.id,destino:r.status,resumo:r.objective,passos,feitos:an?2:1,completo:false,registrado:true,externalEvidence:evidence.filter(e=>e.projectId===r.id),pastas:[f],final:f}})
}
module.exports={VERSION,normalize,read,append,cards,recordAnalysis,addEvidence}
