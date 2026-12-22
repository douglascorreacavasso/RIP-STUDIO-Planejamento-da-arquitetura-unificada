'use strict'
/* RIP · gerador de entradas hostis para o fuzz da bancada (qualquer função JS exportada). */
const {rng}=require('./autocura-treino.cjs')
const TEXTOS=['','a',' ','\n','\u0000','ação ñ 日本 🙂','<script>alert(1)</script>',"'; DROP TABLE x;--",'../../etc/passwd','C:\\Users\\x\\a b\\c.txt','https://exemplo.com/?a=1&b=2','{"a":1}','{"a":','NaN','-0','1e309','0x1F','   espaços   ','\uD800','x'.repeat(10000)]
function valor(r,prof=0){const t=Math.floor(r()*(prof>2?6:10))
 switch(t){case 0:return TEXTOS[Math.floor(r()*TEXTOS.length)];case 1:return [0,-1,1,0.1,-0.0,NaN,Infinity,-Infinity,2**31,2**53+1,1e-308][Math.floor(r()*11)];case 2:return r()<0.5;case 3:return null;case 4:return undefined
  case 5:return Math.floor(r()*1000);case 6:return Array.from({length:Math.floor(r()*5)},()=>valor(r,prof+1));case 7:{const o={};for(let i=0;i<Math.floor(r()*4);i++)o[['id','nome','url','tipo','itens','__proto__','constructor','length'][Math.floor(r()*8)]]=valor(r,prof+1);return o}
  case 8:return String.fromCharCode(...Array.from({length:Math.floor(r()*40)},()=>Math.floor(r()*0xffff)));default:return Array(Math.floor(r()*3000)).fill(0).map(()=>Math.floor(r()*256))}}
function entrada(seed,aridade=2){const r=rng(seed*2654435761);return Array.from({length:aridade},()=>valor(r))}
function tam(x){try{return JSON.stringify(x).length}catch{return 1e9}}
async function testar(fn,ent,i){
 const t0=Date.now();let r1,r2,erro=null
 try{r1=await Promise.race([Promise.resolve().then(()=>fn(...ent)),new Promise((_,no)=>setTimeout(()=>no({__tempo:1}),2000))])}catch(e){erro=e}
 const ms=Date.now()-t0
 if(erro&&erro.__tempo)return {problema:'travou (>2 s)',entrada:ent,tam:tam(ent)}
 if(erro&&!(erro instanceof Error))return {problema:'lançou algo que não é Error',msg:String(erro),entrada:ent,tam:tam(ent)}
 if(erro&&/is not a function|Cannot read prop|undefined|null|Maximum call stack|out of memory/i.test(erro.message))return {problema:'quebrou por dentro ('+erro.constructor.name+')',msg:erro.message,entrada:ent,tam:tam(ent)}
 if(!erro){try{r2=await fn(...ent)}catch(e){return {problema:'mesma entrada: 1ª deu certo, 2ª falhou',msg:e.message,entrada:ent,tam:tam(ent)}}
  try{if(JSON.stringify(r1)!==JSON.stringify(r2)&&typeof r1!=='function')return {problema:'mesma entrada deu resultados diferentes',entrada:ent,tam:tam(ent)}}catch{}}
 if(ms>500)return {problema:'lento (>500 ms)',entrada:ent,tam:tam(ent)}
 return {ok:true}
}
module.exports={entrada,testar}
