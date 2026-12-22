'use strict'
/* RIP · MESAS — gera CONSERTOS possíveis para cada erro. Nenhum é aplicado às cegas: quem chama testa cada um
   numa cópia em memória e a rede (aprendiz.cjs) ordena os que passam pelo que já funcionou em outros programas. */
const T=require('./texto.cjs'),p=require('path')
const PALAVRAS={js:'function return const let var class extends import export default async await while switch case break continue throw catch finally typeof instanceof new delete this null true false else for if of in'.split(' '),
 py:'def class return import from while for if elif else try except finally with as lambda yield raise pass break continue global nonlocal async await and or not in is None True False'.split(' '),
 cs:'public private protected internal static void class namespace using return foreach while for if else switch case break continue new string int bool double float var null true false throw try catch finally override virtual abstract readonly const this base'.split(' '),json:['true','false','null'],css:[]}
const INSERE={js:[')','}',']',';',',','(','{','[',':','})','});','"',"'",'`','+','.','=','=>'],json:[',','}',']','"',':','{','['],css:['}','{',';',':','"',"'",')'],py:[':',')',']','}','"',"'",',','(','[','{','=','.','"""'],cs:[';',')','}','(','{',',',']','"','[','});','.','=']}
const TROCA={js:{',':[';',':'],';':[',',''],':':['=',','],')':['}',']','})'],'}':[')',']'],']':[')','}'],'(':['{'],'{':['('],"'":['"','`'],'"':["'"]},json:{';':[','],"'":['"'],'=':[':'],',':[':'],'}':[']'],']':['}']},css:{'=':[':'],',':[';'],')':['}'],':':[';']},py:{';':[':'],'=':['=='],'{':['('],')':['):',']','}'],']':[')'],'}':[')'],',':[':'],'.':[',']},cs:{',':[';'],':':[';'],')':['}',');'],'}':[')'],'.':[',']}}
const aplicar=(s,c)=>{let r=s;for(const e of [...c.edicoes].sort((a,b)=>b.ini-a.ini))r=r.slice(0,e.ini)+e.novo+r.slice(e.fim);return r}
const um=(ini,fim,novo,estrategia,nota)=>({edicoes:[{ini,fim,novo}],estrategia,nota})
const recuo=l=>/^[ \t]*/.exec(l)[0]
/* blocos cujo fechamento não está na mesma coluna do começo: é onde costuma faltar (ou sobrar) uma chave */
function aberturasSuspeitas(s){
 const fs=T.fichas(s),ini=T.inicios(s),linha=i=>{let a=0,b=ini.length-1;while(a<b){const m=(a+b+1)>>1;if(ini[m]<=i)a=m;else b=m-1}return a},ls=s.split('\n'),pil=[],out=[]
 for(const f of fs){if('{(['.includes(f.v))pil.push(f);else if('})]'.includes(f.v)){const a=pil.pop();if(a){const la=linha(a.i),lb=linha(f.i);if(la!==lb&&recuo(ls[la]).length!==recuo(ls[lb]).length)out.push({a,la})}}}
 for(const a of pil)out.push({a,la:linha(a.i)})
 return {lista:out.sort((x,y)=>y.a.i-x.a.i),ls,ini}
}
function deSintaxe(L,s,e){
 const out=[],vistos=new Set(),add=c=>{const k=c.edicoes.map(x=>x.ini+','+x.fim+','+x.novo).join('|');if(!vistos.has(k)&&out.length<900){vistos.add(k);out.push(c)}}
 const pos=Math.min(e.pos,s.length),fs=T.fichas(s,L==='py').filter(x=>x.t!=='\\n');let k=fs.findIndex(x=>x.f>pos);if(k<0)k=fs.length
 const ls=s.split('\n'),ini=T.inicios(s),li=T.linhaDe(s,pos)-1,col=L==='py'?Math.max(0,li-3):Math.max(0,li-2)
 const nl=/\r\n/.test(s)?'\r\n':'\n',fimLinha=i=>{let f=(ini[i+1]??s.length+1)-1;if(s[f-1]==='\r')f--;while(f>ini[i]&&/[ \t]/.test(s[f-1]))f--;return f}
 // 1) palavra-chave escrita errado
 for(let i=Math.max(0,k-6);i<Math.min(fs.length,k+3);i++)if(fs[i].t==='ID'&&fs[i].v.length>2)for(const q of T.parecidos(fs[i].v,PALAVRAS[L]||[],2))if(q.d<=1.2||fs[i].v.length>=6)add(um(fs[i].i,fs[i].f,q.nome,'palavra','"'+fs[i].v+'" vira "'+q.nome+'"'))
 // 2) aspas sem fim: fecha antes de cada ponto provável da mesma linha
 for(const l of new Set([li,li-1,L==='css'?li:li-2]))if(l>=0&&ls[l]!=null){
  const t=ls[l].replace(/\r$/,''),b=ini[l]
  for(const q of L==='json'?['"']:L==='js'?['"',"'",'`']:['"',"'"]){let n=0;for(let i=0;i<t.length;i++)if(t[i]===q&&t[i-1]!=='\\')n++
   if(n%2){for(let i=0;i<=t.length;i++)if(i===t.length||/[),;\]}:>+\s(]/.test(t[i])){add(um(b+i,b+i,q,'aspas','fechei a aspa '+q));}for(let i=0;i<t.length;i++)if(t[i]===q)add(um(b+i,b+i+1,'','aspas-sobra','tirei a aspa sobrando'))
    for(const o of ['"',"'",'`'])if(o!==q)for(let i=0;i<t.length;i++)if(t[i]===o)add(um(b+i,b+i+1,q,'aspas-troca','as aspas não combinavam'))}
  }
 }
 // 3) inserir símbolo perto do erro
 for(let i=Math.max(-1,k-9);i<Math.min(fs.length,k+2);i++){const at=i<0?0:fs[i].f;for(const y of INSERE[L]||[])add(um(at,at,y,'inserir','coloquei "'+y+'"'))}
 for(let l=Math.max(0,li-3);l<=Math.min(li+1,ls.length-1);l++)for(const y of INSERE[L]||[])if(ls[l].trim())add(um(fimLinha(l),fimLinha(l),y,'inserir','coloquei "'+y+'" no fim da linha'))
 // 4) tirar ou trocar símbolo
 for(let i=Math.max(0,k-5);i<Math.min(fs.length,k+2);i++){
  add(um(fs[i].i,fs[i].f,'','remover','tirei "'+fs[i].v.slice(0,20)+'"'))
  for(const y of TROCA[L]?.[fs[i].v]||[])add(um(fs[i].i,fs[i].f,y,'trocar','"'+fs[i].v+'" vira "'+(y||'nada')+'"'))
 }
 if(fs[k]&&fs[k-1]&&/^(let|const|var)$/.test(fs[k-1].v)&&/already been declared/.test(e.msg))add(um(fs[k-1].i,fs[k].i,'','redeclarado','"'+fs[k].v+'" já existia: tirei a segunda declaração'))
 // 5) bloco que nunca fecha: o recuo das linhas mostra onde ele deveria acabar
 if(L==='js'||L==='css'||L==='cs'||L==='json'){
  const S=aberturasSuspeitas(s)
  if(e.abre!=null)S.lista.unshift({a:{i:e.abre,v:'{'},la:T.linhaDe(s,e.abre)-1})
  for(const {a,la} of S.lista.slice(0,14)){
   const r=recuo(S.ls[la]),fe={'{':'}','(':')','[':']'}[a.v]
   for(let l=la+1;l<=S.ls.length;l++){
    const t=S.ls[l];if(t!=null&&(!t.trim()||recuo(t).length>r.length))continue
    const em=t==null?s.length:S.ini[l],base=(t==null&&!s.endsWith('\n')?nl:'')+r
    for(const y of a.v==='{'?(L==='js'?['}','})','});','},','};']:L==='json'?['}','},']:L==='cs'?['}','};','});']:['}']):[fe,fe+';',fe+','])add(um(em,em,base+y+nl,'fechar-bloco','fechei o bloco que começa na linha '+(la+1)))
    if(t!=null&&/^[ \t]*[})\]]/.test(t)&&recuo(t).length===r.length){const c=em+recuo(t).length;add(um(c,c,fe,'fechar-bloco','fechei o bloco da linha '+(la+1)))}
    break
   }
  }
  // chave sobrando
  if(e.pos!=null){let n=0;for(let l=li;l>=0&&n<6;l--)if(/^\s*[})\];,]+\s*$/.test(ls[l].replace(/\r$/,''))){n++;add(um(ini[l],Math.min(s.length,ini[l+1]??s.length),'','remover-linha','tirei a linha '+(l+1)+', que só tinha "'+ls[l].trim()+'"'))}}
 }
 if(L==='json'){
  const t2=s.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/[^\n]*$/gm,'').replace(/,(\s*[}\]])/g,'$1')
  if(t2!==s)add(um(0,s.length,t2,'json-limpar','tirei comentários e vírgulas sobrando'))
  const t3=t2.replace(/'([^'\\\n"]*)'/g,'"$1"').replace(/([{,]\s*)([A-Za-z_]\w*)\s*:/g,'$1"$2":')
  if(t3!==t2)add(um(0,s.length,t3,'json-aspas','coloquei aspas duplas nos nomes e textos'))
 }
 if(L==='py'){
  const l=ls[li]??'',ant=(()=>{for(let i=li-1;i>=0;i--)if(ls[i].trim())return i;return -1})(),ra=ant<0?'':recuo(ls[ant]),abre=ant>=0&&/:\s*(#.*)?$/.test(ls[ant])
  const alvos=new Set([ra,ra.slice(0,-4),ra+'    ',ra.slice(0,-8)]);if(abre){alvos.clear();alvos.add(ra+(/\t/.test(ra)?'\t':'    '))}
  for(const r of alvos){add(um(ini[li],ini[li]+recuo(l).length,r,'recuo','acertei o recuo da linha '+(li+1)));if(ant>=0&&r!==ra)add(um(ini[ant],ini[ant]+ra.length,recuo(l),'recuo','acertei o recuo da linha '+(ant+1)))}
  for(let i=li-1;i>=0&&i>li-6;i--)if(ls[i].trim())add(um(ini[i],ini[i]+recuo(ls[i]).length,recuo(ls[Math.max(0,i-1)]),'recuo','acertei o recuo da linha '+(i+1)))
  if(/\t/.test(s))add(um(0,s.length,s.replace(/^[ \t]+/gm,x=>x.replace(/\t/g,'    ')),'tabs','troquei tabulações por espaços'))
  for(let i=col;i<=li;i++){const m=/^(\s*)print\s+([^(=].*?)\s*$/.exec((ls[i]||'').replace(/\r$/,''));if(m)add(um(ini[i],ini[i]+m[0].length,m[1]+'print('+m[2]+')','print3','print precisa de parênteses'))
   const x=/^(\s*except\s+[\w.]+)\s*,\s*(\w+)\s*:/.exec(ls[i]||'');if(x)add(um(ini[i],ini[i]+x[0].length,x[1]+' as '+x[2]+':','except3','except usa "as"'))
   if(/^\s*(if|elif|else|for|while|def|class|try|except|finally|with|async def)\b/.test(ls[i]||'')&&!/:\s*(#.*)?$/.test(ls[i]))add(um(fimLinha(i),fimLinha(i),':','dois-pontos','faltavam os dois-pontos'))}
  if(abre)add(um(ini[li],ini[li],ra+'    pass\n','pass','o bloco estava vazio'))
 }
 return out
}
const STD=new Set('os sys re json math random time datetime threading subprocess shutil pathlib collections itertools functools csv sqlite3 socket urllib logging copy string struct hashlib base64 tempfile glob queue uuid traceback argparse statistics decimal enum typing dataclasses contextlib asyncio platform ctypes webbrowser io zipfile configparser operator textwrap heapq bisect calendar locale signal inspect html'.split(' '))
const NODE={fs:"require('fs')",path:"require('path')",os:"require('os')",http:"require('http')",https:"require('https')",crypto:"require('crypto')",child_process:"require('child_process')",util:"require('util')",url:"require('url')",assert:"require('assert')",readline:"require('readline')",zlib:"require('zlib')"}
const USING={List:'System.Collections.Generic',Dictionary:'System.Collections.Generic',HashSet:'System.Collections.Generic',Queue:'System.Collections.Generic',Stack:'System.Collections.Generic',File:'System.IO',Path:'System.IO',Directory:'System.IO',StreamReader:'System.IO',StreamWriter:'System.IO',Task:'System.Threading.Tasks',Thread:'System.Threading',Process:'System.Diagnostics',Stopwatch:'System.Diagnostics',StringBuilder:'System.Text',Encoding:'System.Text',Regex:'System.Text.RegularExpressions',Form:'System.Windows.Forms',Button:'System.Windows.Forms',MessageBox:'System.Windows.Forms',TextBox:'System.Windows.Forms',Label:'System.Windows.Forms',Color:'System.Drawing',Point:'System.Drawing',Size:'System.Drawing',Font:'System.Drawing',Bitmap:'System.Drawing',Console:'System',Math:'System',DateTime:'System',Random:'System',Exception:'System',Convert:'System',Environment:'System'}
/* consertos para um erro já classificado; P = projeto em memória */
function gerar(e,P){
 const s=P.arquivos.get(e.arquivo);if(s==null)return []
 const f=c=>({...c,arquivo:e.arquivo})
 if(e.tipo==='sintaxe'){
  if(e.bloco!=null){const fim=s.indexOf('</script',e.bloco),t=s.slice(e.bloco,fim<0?s.length:fim);return deSintaxe('js',t,{...e,pos:e.pos-e.bloco}).map(c=>f({...c,edicoes:c.edicoes.map(x=>({...x,ini:x.ini+e.bloco,fim:x.fim+e.bloco}))}))}
  return deSintaxe(e.lingua,s,e).map(f)
 }
 const out=[]
 if(['nome','membro','id','modulo'].includes(e.tipo)){
  let pos=e.pos;if(s.slice(pos,pos+e.nome.length)!==e.nome){pos=s.indexOf(e.nome,Math.max(0,T.posDe(s,e.linha)));if(pos<0)return []}
  for(const q of (e.perto||[]).slice(0,4))out.push(f({...um(pos,pos+e.nome.length,q.nome,'nome-parecido','"'+e.nome+'" vira "'+q.nome+'"'),d:q.d,novoNome:q.nome}))
  if(e.tipo==='nome'&&e.lingua==='py'&&STD.has(e.nome)){const m=/^(?:#[^\n]*\n|\s*\n|(?:'''[\s\S]*?'''|"""[\s\S]*?""")\s*\n|from __future__[^\n]*\n)*/.exec(s)[0].length;out.push(f(um(m,m,'import '+e.nome+(/\r\n/.test(s)?'\r\n':'\n'),'importar','faltava importar "'+e.nome+'"')))}
  if(e.tipo==='nome'&&e.lingua==='js'&&NODE[e.nome]&&/\.(c?js)$/.test(e.arquivo)&&/require\(|module\.exports/.test(s)){const m=/^(?:#![^\n]*\n)?(?:\s*['"]use strict['"];?[^\n]*\n)?/.exec(s)[0].length;out.push(f(um(m,m,'const '+e.nome+' = '+NODE[e.nome]+';\n','importar','faltava carregar "'+e.nome+'"')))}
 }
 if(e.tipo==='using'&&USING[e.nome])out.push(f(um(0,0,'using '+USING[e.nome]+';'+(/\r\n/.test(s)?'\r\n':'\n'),'importar','faltava "using '+USING[e.nome]+'"')))
 if(e.tipo==='constante')out.push(f(um(e.pos,e.pos+5,'let','const-let','"'+e.nome+'" muda de valor, então virou let')))
 if(e.tipo==='arquivo'){
  const dir=p.posix.dirname(e.arquivo),base=p.posix.basename(e.alvo).toLowerCase(),ext=p.posix.extname(base),lista=[...P.todos].filter(n=>p.posix.extname(n).toLowerCase()===ext)
  const rel=n=>{let r=p.posix.relative(dir==='.'?'':dir,n);return r}
  for(const n of lista.filter(n=>p.posix.basename(n).toLowerCase()===base).slice(0,3))out.push(f({...um(e.pos,e.pos+e.tam,rel(n),'arquivo-movido','o arquivo está em '+n),d:0,novoNome:n}))
  for(const q of T.parecidos(p.posix.basename(e.alvo,p.posix.extname(e.alvo)),lista.map(n=>p.posix.basename(n,p.posix.extname(n))),3))for(const n of lista.filter(n=>p.posix.basename(n,p.posix.extname(n))===q.nome).slice(0,2))out.push(f({...um(e.pos,e.pos+e.tam,rel(n),'arquivo-parecido','"'+e.nome+'" vira "'+rel(n)+'"'),d:q.d,novoNome:n}))
 }
 if(e.tipo==='script-cedo')for(const c of e.consertos||[])out.push(f(c))
 return out
}
module.exports={gerar,deSintaxe,aplicar,aberturasSuspeitas,um,PALAVRAS,STD,USING}
