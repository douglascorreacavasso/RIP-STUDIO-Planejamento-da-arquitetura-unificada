'use strict'
/* RIP · BANCADA DE ESTRESSE — roda dezenas de milhares de cenários em vários núcleos, em ciclos, com % e tempo
   estimado, e "atacantes" que se concentram onde o RIP mais erra. Usa no máximo ~75% dos núcleos e respeita a RAM livre.
   Alvos:
     autocura  → mundos simulados com falhas (arquivo sumido, hash, lock, rede, permissão…); aprende a política
     fuzz      → <arquivo.js> <função> : entradas aleatórias e hostis em qualquer função exportada; acha travamentos,
                 exceções que não são Error, laços sem fim, resultado que muda com a mesma entrada
   node src/bancada/bancada.cjs autocura --cenarios 50000 --ciclos 5 [--saida pasta] [--nucleos n]
   node src/bancada/bancada.cjs fuzz <arquivo> <funcao> --cenarios 20000 */
const {Worker,isMainThread,parentPort,workerData}=require('worker_threads')
const os=require('os'),fs=require('fs'),path=require('path'),{execFileSync}=require('child_process')

if(!isMainThread){
 // ---------------- trabalhador ----------------
 (async()=>{
  const d=workerData
  if(d.alvo==='autocura'){
   const T=require('./autocura-treino.cjs'),A=require('./autocura.cjs')
   const pol=d.politica||{},res=[];let feitos=0
   for(let i=d.de;i<d.ate;i++){
    const r=T.rng(i*7919+d.ciclo*104729),ataque=sortear(r,d.pesosAtaque),falha=sortear(r,d.pesosFalha)
    const c=T.gerar(i+d.ciclo*1e7,{ataque,falha});res.push(await T.simular(c,pol));feitos++
    if(feitos%250===0)parentPort.postMessage({tipo:'progresso',n:250})
   }
   parentPort.postMessage({tipo:'progresso',n:feitos%250});parentPort.postMessage({tipo:'fim',res,politica:pol})
  } else if(d.alvo==='fuzz'){
   const mod=require(d.arquivo),fn=d.funcao.split('.').reduce((o,k)=>o&&o[k],mod),res=[];let feitos=0
   if(typeof fn!=='function'){parentPort.postMessage({tipo:'fim',res:[{erro:'função não encontrada: '+d.funcao}]});return}
   const G=require('./gerador-entradas.cjs')
   for(let i=d.de;i<d.ate;i++){const ent=G.entrada(i+d.ciclo*1e7,d.aridade);parentPort.postMessage({tipo:'vivo',i});res.push(await G.testar(fn,ent,i));feitos++;if(feitos%250===0)parentPort.postMessage({tipo:'progresso',n:250})}
   parentPort.postMessage({tipo:'progresso',n:feitos%250});parentPort.postMessage({tipo:'fim',res:res.filter(x=>x.problema).slice(0,2000),total:res.length,problemas:res.filter(x=>x.problema).length})
  }
 })().catch(e=>parentPort.postMessage({tipo:'erro',msg:String(e&&e.stack||e)}))
 function sortear(r,pesos){const ks=Object.keys(pesos),t=ks.reduce((a,k)=>a+pesos[k],0);let x=r()*t;for(const k of ks){x-=pesos[k];if(x<=0)return k}return ks[ks.length-1]}
 return
}

// ---------------- orquestrador ----------------
function recursos(pedidos){
 const cpus=os.cpus().length,livreMB=os.freemem()/1048576,porTrab=120
 const n=Math.max(1,Math.min(pedidos||Math.max(1,Math.floor(cpus*0.75)),cpus-1||1,Math.floor(livreMB*0.5/porTrab)))
 let gpu=null;try{gpu=execFileSync('nvidia-smi',['--query-gpu=name,memory.total,utilization.gpu','--format=csv,noheader'],{encoding:'utf8',timeout:4000,windowsHide:true}).trim()}catch{}
 return {cpus,trabalhadores:n,livreMB:Math.round(livreMB),gpu,usoGpu:gpu?'detectada, mas estes alvos são lógicos (CPU); a GPU não acelera cenários de erro nem fuzz':'não detectada'}
}
function fmtT(s){s=Math.max(0,Math.round(s));const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return (h?h+'h':'')+(h||m?String(m).padStart(h?2:1,'0')+'m':'')+String(x).padStart(2,'0')+'s'}
async function rodarCiclo(o,ciclo,estado,aoProgresso){
 const {trabalhadores}=o.rec,total=o.cenarios,fatia=Math.ceil(total/trabalhadores),ws=[];let feitos=0
 const t0=Date.now()
 const partes=await Promise.all([...Array(trabalhadores)].map((_,k)=>new Promise((ok,no)=>{
  const de=k*fatia,ate=Math.min(total,de+fatia);if(de>=ate)return ok(null)
  const w=new Worker(__filename,{workerData:{alvo:o.alvo,de,ate,ciclo,politica:estado.politica,pesosAtaque:estado.pesosAtaque,pesosFalha:estado.pesosFalha,arquivo:o.arquivo,funcao:o.funcao,aridade:o.aridade},resourceLimits:{maxOldGenerationSizeMb:512}})
  // VIGIA-v1
  let ultimo=de,visto=Date.now(),travas=[],acumulado=[];const vigia=setInterval(()=>{if(o.alvo!=='fuzz'||Date.now()-visto<4000)return
   clearInterval(vigia);w.removeAllListeners();w.terminate();travas.push({problema:'travou (laço síncrono, >4 s)',entrada:require('./gerador-entradas.cjs').entrada(ultimo+ciclo*1e7,o.aridade),tam:0});feitos+=1
   const resto=ultimo+1<ate?{...o,cenarios:o.cenarios}:null
   if(!resto)return ok({res:travas.concat(acumulado),total:ate-de,problemas:travas.length})
   rodarFatia(o,ciclo,estado,ultimo+1,ate,n=>{feitos+=n;const dt=(Date.now()-t0)/1000,vel=feitos/Math.max(dt,0.001);aoProgresso({ciclo,feitos,total,pct:100*feitos/total,eta:(total-feitos)/Math.max(vel,0.001),vel})}).then(m=>ok({...m,res:travas.concat(m.res||[]),problemas:(m.problemas||0)+travas.length,total:ate-de})).catch(no)},500)
  ws.push(w);w.on('message',m=>{visto=Date.now();if(m.tipo==='vivo'){ultimo=m.i;return}if(m.tipo==='fim')clearInterval(vigia);if(m.tipo==='progresso'){feitos+=m.n;const dt=(Date.now()-t0)/1000,vel=feitos/Math.max(dt,0.001);aoProgresso({ciclo,feitos,total,pct:100*feitos/total,eta:(total-feitos)/Math.max(vel,0.001),vel})}else if(m.tipo==='fim')ok(m);else if(m.tipo==='erro')no(Error(m.msg))})
  w.on('error',no)
 })))
 return {partes:partes.filter(Boolean),seg:(Date.now()-t0)/1000}
}
function rodarFatia(o,ciclo,estado,de,ate,aoN){return new Promise((ok,no)=>{
 const w=new Worker(__filename,{workerData:{alvo:o.alvo,de,ate,ciclo,politica:estado.politica,pesosAtaque:estado.pesosAtaque,pesosFalha:estado.pesosFalha,arquivo:o.arquivo,funcao:o.funcao,aridade:o.aridade},resourceLimits:{maxOldGenerationSizeMb:512}})
 let ultimo=de,visto=Date.now(),travas=[]
 const vigia=setInterval(()=>{if(Date.now()-visto<4000)return;clearInterval(vigia);w.removeAllListeners();w.terminate();aoN(1)
  travas.push({problema:'travou (laço síncrono, >4 s)',entrada:require('./gerador-entradas.cjs').entrada(ultimo+ciclo*1e7,o.aridade),tam:0})
  if(ultimo+1>=ate)return ok({res:travas,problemas:travas.length})
  rodarFatia(o,ciclo,estado,ultimo+1,ate,aoN).then(m=>ok({...m,res:travas.concat(m.res||[]),problemas:(m.problemas||0)+travas.length})).catch(no)},500)
 w.on('message',m=>{visto=Date.now();if(m.tipo==='vivo'){ultimo=m.i;return}if(m.tipo==='progresso')aoN(m.n);else if(m.tipo==='fim'){clearInterval(vigia);ok(m)}else if(m.tipo==='erro'){clearInterval(vigia);no(Error(m.msg))}})
 w.on('error',e=>{clearInterval(vigia);no(e)})
})}
function juntarPolitica(base,partes){
 // cada trabalhador começou da mesma base; soma só o que cada um acrescentou
 const out=JSON.parse(JSON.stringify(base))
 for(const p of partes){for(const [k,v] of Object.entries(p.politica||{})){const b=base[k]||{s:0,n:0},o=out[k]||(out[k]={s:0,n:0});o.s+=v.s-b.s;o.n+=v.n-b.n}}
 return out
}
function analisar(res){
 const por=(f)=>{const g={};for(const r of res){const k=f(r);(g[k]=g[k]||[]).push(r)}return g}
 const possiveis=res.filter(r=>r.possivel),impossiveis=res.filter(r=>!r.possivel)
 const taxa=(a,f)=>a.length?a.filter(f).length/a.length:null
 const fraquezas=[]
 for(const [k,g] of Object.entries(por(r=>r.falha))){const p=g.filter(r=>r.possivel),t=taxa(p,r=>r.ok);if(p.length&&t<0.97)fraquezas.push({onde:'conserto de "'+k+'"',taxa:t,amostras:p.filter(r=>!r.ok).slice(0,3).map(r=>r.msg+' · tentou '+r.historico)})}
 for(const [k,g] of Object.entries(por(r=>r.ataque))){const t=taxa(g,r=>r.classificouCerto);if(t<0.97)fraquezas.push({onde:'classificar erro com ataque "'+k+'"',taxa:t,amostras:g.filter(r=>!r.classificouCerto).slice(0,3).map(r=>r.msg+' → '+r.classificouComo+' (era '+r.falha+')')})}
 const falsos=res.filter(r=>!r.possivel&&r.ok);if(falsos.length)fraquezas.push({onde:'disse que consertou o impossível',taxa:falsos.length/Math.max(1,impossiveis.length),amostras:falsos.slice(0,3).map(r=>r.falha+': '+r.msg)})
 const semExplicar=impossiveis.filter(r=>!r.ok&&!r.explicou);if(semExplicar.length)fraquezas.push({onde:'parou sem explicar o que tentou',taxa:1-semExplicar.length/Math.max(1,impossiveis.length),amostras:semExplicar.slice(0,3).map(r=>r.falha+': '+r.msg)})
 return {cenarios:res.length,consertouPossiveis:taxa(possiveis,r=>r.ok),classificouCerto:taxa(res,r=>r.classificouCerto),explicouImpossiveis:taxa(impossiveis,r=>!r.ok&&r.explicou),tentativasMedias:res.reduce((a,r)=>a+r.tentativas,0)/Math.max(1,res.length),
  porFalha:Object.fromEntries(Object.entries(por(r=>r.falha)).map(([k,g])=>[k,{n:g.length,possiveis:g.filter(r=>r.possivel).length,consertou:taxa(g.filter(r=>r.possivel),r=>r.ok),classificou:taxa(g,r=>r.classificouCerto)}])),
  porAtaque:Object.fromEntries(Object.entries(por(r=>r.ataque)).map(([k,g])=>[k,{n:g.length,classificou:taxa(g,r=>r.classificouCerto),consertou:taxa(g.filter(r=>r.possivel),r=>r.ok)}])),fraquezas:fraquezas.sort((a,b)=>a.taxa-b.taxa)}
}
async function principal(argv){
 const a=argv.slice(),op=(k,d)=>{const i=a.indexOf(k);if(i<0)return d;const v=a[i+1];a.splice(i,2);return v}
 const cen=+op('--cenarios',50000),ciclos=+op('--ciclos',3),saida=op('--saida',path.join(process.cwd(),'bancada-'+new Date().toISOString().replace(/[:.]/g,'-'))),nuc=+op('--nucleos',0)||null,polArq=op('--politica',path.join(__dirname,'autocura-politica.json'))
 const [alvo,arquivo,funcao]=a;fs.mkdirSync(saida,{recursive:true})
 const rec=recursos(nuc),o={alvo,arquivo:arquivo&&path.resolve(arquivo),funcao,aridade:+op('--aridade',2),cenarios:Math.ceil(cen/ciclos),rec}
 const prog=path.join(saida,'progresso.json'),inicio=Date.now()
 console.log('BANCADA · '+alvo+' · '+cen+' cenários em '+ciclos+' ciclos · '+rec.trabalhadores+'/'+rec.cpus+' núcleos · RAM livre '+rec.livreMB+' MB · GPU: '+rec.usoGpu)
 if(alvo==='fuzz'){const T=require('./autocura-treino.cjs');let tot=0,probs=[];for(let c=0;c<ciclos;c++){const r=await rodarCiclo(o,c,{},p=>{const pct=(c*100+p.pct)/ciclos;process.stdout.write('\r'+pct.toFixed(1)+'% · ciclo '+(c+1)+'/'+ciclos+' · faltam ~'+fmtT(p.eta+(ciclos-c-1)*o.cenarios/Math.max(p.vel,1))+'   ');fs.writeFileSync(prog,JSON.stringify({alvo,pct,ciclo:c+1,ciclos,eta:p.eta}))});for(const p of r.partes){tot+=p.total||0;probs.push(...(p.res||[]))}}
  const grupos={};for(const p of probs){const k=p.problema+' · '+(p.msg||'').slice(0,80);(grupos[k]=grupos[k]||[]).push(p)}
  const rel={schema:'rip-bancada-fuzz/1',alvo:arquivo+' :: '+funcao,cenarios:tot,problemas:probs.length,recursos:rec,segundos:(Date.now()-inicio)/1000,grupos:Object.entries(grupos).sort((x,y)=>y[1].length-x[1].length).slice(0,30).map(([k,g])=>({tipo:k,vezes:g.length,menorEntrada:g.sort((x,y)=>x.tam-y.tam)[0].entrada}))}
  fs.writeFileSync(path.join(saida,'relatorio.json'),JSON.stringify(rel,null,1))
  const ent=x=>{try{return JSON.stringify(x).slice(0,160)}catch{return String(x)}}
  fs.writeFileSync(path.join(saida,'RELATORIO.md'),'# Bancada de estresse · fuzz\n\n'+rel.alvo+' · '+tot+' entradas hostis · '+rel.segundos.toFixed(0)+' s · '+rec.trabalhadores+' núcleos\n\n'+(rel.grupos.length?'## Pontos fracos achados\n'+rel.grupos.map(g=>'- **'+g.tipo+'** ('+g.vezes+'×) · menor entrada que quebra: `'+ent(g.menorEntrada)+'`').join('\n'):'Nenhum ponto fraco achado nesta rodada.')+'\n');console.log('\nFUZZ: '+tot+' entradas · '+probs.length+' problemas em '+rel.grupos.length+' grupos · '+path.join(saida,'relatorio.json'));return rel}
 // autocura: política começa do arquivo salvo (aprendizado acumulado) e é medida contra a ordem fixa
 const T=require('./autocura-treino.cjs')
 let politica=fs.existsSync(polArq)?JSON.parse(fs.readFileSync(polArq,'utf8')):{}
 let pesosAtaque=Object.fromEntries(Object.keys(T.ATAQUES).map(k=>[k,1])),pesosFalha=Object.fromEntries(T.FALHAS.map(k=>[k,1]))
 const historico=[]
 for(let c=0;c<ciclos;c++){
  const r=await rodarCiclo(o,c,{politica,pesosAtaque,pesosFalha},p=>{const pct=(c*100+p.pct)/ciclos,eta=p.eta+(ciclos-c-1)*o.cenarios/Math.max(p.vel,1);process.stdout.write('\r'+pct.toFixed(1)+'% · ciclo '+(c+1)+'/'+ciclos+' · '+Math.round(p.vel)+' cenários/s · faltam ~'+fmtT(eta)+'   ');fs.writeFileSync(prog,JSON.stringify({alvo,pct,ciclo:c+1,ciclos,eta,vel:p.vel}))})
  const res=r.partes.flatMap(p=>p.res);politica=juntarPolitica(politica,r.partes);const an=analisar(res);historico.push({ciclo:c+1,segundos:r.seg,...an,fraquezas:an.fraquezas.slice(0,8)})
  // atacantes se concentram onde o RIP errou mais neste ciclo
  for(const [k,v] of Object.entries(an.porAtaque))pesosAtaque[k]=1+8*(1-(v.classificou??1))+4*(1-(v.consertou??1))
  for(const [k,v] of Object.entries(an.porFalha))pesosFalha[k]=1+8*(1-(v.consertou??1))+4*(1-(v.classificou??1))
  process.stdout.write('\n  ciclo '+(c+1)+': consertou '+(100*an.consertouPossiveis).toFixed(1)+'% dos possíveis · classificou '+(100*an.classificouCerto).toFixed(1)+'% · explicou '+(100*(an.explicouImpossiveis??1)).toFixed(1)+'% dos impossíveis · '+an.tentativasMedias.toFixed(2)+' tentativas\n')
 }
 // prova final: mesma bateria nova, política aprendida × ordem fixa (sem aprendizado)
 const prova=Math.min(10000,o.cenarios),oP={...o,cenarios:prova}
 const sem=await rodarCiclo(oP,999,{politica:{},pesosAtaque:Object.fromEntries(Object.keys(T.ATAQUES).map(k=>[k,1])),pesosFalha:Object.fromEntries(T.FALHAS.map(k=>[k,1]))},()=>{})
 const com=await rodarCiclo(oP,999,{politica,pesosAtaque:Object.fromEntries(Object.keys(T.ATAQUES).map(k=>[k,1])),pesosFalha:Object.fromEntries(T.FALHAS.map(k=>[k,1]))},()=>{})
 const aSem=analisar(sem.partes.flatMap(p=>p.res)),aCom=analisar(com.partes.flatMap(p=>p.res))
 fs.writeFileSync(polArq,JSON.stringify(politica))
 const rel={schema:'rip-bancada-autocura/1',quando:new Date().toISOString(),cenarios:cen,ciclos,recursos:rec,segundos:(Date.now()-inicio)/1000,ciclosDetalhe:historico,prova:{cenarios:prova,semAprender:{consertou:aSem.consertouPossiveis,tentativas:aSem.tentativasMedias},aprendido:{consertou:aCom.consertouPossiveis,tentativas:aCom.tentativasMedias}},fraquezasFinais:aCom.fraquezas,politica:polArq}
 fs.writeFileSync(path.join(saida,'relatorio.json'),JSON.stringify(rel,null,1))
 const md=['# Bancada de estresse · autocura','',rel.quando+' · '+cen+' cenários · '+ciclos+' ciclos · '+rec.trabalhadores+' núcleos · '+fmtT(rel.segundos),'','| ciclo | consertou (possíveis) | classificou | explicou (impossíveis) | tentativas |','|---|---|---|---|---|',...historico.map(h=>'| '+h.ciclo+' | '+(100*h.consertouPossiveis).toFixed(1)+'% | '+(100*h.classificouCerto).toFixed(1)+'% | '+(100*(h.explicouImpossiveis??1)).toFixed(1)+'% | '+h.tentativasMedias.toFixed(2)+' |'),'',
  '## Prova em '+prova+' cenários novos','- sem aprender (ordem fixa): consertou '+(100*aSem.consertouPossiveis).toFixed(1)+'%, '+aSem.tentativasMedias.toFixed(2)+' tentativas','- com a política aprendida: consertou '+(100*aCom.consertouPossiveis).toFixed(1)+'%, '+aCom.tentativasMedias.toFixed(2)+' tentativas','',
  '## Pontos fracos que sobraram',...(aCom.fraquezas.length?aCom.fraquezas.map(f=>'- **'+f.onde+'** ('+(100*f.taxa).toFixed(1)+'%)\n'+f.amostras.map(x=>'  - '+x).join('\n')):['- nenhum abaixo de 97%'])]
 fs.writeFileSync(path.join(saida,'RELATORIO.md'),md.join('\n'));fs.writeFileSync(prog,JSON.stringify({alvo,pct:100,fim:true}))
 console.log('PROVA: sem aprender '+(100*aSem.consertouPossiveis).toFixed(1)+'% → aprendido '+(100*aCom.consertouPossiveis).toFixed(1)+'% · '+path.join(saida,'RELATORIO.md'))
 return rel
}
module.exports={principal,recursos,analisar}
if(require.main===module)principal(process.argv.slice(2)).catch(e=>{console.error(e);process.exit(1)})
