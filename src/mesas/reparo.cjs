'use strict'
/* RIP · MESAS — acha o conserto: gera, testa cada um em memória, ordena com a rede e repete até as provas passarem. */
const V=require('./provas.cjs'),C=require('./consertos.cjs'),T=require('./texto.cjs'),A=require('./aprendiz.cjs')
const agora=()=>Date.now()
function modelos(P){const m={};return L=>{if(!m[L]){const ts=[];let n=0;for(const [f,s] of P.arquivos)if(V.lingua(f)===L&&n<900000){ts.push(s.slice(0,150000));n+=Math.min(s.length,150000)}m[L]=T.modeloDeLinguagem(ts,L==='py')}return m[L]}}
function contexto(c,e,s,novo,lm,alvoTok){
 const x=c.edicoes[0],L=e.lingua,py=L==='py',delta=novo.length-s.length
 const r={lingua:L}
 if(e.tipo==='sintaxe'){
  const grande=x.fim-x.ini>400
  r.lm=grande?0:(lm.trecho(novo,x.ini)-lm.trecho(s,x.ini))/3
  r.desalinho=L==='py'||s.length>400000||grande?0:c._des
  const f=Math.abs(T.linhaDe(s,x.ini)-T.linhaDe(s,e.pos));r.antes=x.ini<=e.pos?f:0;r.depois=x.ini>e.pos?f:0
  const nt=(a,b)=>Math.min(60,T.fichas(s.slice(a,Math.min(b,a+3000)),py).filter(q=>q.t!=='\\n').length);r.fichasAntes=x.ini<e.pos?nt(x.ini,e.pos):0;r.fichasDepois=x.ini>e.pos?nt(e.pos,x.ini):0;r.estranho=c._est||0
  r.fimDeLinha=/^[ \t\r]*(\n|$)/.test(s.slice(x.fim,x.fim+40))
 }else{
  const nn=c.novoNome||x.novo;let n=0;if(nn&&nn.length>1)for(const t of alvoTok(nn))n+=t;r.vezes=n;r.mesmaInicial=e.nome&&nn[0]===e.nome[0]
  if(e.nome&&/^\w/.test(nn)){const cham=/^\s*\(/.test(s.slice(x.fim,x.fim+5)),re=new RegExp('(?:function|def|class)\\s+'+nn.replace(/\$/g,'\\$')+'\\b|\\b'+nn.replace(/\$/g,'\\$')+'\\s*(?:=\\s*(?:async\\s*)?(?:function|\\(|\\w+\\s*=>)|\\()');r.papel=cham===re.test(s)?1:-1}
 }
 return r
}
/* consertos que passam nas provas de sintaxe, do melhor para o pior */
async function candidatos(e,P,rede,{lm=modelos(P),prazo=5000}={}){
 const s=P.arquivos.get(e.arquivo),cs=C.gerar(e,P);if(!cs.length)return {bons:[],parciais:[],testados:0}
 const alvoTok=n=>[...P.arquivos.values()].map(t=>{let k=0,i=-1;while((i=t.indexOf(n,i+1))>=0&&k<50)k++;return k})
 let bons=[],parciais=[],testados=0
 if(e.tipo==='sintaxe'){
  const L=e.lingua,t0=agora(),lote=L==='py'?160:40,corta=e.bloco!=null
  const parte=t=>{if(!corta)return t;const f=t.indexOf('</script',e.bloco);return t.slice(e.bloco,f<0?t.length:f)}
  for(let i=0;i<cs.length&&(agora()-t0<prazo||i<lote);i+=lote){
   const g=cs.slice(i,i+lote).map(c=>({c,novo:C.aplicar(s,c)})),rs=await V.sintaxe(L,g.map(x=>parte(x.novo)))
   g.forEach((x,j)=>{testados++;const r=rs[j];if(!r)bons.push(x);else{const p=r.pos+(corta?e.bloco:0)-(x.novo.length-s.length);if(p>e.pos+1&&T.linhaDe(s,p)>T.linhaDe(s,e.pos))parciais.push({...x,ate:p})}})
  }
  if(!bons.length&&parciais.length){const m=Math.max(...parciais.map(x=>x.ate));bons=parciais.filter(x=>x.ate===m).slice(0,60);bons.forEach(x=>{x.parcial=true})}
  if(L==='js'&&s.length<=200000&&bons.length>1){let m=1e9;const t1=agora();for(const x of bons){if(agora()-t1>1500){x.c._est=null;continue}try{x.c._est=estranheza(V.lerJS(parte(x.novo)));m=Math.min(m,x.c._est)}catch{x.c._est=null}}for(const x of bons)x.c._est=x.c._est==null?0:x.c._est-m}
  if(L==='py'&&bons.length>1){let m=1e9;const f=t=>t.split('\n').reduce((a,l)=>a+(/^ +\S/.test(l)&&/^ */.exec(l)[0].length%4?1:0),0);for(const x of bons){const q=x.c.edicoes[0];x.c._est=f(x.novo)+(x.c.estrategia==='recuo'?Math.min(2,Math.abs(q.novo.length-(q.fim-q.ini))/4):0);m=Math.min(m,x.c._est)}for(const x of bons)x.c._est-=m}
  if(L!=='py'&&s.length<=400000&&bons.length>1){let m=1e9;for(const x of bons){x.c._des=T.desalinho(x.novo);m=Math.min(m,x.c._des)}for(const x of bons)x.c._des-=m}
 }else bons=cs.map(c=>({c,novo:C.aplicar(s,c)}))
 const M=lm(e.lingua)
 for(const x of bons){x.v=A.vetor(x.c,contexto(x.c,e,s,x.novo,M,alvoTok));x.nota=A.nota(rede,x.v)}
 bons.sort((a,b)=>b.nota-a.nota)
 return {bons,testados}
}
/* sinais de conserto que "passa" mas não faz sentido: vírgula solta entre contas, linha que calcula e joga fora */
function estranheza(ast){let n=0;const ver=x=>{if(!x||typeof x.type!=='string')return;if(x.type==='SequenceExpression')n++;if(x.type==='ExpressionStatement'&&/^(Identifier|Literal|MemberExpression|ArrayExpression|ObjectExpression|BinaryExpression|FunctionExpression|ArrowFunctionExpression|TemplateLiteral)$/.test(x.expression.type)&&!x.directive)n++;if(x.type==='LabeledStatement')n++;if(x.type==='BlockStatement'&&x._solto)n++;if((x.type==='Program'||x.type==='BlockStatement')&&x.body)for(const y of x.body)if(y.type==='BlockStatement'||y.type==='EmptyStatement')n++;for(const k in x){if(k==='loc')continue;const v=x[k];if(Array.isArray(v))v.forEach(ver);else if(v&&typeof v==='object')ver(v)}};ver(ast);return n}
const chave=e=>e.arquivo+'|'+e.tipo+'|'+(e.nome||'')+'|'+(e.tipo==='sintaxe'?'':e.pos)
const peso=erros=>erros.reduce((a,e)=>a+(e.tipo==='sintaxe'?100:e.fraco?.2:1),0)
/* conserta em memória. Devolve o projeto novo, o que foi feito e o que sobrou. */
async function consertar(P,{rede=A.abrir().rede,log=()=>{},csharp,rodadas=14,erros:iniciais,semente=[]}={}){
 let atual={...P,arquivos:new Map(P.arquivos)},r=iniciais?{erros:iniciais,avisos:[]}:await V.conferir(atual,{csharp}),feitos=[],desistiu=new Set(),testados=0
 const antes=r.erros
 for(let k=0;k<rodadas&&r.erros.length;k++){
  const lm=modelos(atual),alvos=[],arqs=new Set()
  for(const e of [...r.erros].sort((a,b)=>(a.tipo==='sintaxe'?0:1)-(b.tipo==='sintaxe'?0:1))){if(desistiu.has(chave(e))||arqs.has(e.arquivo)||(e.tipo!=='sintaxe'&&r.erros.some(x=>x.arquivo===e.arquivo&&x.tipo==='sintaxe')))continue;arqs.add(e.arquivo);alvos.push(e);if(alvos.length>=12)break}
  if(!alvos.length)break
  const base=atual,peso0=peso(r.erros),passo=[]
  let novo={...atual,arquivos:new Map(atual.arquivos)}
  for(const e of alvos){
   let {bons,testados:t}=await candidatos(e,base,rede,{lm});testados+=t
   if(e.lingua==='cs'&&csharp&&bons.length){let ok=null;for(const x of bons.slice(0,8)){const Q={...base,arquivos:new Map(base.arquivos).set(e.arquivo,x.novo)},z=(await csharp(Q))||[];if(peso(z)<peso(r.erros.filter(y=>y.lingua==='cs'))){ok=x;break}}bons=ok?[ok]:[]}
   if(!bons.length){desistiu.add(chave(e));continue}
   const x=bons[0];novo.arquivos.set(e.arquivo,x.novo);passo.push({e,x,bons})
   log('  • '+e.arquivo+' (linha '+e.linha+'): '+e.msg+'\n    → '+x.c.nota+(bons.length>1?' (escolhi entre '+bons.length+' consertos que passavam)':'')+'\n')
  }
  if(!passo.length)continue
  const z=await V.conferir(novo,{csharp});
  if(peso(z.erros)<peso0||passo.some(q=>q.x.parcial)&&peso(z.erros)<=peso0){atual=novo;r=z;feitos.push(...passo)}
  else{ // algum não ajudou: tenta um por um
   let mudou=false
   for(const q of passo){let feito=false;for(const x of q.bons.slice(0,4)){const Q={...atual,arquivos:new Map(atual.arquivos).set(q.e.arquivo,x.novo)},w=await V.conferir(Q,{csharp});if(peso(w.erros)<peso(r.erros)){atual=Q;r=w;feitos.push({...q,x});feito=mudou=true;break}}if(!feito)desistiu.add(chave(q.e))}
   if(!mudou&&passo.every(q=>desistiu.has(chave(q.e))))continue
  }
 }
 return {projeto:atual,feitos,antes,depois:r.erros,avisos:r.avisos,testados}
}
module.exports={candidatos,consertar,modelos,peso}
