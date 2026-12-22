'use strict'
const PS=require('../pastas.cjs')
/* RIP · MESAS — grava mudanças num programa com cópia de segurança fora dele e volta atrás com um clique. */
const fs=require('fs'),p=require('path'),crypto=require('crypto')
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),ler=f=>{try{return fs.readFileSync(f)}catch(e){if(e.code==='ENOENT')return null;throw e}}
function dentro(raiz,n){const f=p.resolve(raiz,n),r=p.relative(raiz,f);if(!n||r.startsWith('..')||p.isAbsolute(r))throw Error('Caminho fora do programa: '+n);let a=raiz;for(const k of r.split(p.sep)){a=p.join(a,k);const s=fs.lstatSync(a,{throwIfNoEntry:false});if(s&&s.isSymbolicLink())throw Error('Atalho bloqueado: '+n)}return f}
/* mudancas: [{nome, antes: texto|null (como estava quando li), depois: texto|Buffer|null}] */
function aplicar(raiz,mudancas,base,info={}){
 const id=new Date().toISOString().slice(0,19).replace(/[-:T]/g,'')+'-'+crypto.randomBytes(3).toString('hex'),dir=p.join(base,id),arq=[]
 fs.mkdirSync(dir,{recursive:true})
 for(const [i,m] of mudancas.entries()){
  const f=dentro(raiz,m.nome),b=ler(f)
  if(m.antes!==undefined&&(b===null)!==(m.antes===null)||typeof m.antes==='string'&&b.toString('utf8')!==m.antes)throw Error('"'+m.nome+'" mudou enquanto eu trabalhava. Rode de novo.')
  if(b)fs.writeFileSync(p.join(dir,i+'.antes'),b)
  const d=m.depois==null?null:Buffer.from(m.depois);arq.push({nome:m.nome,existia:!!b,antes:b&&sha(b),depois:d&&sha(d)})
 }
 const rec={id,raiz,at:Date.now(),arquivos:arq,desfeito:false,...info};fs.writeFileSync(p.join(dir,'recibo.json'),JSON.stringify(rec,null,1))
 let k=0;try{for(const m of mudancas){const f=dentro(raiz,m.nome);k++;if(m.depois==null)PS.apagar(f);else{fs.mkdirSync(p.dirname(f),{recursive:true});fs.writeFileSync(f,m.depois)}}}
 catch(e){for(let i=0;i<k;i++)try{voltar(raiz,dir,arq[i],i)}catch{};throw e}
 return rec
}
function voltar(raiz,dir,a,i){const f=dentro(raiz,a.nome);if(a.existia)fs.writeFileSync(f,fs.readFileSync(p.join(dir,i+'.antes')));else PS.apagar(f)}
function desfazer(base,id){
 if(!/^[\w-]+$/.test(id))throw Error('Recibo inválido')
 const dir=p.join(base,id),rec=JSON.parse(fs.readFileSync(p.join(dir,'recibo.json'),'utf8'));if(rec.desfeito)throw Error('Isso já foi desfeito.')
 for(const a of rec.arquivos){const b=ler(dentro(rec.raiz,a.nome));if((b&&sha(b))!==a.depois)throw Error('"'+a.nome+'" foi alterado depois. Não desfiz para não perder o seu trabalho. A cópia antiga está em '+dir)}
 rec.arquivos.forEach((a,i)=>voltar(rec.raiz,dir,a,i));rec.desfeito=true;fs.writeFileSync(p.join(dir,'recibo.json'),JSON.stringify(rec,null,1));return rec
}
function historico(base,mesa){let l=[];try{l=fs.readdirSync(base)}catch{};const o=[];for(const d of l.sort().reverse().slice(0,120))try{const r=JSON.parse(fs.readFileSync(p.join(base,d,'recibo.json'),'utf8'));if(!mesa||r.mesa===mesa)o.push({id:r.id,raiz:r.raiz,at:r.at,titulo:r.titulo,resumo:r.resumo,n:r.arquivos.length,desfeito:r.desfeito,especial:r.especial})}catch{};return o.slice(0,40)}
function marcar(base,id,x){const f=p.join(base,id,'recibo.json'),r=JSON.parse(fs.readFileSync(f,'utf8'));Object.assign(r,x);fs.writeFileSync(f,JSON.stringify(r,null,1));return r}
module.exports={aplicar,desfazer,historico,marcar,dentro}
