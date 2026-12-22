'use strict'
/* RIP · MESAS — acrescenta "mais um igual a esses": acha no programa a lista de personagens, itens ou fases que já existe,
   aprende o formato das fichas e escreve uma ficha nova no mesmo molde, com nome, números, cores e desenho próprios. */
const fs=require('fs'),p=require('path'),acorn=require('acorn'),V=require('./provas.cjs'),T=require('./texto.cjs'),{norm}=require('./pedido.cjs')
const GRUPO={personagem:/inimig|monst|enem|\bmobs?\b|personag|heroi|heroe|\bhero|charact|\bnpc|\bboss|chefe|criatur|creature|unidad|\bunits?\b|animais|bicho|pokemon|jogador|player/,objeto:/\biten|\bitem|items|produt|product|arma|weapon|objet|object|carta|\bcards?\b|fase|level|nive|power|pocao|potion|decor|movei|loja|shop|upgrade|equip/}
const solta=n=>norm(String(n).replace(/([a-z])([A-Z])/g,'$1 $2').replace(/_/g,' '))
function doJS(s,json){
 const base=json?1:0,ast=json?acorn.parse('('+s.replace(/^\uFEFF/,' ')+')',{ecmaVersion:'latest'}):V.lerJS(s),out=[],f=n=>[n.start-base,n.end-base]
 const ficha=o=>o.properties.filter(q=>q.type==='Property'&&!q.computed).map(q=>{const v=q.value,neg=v.type==='UnaryExpression'&&v.operator==='-'&&v.argument.type==='Literal',t=v.type==='Literal'?(typeof v.value==='string'?'texto':typeof v.value==='number'?'numero':'outro'):neg?'numero':'outro';return {chave:String(q.key.name??q.key.value),faixa:f(v),tipo:t,valor:neg?-v.argument.value:v.value}})
 const olha=(n,nome)=>{if(!n)return
  if(n.type==='ArrayExpression'&&n.elements.length>1&&n.elements.every(x=>x&&x.type==='ObjectExpression'))out.push({nome,forma:'lista',itens:n.elements.map(x=>({faixa:f(x),props:ficha(x)}))})
  if(n.type==='ObjectExpression'&&n.properties.length>1&&n.properties.every(q=>q.type==='Property'&&!q.computed&&q.value.type==='ObjectExpression'&&q.value.properties.length>1))out.push({nome,forma:'mapa',itens:n.properties.map(q=>({faixa:f(q),chaveFaixa:f(q.key),chave:String(q.key.name??q.key.value),props:ficha(q.value)}))})}
 const ver=(n,nome)=>{if(!n||typeof n.type!=='string')return;olha(n,nome)
  if(n.type==='VariableDeclarator'){ver(n.init,n.id.name||'');return}if(n.type==='AssignmentExpression'){ver(n.right,n.left.property?.name||n.left.name||'');return}if(n.type==='Property'||n.type==='PropertyDefinition'){ver(n.value,n.key?.name??n.key?.value??nome);return}
  for(const k in n){if(k==='loc')continue;const v=n[k];if(Array.isArray(v))v.forEach(x=>ver(x,nome));else if(v&&typeof v.type==='string')ver(v,nome)}}
 ver(ast,'');return out
}
async function doPy(s){const y=await V.python();if(!y)return [];const r=await V.rodar(y.exe,[...y.args,'-I','-c',fs.readFileSync(p.join(__dirname,'colecoes.py'),'utf8')],{entrada:s,ms:20000});try{return JSON.parse(r.saida)}catch{return []}}
/* a melhor lista para receber o que foi pedido (ou null) */
async function achar(P,tipo){
 const l=[];for(const [n,s] of P.arquivos){const L=V.lingua(n);if(!['js','json','py'].includes(L)||s.length>600000||/rip[-_]melhorias\/|(^|\/)(package|manifest|tsconfig)[^/]*\.json$|(^|\/)(tests?|testes)\//.test(n))continue
  if(L!=='py'&&!/[\[{]\s*(?:["'\w-]+\s*:\s*)?\{/.test(s))continue
  let c=[];try{c=L==='py'?await doPy(s):doJS(s,L==='json')}catch{continue}
  for(const x of c){const chaves=x.itens.map(i=>i.props.map(q=>q.chave)),com=chaves[0].filter(k=>chaves.every(z=>z.includes(k)));if(com.length<2)continue
   const nm=solta(x.nome||p.basename(n,p.extname(n)));let nota=GRUPO[tipo].test(nm)?10:0;const outro=tipo==='personagem'?'objeto':'personagem';if(!nota&&GRUPO[tipo].test(solta(p.basename(n,p.extname(n))))&&!GRUPO[outro].test(nm))nota=6;if(!nota&&tipo==='personagem'&&com.some(k=>/^(vida|hp|health|ataque|attack|dano|damage)$/i.test(k)))nota=5;if(!nota)continue
   if(com.some(k=>/^(nome|name|titulo|title|label)$/i.test(k)))nota+=3;l.push({...x,arquivo:n,lingua:L,comuns:com,nota:nota+Math.min(2,x.itens.length/4)})}}
 return l.sort((a,b)=>b.nota-a.nota)[0]||null
}
const CH={nome:/^(nome|name|titulo|title|label|rotulo)$/i,desc:/^(desc|descricao|description|texto|text|info|bio|lore)$/i,id:/^(id|key|slug|codigo|code|tipo|type)$/i,vida:/^(vida|vidas?max|hp|maxhp|health|life|pv)$/i,ataque:/^(ataque|atk|attack|dano|damage|forca|power|dmg)$/i,velocidade:/^(velocidade|vel|speed|spd|rapidez)$/i,preco:/^(preco|price|custo|cost|valor|value)$/i,defesa:/^(defesa|def|defense|armadura|armor)$/i,xp:/^(xp|exp|experiencia|pontos|score|recompensa)$/i,tam:/^(tamanho|size|raio|radius|escala|scale|largura|altura|width|height|w|h|r)$/i,cor:/^(cor|color|colour|tint|fill)$/i,emoji:/^(emoji|icone|icon|sprite|img|imagem|image|foto|src)$/i}
/* monta a ficha nova copiando o molde da última e trocando o que é próprio de cada um */
function nova(col,s,item,arte){
 const m=col.itens.at(-1),nome=item.nome,at=item.atributos||{},usados=new Set(col.itens.flatMap(i=>[i.chave,...i.props.filter(q=>CH.id.test(q.chave)).map(q=>q.valor)])),txt=s.slice(...m.faixa),ed=[],info=[],q0=/'/.test(txt)&&!/"/.test(txt)?"'":'"'
 let id=T.slug(nome).replace(/-/g,'_');while(usados.has(id))id+='_2'
 const literal=(v,orig)=>{if(typeof v==='number')return String(v);const q=orig[0]==="'"||orig[0]==='"'||orig[0]==='`'?orig[0]:q0;return q+String(v).replace(/\\/g,'\\\\').split(q).join('\\'+q).replace(/\n/g,'\\n')+q}
 const media=k=>{const v=col.itens.map(i=>i.props.find(q=>q.chave===k)).filter(q=>q&&q.tipo==='numero').map(q=>q.valor);return v.length?{m:v.reduce((a,b)=>a+b,0)/v.length,max:Math.max(...v),int:v.every(Number.isInteger)}:null}
 let imagem=null
 for(const q of m.props){const o=s.slice(...q.faixa);let v
  if(CH.nome.test(q.chave)&&q.tipo==='texto')v=nome
  else if(CH.desc.test(q.chave)&&q.tipo==='texto')v=item.texto.replace(/^\s*(quero|crie|adicione|acrescente|coloque)\s+/i,'').slice(0,140)
  else if(CH.id.test(q.chave)&&q.tipo==='texto'&&new Set(col.itens.map(i=>i.props.find(z=>z.chave===q.chave)?.valor)).size===col.itens.length)v=id
  else if(CH.id.test(q.chave)&&q.tipo==='numero'){const g=media(q.chave);v=g.max+1}
  else if(CH.cor.test(q.chave)&&q.tipo==='texto'&&/^#|^rgb/.test(q.valor))v=arte.cor
  else if(CH.emoji.test(q.chave)&&q.tipo==='texto'&&/\.(png|jpe?g|gif|webp|svg)$/i.test(q.valor)){const dir=p.posix.dirname(q.valor);v=(dir==='.'?'':dir+'/')+T.slug(nome)+'.png';imagem={ref:v,modelo:q.valor}}
  else if(CH.emoji.test(q.chave)&&q.tipo==='texto'&&/^\P{ASCII}{1,6}$/u.test(q.valor))v=EMOJI(item)
  else if(q.tipo==='numero'){const g=media(q.chave),k=Object.keys(CH).find(z=>CH[z].test(q.chave));if(k&&at[k]!=null)v=at[k];else if(k){let f=1;if(at.gigante&&(k==='vida'||k==='tam'))f=2;if(at.chefe&&/vida|ataque|xp/.test(k))f*=2;v=(at.chefe||at.gigante?g.max:g.m)*f;v=g.int?Math.round(v):Math.round(v*100)/100}}
  if(v!==undefined){ed.push({ini:q.faixa[0]-m.faixa[0],fim:q.faixa[1]-m.faixa[0],novo:literal(v,o)});info.push(q.chave+': '+v)}
 }
 if(col.forma==='mapa'){const o=s.slice(...m.chaveFaixa),k=/^["'`]/.test(o)?literal(id,o):/^[A-Za-z_$]\w*$/.test(id)?id:q0+id+q0;ed.push({ini:m.chaveFaixa[0]-m.faixa[0],fim:m.chaveFaixa[1]-m.faixa[0],novo:k})}
 let f=txt;for(const e of ed.sort((a,b)=>b.ini-a.ini))f=f.slice(0,e.ini)+e.novo+f.slice(e.fim)
 const pen=col.itens.at(-2),entre=s.slice(pen.faixa[1],m.faixa[0]),sep=/^[\s,]+$/.test(entre)?entre:',\n'
 return {texto:s.slice(0,m.faixa[1])+sep+f+s.slice(m.faixa[1]),ficha:f,info,imagem,id,molde:m.props.find(q=>CH.nome.test(q.chave))?.valor||m.chave||'a última ficha'}
}
const EMOJI=i=>{const n=norm(i.nome+' '+i.texto),l={dragao:'🐉',mago:'🧙',lobo:'🐺',aranha:'🕷️',cobra:'🐍',fantasma:'👻',morcego:'🦇',robo:'🤖',zumbi:'🧟',vampiro:'🧛',espada:'🗡️',pocao:'🧪',escudo:'🛡️',arco:'🏹',tesouro:'💎',gato:'🐱',urso:'🐻',leao:'🦁',polvo:'🐙',slime:'🟢',esqueleto:'💀',fada:'🧚',rei:'👑',demonio:'😈'};return l[Object.keys(l).find(k=>n.includes(k))]||(i.tipo==='personagem'?'👾':'🎁')}
module.exports={achar,nova,doJS,GRUPO}
