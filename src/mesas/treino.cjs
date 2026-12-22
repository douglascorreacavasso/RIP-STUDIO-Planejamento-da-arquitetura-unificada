'use strict'
/* RIP · MESAS — treino e PROVA de generalização: quebra programas de propósito, conserta e mede em programas que a rede nunca viu.
   node src/mesas/treino.cjs <pasta1> <pasta2> … [--n 400] [--salvar]   (os últimos 30% dos programas são só para a prova) */
const V=require('./provas.cjs'),R=require('./reparo.cjs'),A=require('./aprendiz.cjs'),T=require('./texto.cjs'),fs=require('fs'),p=require('path')
const rng=s=>()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return (s>>>0)/4294967296}
function quebrar(L,s,r){
 const fs=T.fichas(s,L==='py').filter(x=>x.t!=='\\n'),de=(f)=>{const c=fs.filter(f);return c.length?c[Math.floor(r()*c.length)]:null},cut=(x,n='')=>x&&s.slice(0,x.i)+n+s.slice(x.f)
 const typo=v=>{const i=1+Math.floor(r()*(v.length-1)),k=r();return k<.35?v.slice(0,i)+v.slice(i+1):k<.7&&i<v.length-1?v.slice(0,i)+v[i+1]+v[i]+v.slice(i+2):k<.85?v.slice(0,i)+v[i]+v.slice(i):v.slice(0,i)+'abcdeiorst'[Math.floor(r()*10)]+v.slice(i+1)}
 const op=[()=>cut(de(x=>/^[)}\]]$/.test(x.v))),()=>cut(de(x=>/^[)}\]]$/.test(x.v))),()=>cut(de(x=>x.v===',')),()=>cut(de(x=>/^[({[]$/.test(x.v))),
  ()=>{const x=de(x=>x.t==='TXT'&&x.v.length>2&&!/[\n`]/.test(x.v)&&x.v[0]===x.v.at(-1));return x&&s.slice(0,x.f-1)+s.slice(x.f)},
  ()=>{const x=de(x=>/^[)}\],;]$/.test(x.v));return x&&s.slice(0,x.f)+x.v+s.slice(x.f)}]
 if(L!=='json')op.push(()=>{const x=de(x=>x.t!=='ID'&&/^[a-z]{4,}$/.test(x.v));return x&&s.slice(0,x.i)+typo(x.v)+s.slice(x.f)})
 if(L==='py')op.push(()=>{const m=[...s.matchAll(/^[ \t]*(?:def|class|if|for|while|else|elif|try|with)\b[^\n]*(:)[ \t]*$/gm)];if(!m.length)return;const q=m[Math.floor(r()*m.length)],i=q.index+q[0].lastIndexOf(':');return s.slice(0,i)+s.slice(i+1)},()=>{const ls=s.split('\n'),i=Math.floor(r()*ls.length);if(!/^ {4,}\S/.test(ls[i]))return;ls[i]=(r()<.5?' ':'')+ls[i].slice(r()<.5?1:4);return ls.join('\n')})
 if(L==='js')op.push(()=>{const x=de(x=>/^(\{|\}|,|:)$/.test(x.v));return cut(x,{'{':'(','}':')',',':';',':':'='}[x?.v])})
 return op[Math.floor(r()*op.length)]()||null
}
const igual=(a,b)=>a===b||a.replace(/\s+/g,'')===b.replace(/\s+/g,'')
/* casos de sintaxe e de nome trocado; devolve grupos {vs, certo} */
async function gerarCasos(P,n,semente){
 const r=rng(semente),out=[],arqs=[...P.arquivos].filter(([f,s])=>['js','json','css','py'].includes(V.lingua(f))&&s.length>150&&s.length<60000&&!/(^|\/)(vendor|test|tests)\//.test(f));if(!arqs.length)return out
 const base=await V.conferir(P),limpo=new Set(base.erros.map(e=>e.arquivo)),lm=R.modelos(P)
 let tent=0
 while(out.length<n&&tent++<n*6){
  const [f,s]=arqs[Math.floor(r()*arqs.length)],L=V.lingua(f);if(limpo.has(f))continue
  if(L==='js'&&r()<.3){ // nome trocado
   let x;try{x=V.nomesJS(V.lerJS(s))}catch{continue}
   const u=x.usos.filter(u=>u.nome.length>4&&!u.seguro);if(!u.length)continue
   const a=u[Math.floor(r()*u.length)],i=1+Math.floor(r()*(a.nome.length-1)),ruim=r()<.5?a.nome.slice(0,i)+a.nome.slice(i+1):a.nome.slice(0,i)+(a.nome[i+1]||'e')+a.nome[i]+a.nome.slice(i+2);if(ruim===a.nome||s.includes(ruim))continue
   const Q={...P,arquivos:new Map(P.arquivos).set(f,s.slice(0,a.pos)+ruim+s.slice(a.pos+a.nome.length))},er=(await V.conferir(Q,{so:new Set([f])})).erros.find(e=>e.nome===ruim);if(!er)continue
   const {bons}=await R.candidatos(er,Q,A.nova(),{lm});const c=bons.findIndex(b=>igual(b.novo,s));if(bons.length)out.push({vs:bons.map(b=>b.v),certo:c,tipo:'nome',L});continue
  }
  const q=quebrar(L,s,r);if(!q||q===s)continue
  const e=(await V.sintaxe(L,[q]))[0];if(!e)continue
  const Q={...P,arquivos:new Map(P.arquivos).set(f,q)}
  const {bons}=await R.candidatos({...e,lingua:L,arquivo:f,linha:T.linhaDe(q,e.pos)},Q,A.nova(),{lm,prazo:2500})
  const c=bons.findIndex(b=>igual(b.novo,s));out.push({vs:bons.slice(0,200).map(b=>b.v),certo:c<200?c:-1,tipo:'sintaxe',L,geradoCerto:c>=0,passou:bons.length>0&&!bons[0].parcial})
 }
 return out
}
function medir(rede,casos){let t1=0,t3=0,n=0,ger=0,pas=0;for(const c of casos){n++;if(c.vs.length)pas++;if(c.certo<0)continue;ger++;const o=c.vs.map((v,i)=>[A.nota(rede,v),i]).sort((a,b)=>b[0]-a[0]).map(x=>x[1]);if(o[0]===c.certo)t1++;if(o.slice(0,3).includes(c.certo))t3++}return {casos:n,consertou:pas,temOriginal:ger,primeira:t1,tres:t3}}
async function principal(){
 const a=process.argv.slice(2),n=+(a[a.indexOf('--n')+1])||200,dirs=a.filter((x,i)=>!x.startsWith('--')&&a[i-1]!=='--n'),corte=Math.ceil(dirs.length*.7),tr=[],te=[]
 if(a.includes('--casos')){console.log(JSON.stringify(await gerarCasos(V.carregar(dirs[0]),n,1000+dirs[0].length*77)));return}
 // um processo por programa, no máximo 4 ao mesmo tempo
 const fila=[...dirs.entries()],feitos=[],um=async()=>{while(fila.length){const [i,d]=fila.shift(),x=await V.rodar(process.execPath,[__filename,d,'--casos','--n',String(n)],{ms:600000});feitos[i]=JSON.parse(x.saida||'[]')}}
 await Promise.all([um(),um(),um(),um()])
 for(const [i,d] of dirs.entries()){const c=feitos[i];(i<corte?tr:te).push(...c);console.error((i<corte?'treino ':'PROVA  ')+p.basename(d)+': '+c.length+' casos')}
 const antes=medir(A.nova(),te);let m=A.nova();const g=tr.filter(c=>c.certo>=0&&c.vs.length>1)
 for(let ep=0;ep<40;ep++){let l=0;for(let i=0;i<g.length;i++){const c=g[(i*7919+ep*13)%g.length];l+=A.aprender(m,c.vs,c.certo,.04/(1+ep*.06))}if(ep%10===9)console.error('época '+(ep+1)+' perda '+(l/g.length).toFixed(3))}
 const r={treino:medir(m,tr),prova:medir(m,te),provaSemTreino:antes,programasDeTreino:dirs.slice(0,corte).map(d=>p.basename(d)),programasDeProva:dirs.slice(corte).map(d=>p.basename(d))}
 m.origem='treino-'+g.length+'-'+new Date().toISOString().slice(0,10);m.medida=r;console.log(JSON.stringify(r,null,1))
 if(a.includes('--salvar'))fs.writeFileSync(p.join(__dirname,'rede.json'),JSON.stringify(m,(k,v)=>typeof v==='number'?+v.toFixed(5):v))
}
module.exports={quebrar,gerarCasos,medir,rng}
if(require.main===module)principal()
