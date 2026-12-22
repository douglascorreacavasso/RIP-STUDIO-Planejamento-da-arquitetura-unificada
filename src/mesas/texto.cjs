'use strict'
/* RIP · MESAS — utilidades de texto e código, sem Electron: distância entre nomes, fichas (tokens), posições. */
function distancia(a,b,max=3){
 if(a===b)return 0
 if(Math.abs(a.length-b.length)>max)return max+1
 let p2=null,p1=Array.from({length:b.length+1},(_,i)=>i)
 for(let i=1;i<=a.length;i++){
  const l=[i];let menor=i
  for(let j=1;j<=b.length;j++){
   let v=Math.min(p1[j]+1,l[j-1]+1,p1[j-1]+(a[i-1]===b[j-1]?0:1))
   if(p2&&i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])v=Math.min(v,p2[j-2]+1)
   l.push(v);if(v<menor)menor=v
  }
  if(menor>max)return max+1
  p2=p1;p1=l
 }
 return p1[b.length]
}
const limite=n=>n<4?1:n<8?2:3
/* nomes conhecidos mais parecidos com "nome", do mais perto ao mais longe */
function parecidos(nome,nomes,max=4){
 const lim=limite(nome.length),b=nome.toLowerCase(),out=[]
 for(const n of nomes){
  if(n===nome||Math.abs(n.length-nome.length)>lim)continue
  const d=n.toLowerCase()===b?.5:distancia(nome,n,lim)
  if(d<=lim&&d<n.length/2)out.push({nome:n,d:d-(n[0]===nome[0]?.2:0)})
 }
 return out.sort((x,y)=>x.d-y.d||x.nome.length-y.nome.length).slice(0,max)
}
const inicios=s=>{const o=[0];for(let i=0;i<s.length;i++)if(s[i]==='\n')o.push(i+1);return o}
const posDe=(s,linha,col=0)=>{const o=inicios(s);return Math.min(s.length,(o[Math.max(0,Math.min(linha-1,o.length-1))]||0)+col)}
const linhaDe=(s,pos)=>{let n=1;for(let i=0;i<pos&&i<s.length;i++)if(s[i]==='\n')n++;return n}
const CHAVES=new Set('if else for while do return function class const let var new def import from in of and or not is try catch except finally switch case break continue with as lambda using namespace public private static void int string bool foreach throw async await yield pass elif None True False null true false this self'.split(' '))
/* fichas simples que servem para JS, C#, Python e CSS; não param em código quebrado */
function fichas(s,py=false){
 const re=py?/(#[^\n]*)|("""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|([A-Za-z_À-ÿ$][\w$À-ÿ]*)|(\d[\w.]*)|(\n)|([^\s\w])/g
  :/(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(`(?:\\[\s\S]|[^`\\])*`|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|([A-Za-z_À-ÿ$][\w$À-ÿ]*)|(\d[\w.]*)|(\n)|([^\s\w])/g
 const out=[];let m
 while((m=re.exec(s))){
  if(m[1])continue
  const v=m[0],t=m[2]?'TXT':m[3]?(CHAVES.has(v)?v:'ID'):m[4]?'NUM':m[5]?'\\n':v
  out.push({v,t,i:m.index,f:m.index+v.length})
 }
 return out
}
/* modelo de pares e trios de fichas: aprende como o PRÓPRIO programa escreve e diz se um conserto "soa" natural */
function modeloDeLinguagem(textos,py=false){
 const u=new Map(),bi=new Map(),tri=new Map(),inc=(m,k)=>m.set(k,(m.get(k)||0)+1);let n=0
 for(const s of textos){const f=fichas(s,py).filter(x=>x.t!=='\\n');let a='^',b='^';for(const x of f){inc(u,x.t);inc(bi,b+' '+x.t);inc(tri,a+' '+b+' '+x.t);a=b;b=x.t;n++}}
 const V=u.size+1
 return {n,p(a,b,c){const t=tri.get(a+' '+b+' '+c)||0,ab=bi.get(a+' '+b)||0,bc=bi.get(b+' '+c)||0,cb=u.get(b)||0;return Math.log(.55*(t/(ab+1e-9)||0)+.35*(bc/(cb+1e-9)||0)+.1*(((u.get(c)||0)+1)/(n+V)))},
  trecho(s,pos,raio=5){const f=fichas(s,py).filter(x=>x.t!=='\\n');let k=f.findIndex(x=>x.i>=pos);if(k<0)k=f.length;let r=0;for(let i=Math.max(0,k-raio);i<Math.min(f.length,k+raio);i++)r+=this.p(f[i-2]?.t||'^',f[i-1]?.t||'^',f[i].t);return r}}
}
/* quanto a indentação discorda da profundidade das chaves (0 = tudo combina) */
function desalinho(s){
 const ls=s.split('\n'),fs=fichas(s);let k=0,prof=0,erro=0,un=0
 const ind=ls.map(l=>{const m=/^[ \t]*/.exec(l)[0];return m.replace(/\t/g,'    ').length})
 const dif=[];for(let i=1;i<ind.length;i++)if(ls[i].trim()&&ls[i-1].trim()&&ind[i]>ind[i-1])dif.push(ind[i]-ind[i-1])
 dif.sort((a,b)=>a-b);un=dif[dif.length>>1]||2
 let pos=0
 for(let i=0;i<ls.length;i++){
  const fim=pos+ls[i].length,primeiro=fs[k]&&fs[k].i<=fim?fs[k].v:''
  if(ls[i].trim()&&primeiro){const alvo=prof-(/^[}\])]/.test(primeiro)?1:0);erro+=Math.min(3,Math.abs(Math.round(ind[i]/un)-alvo))}
  while(k<fs.length&&fs[k].i<=fim){const v=fs[k].v;if(v==='{'||v==='('||v==='[')prof++;else if(v==='}'||v===')'||v===']')prof--;k++}
  pos=fim+1
 }
 return erro+Math.abs(prof)*3
}
const slug=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40)||'item'
module.exports={distancia,parecidos,posDe,linhaDe,inicios,fichas,modeloDeLinguagem,desalinho,slug}
