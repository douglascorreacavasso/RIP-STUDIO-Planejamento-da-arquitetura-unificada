'use strict'
/* RIP · MESAS — rede pequena que ORDENA consertos. Só enxerga características gerais (tipo do conserto, distância até o
   erro, se combina com o jeito de escrever do programa, se o recuo bate…), nunca o nome do programa ou do arquivo.
   Por isso o que ela aprende num programa vale em outro que ela nunca viu (a generalização é medida em programas separados).
   Entrada → 14 neurônios (tanh) → nota; os consertos de um mesmo erro disputam por softmax. */
const fs=require('fs'),p=require('path')
const FAM=['palavra','aspas','aspas-sobra','aspas-troca','inserir','remover','trocar','fechar-bloco','remover-linha','recuo','nome-parecido','arquivo-movido','arquivo-parecido','importar'],LING=['js','json','css','py','cs'],SIMB=[')','}',']',';',',',':','"',"'",'{','(','})','});']
const N=FAM.length+1+LING.length+SIMB.length+13
function vetor(c,x){
 const v=new Array(N).fill(0);const f=FAM.indexOf(c.estrategia);v[f<0?FAM.length:f]=1;let o=FAM.length+1
 const l=LING.indexOf(x.lingua);if(l>=0)v[o+l]=1;o+=LING.length
 const novo=c.edicoes[0].novo.trim(),k=SIMB.indexOf(novo);if(k>=0)v[o+k]=1;o+=SIMB.length
 const t=(z,m)=>Math.max(-1,Math.min(1,z/m))
 v[o]=t(x.lm||0,3);v[o+1]=t(x.desalinho||0,4);v[o+2]=t(x.antes||0,8);v[o+3]=t(x.depois||0,8);v[o+4]=x.fimDeLinha?1:0;v[o+5]=t(c.d||0,3);v[o+6]=t(Math.log1p(x.vezes||0),6);v[o+7]=x.mesmaInicial?1:0;v[o+8]=x.papel||0;v[o+9]=t(c.edicoes.reduce((a,e)=>a+e.novo.length+e.fim-e.ini,0),40)
 v[o+10]=t(x.fichasAntes||0,8);v[o+11]=t(x.fichasDepois||0,8);v[o+12]=t(x.estranho||0,2)
 return v
}
function nova(h=14,semente=7){let n=semente;const r=()=>{n^=n<<13;n^=n>>>17;n^=n<<5;return ((n>>>0)/4294967296-.5)*.6};return {schema:'rip-aprendiz/1',n:N,h,w1:Array.from({length:h},()=>Array.from({length:N},r)),b1:Array(h).fill(0),w2:Array.from({length:h},r),vistos:0,acertos:0}}
const ver=(m,x)=>{const h=m.w1.map((w,j)=>{let z=m.b1[j];for(let k=0;k<m.n;k++)if(x[k])z+=w[k]*x[k];return Math.tanh(z)});let s=0;for(let j=0;j<m.h;j++)s+=m.w2[j]*h[j];return {h,s}}
const nota=(m,x)=>ver(m,x).s
/* um passo: grupo = vetores dos consertos de um erro; certo = índice do que resolveu de verdade (ou -1: nenhum; reprovado = índice desfeito) */
function aprender(m,grupo,certo,taxa=.03,reprovado=-1){
 const vs=grupo.map(x=>ver(m,x)),mx=Math.max(...vs.map(v=>v.s)),ex=vs.map(v=>Math.exp(v.s-mx)),z=ex.reduce((a,b)=>a+b,0)
 let perda=0
 vs.forEach((v,i)=>{let g=certo>=0?ex[i]/z-(i===certo?1:0):i===reprovado?ex[i]/z:0;if(i===certo)perda=-Math.log(ex[i]/z+1e-12);if(Math.abs(g)<1e-4)return
  for(let j=0;j<m.h;j++){const dh=g*m.w2[j]*(1-v.h[j]*v.h[j]);m.w2[j]-=taxa*g*v.h[j];m.b1[j]-=taxa*dh;for(let k=0;k<m.n;k++)if(grupo[i][k])m.w1[j][k]-=taxa*dh*grupo[i][k]}})
 return perda
}
const valida=m=>m&&m.schema==='rip-aprendiz/1'&&m.n===N&&Array.isArray(m.w1)&&m.w1.length===m.h&&m.w1.every(l=>l.length===N&&l.every(Number.isFinite))&&m.w2.every(Number.isFinite)
/* a rede treinada vem com o RIP; o que ela aprende com o uso fica no perfil da pessoa */
function abrir(arquivo){
 const ler=f=>{try{const m=JSON.parse(fs.readFileSync(f,'utf8'));return valida(m)?m:null}catch{return null}}
 const fabrica=ler(p.join(__dirname,'rede.json')),minha=arquivo&&ler(arquivo),m=minha&&(!fabrica||minha.origem===fabrica.origem)?minha:fabrica||nova()
 return {rede:m,salvar(){if(!arquivo)return;fs.mkdirSync(p.dirname(arquivo),{recursive:true});const t=arquivo+'.tmp';fs.writeFileSync(t,JSON.stringify(m,(k,v)=>typeof v==='number'?+v.toFixed(5):v));fs.renameSync(t,arquivo)}}
}
module.exports={vetor,nova,nota,aprender,abrir,valida,N,FAM}
