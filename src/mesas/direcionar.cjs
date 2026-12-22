'use strict'
/* RIP · MESA MELHORIAS — direção da pessoa sobre o que JÁ existe, e coisas novas que chegam com arquivo.
   Lê blocos do pedido (separados por linha em branco; o caminho do arquivo vai no fim do bloco) e devolve cartões do plano:
   correcao (muda uma coisa que existe), comodo/objeto3d (modelo 3D anexado) e modo (botão que muda as regras por um tempo). */
const fs=require('fs'),p=require('path'),C=require('./correcoes.cjs'),A=require('./anexo3d.cjs'),AN=require('./analogia.cjs'),ARTE=require('./arte.cjs'),T=require('./texto.cjs'),{norm}=require('./pedido.cjs')
const NOVOS={correcao:'Correção',comodo:'Cômodo novo',objeto3d:'Objeto 3D novo',modo:'Botão de modo'},ESP=t=>Object.hasOwn(NOVOS,t),url=b=>'data:image/png;base64,'+b.toString('base64'),le=f=>{try{return fs.readFileSync(f)}catch{return null}}
/* como a pessoa chama o botão: "desenho da corneta" */
const simbolo=t=>[...norm(t).matchAll(/\b(?:desenho|imagem|icone|formato|botao)\s+d(?:e|a|o|esta|esse|essa)\s+(?:um |uma )?([a-z]{3,})/g)].map(m=>m[1]).join(' ')||'botão'
const SALA=/\b(corredor\w*|sala|comodo\w*|quarto|cenario|ambiente)\b/
function blocos(texto){const l=[];for(const b of String(texto).split(/\n\s*\n/)){const a=C.anexos(b);if(!a.texto&&!a.arquivos.length)continue;if(!a.texto.replace(/[\s,;.]/g,'')&&l.length)l.at(-1).arquivos.push(...a.arquivos);else l.push(a)}return l}
/* o que cada op consegue mudar no mod do Dungeon */
const NO_MONSTRO=new Set(['escala','manter','atributo','divide']),NA_SALA=['encaixe','vela','janela','descanso','teleporte','cura','comida','medir','sentar','semTeto','naoApaga','comodo']
function planoDungeon(texto,spec,pasta){
 const coisas=[...spec.itens.filter(i=>!i.oculto).map(i=>({id:i.id,nome:i.nome,texto:i.descricao,icone:i.icone,item:true})),...(spec.monstros||[]).map(m=>({id:m.id,nome:m.nome,texto:m.descricao,icone:m.icone,grande:!!m.chefe,vivo:true})),...(spec.modos||[]).map(m=>({id:'modo:'+m.id,nome:m.nome,texto:m.descricao||'',icone:m.icone,modo:true}))],out=[],resto=[],soltos=[]
 for(const b of blocos(texto)){
  const m=C.modo(b.texto);let vistos;try{vistos=b.arquivos.map(A.olhar)}catch(e){out.push({tipo:'comodo',chave:'anexo:'+out.length,nome:'Arquivo',texto:b.texto,nao:e.message});continue}
  const img=vistos.find(v=>v.tipo==='imagem'),mods=vistos.filter(v=>v.tipo==='modelo')
  if(m){const tem=coisas.findIndex(c=>c.id==='modo:'+m.id);if(tem>=0)coisas.splice(tem,1);const pv=img&&!/\.zip$/i.test(img.arquivo)&&le(img.arquivo);out.push({tipo:'modo',chave:'modo:'+m.id,nome:m.nome,texto:b.texto,modo:m,arquivo:img?.arquivo,previa:url(pv?A.recortar(pv):ARTE.imagem(ARTE.objeto(m.nome,b.texto),{lado:160})),como:'Botão redondo na lateral do jogo, desde o início: '+C.resumoModo(m)+'. Acaba quando todos os heróis vão embora e tudo volta ao normal.'});coisas.push({id:'modo:'+m.id,nome:m.nome,texto:simbolo(b.texto),modo:true,cartao:out.at(-1)});continue}
  if(mods.length){const ops=C.corrigir(b.texto,[],{nome:''})[0]?.ops||[];for(const v of mods){const sala=SALA.test(norm(b.texto+' '+v.nome));out.push({tipo:sala?'comodo':'objeto3d',chave:'anexo:'+v.slug,nome:v.nome,texto:b.texto,anexo:v,ops,como:(sala?'Cômodo com as paredes do jogo em volta e as portas já no lugar':'Objeto 3D na loja, aba de decoração')+(ops.length?': '+C.descreve(ops):'')+'.'+(v.credito?' '+v.credito:'')})}continue}
  soltos.push(b.texto)
 }
 const livre=soltos.join('\n\n'),cor=livre?C.corrigir(livre,coisas):[]
 for(const {coisa,ops} of cor){if(coisa.modo){const o=ops.find(x=>x.op==='opcoes');if(!o)continue;if(coisa.cartao){coisa.cartao.modo.opcoes=o.valores;coisa.cartao.como=coisa.cartao.como.replace(/: .*? de uma vez/,': '+o.valores.join(' ou ')+' heróis de uma vez, você escolhe')}else out.push({tipo:'correcao',chave:'corr:'+coisa.id,alvo:coisa.id,nome:coisa.nome,texto:livre,ops:[o],como:C.descreve([o]).replace(/^./,x=>x.toUpperCase())+'.'});continue}
  const uteis=coisa.item?ops.filter(o=>o.op!=='reprovar'):ops.filter(o=>NO_MONSTRO.has(o.op)),rep=ops.find(o=>o.op==='reprovar'),alvo=rep&&coisas.find(c=>c.item&&c!==coisa&&norm(c.nome).includes(norm(coisa.nome).replace(/\s*\(.*\)/,''))&&new RegExp('sem '+rep.palavra).test(norm(c.nome)));if(uteis.length)out.push({tipo:'correcao',chave:'corr:'+coisa.id,alvo:coisa.id,nome:coisa.nome,texto:livre,ops:uteis,como:C.descreve(uteis).replace(/^./,x=>x.toUpperCase())+'.'});if(alvo)out.push({tipo:'correcao',chave:'corr:'+alvo.id,alvo:alvo.id,nome:alvo.nome,texto:livre,ops:[{op:'reprovar',palavra:rep.palavra}],como:'Você não gostou desta versão: sai da loja. Quem já colocou no jogo salvo não perde nada.'})}
 for(const o of out)if(o.tipo==='correcao'){const b=le(p.join(pasta,coisas.find(c=>c.id===o.alvo).icone||'-'));if(b)o.previa=url(b)}
 return {itens:out,resto:cor.length?C.novidades(livre):livre}
}
/* muda o pedido do mod: devolve nada, escreve em s (mod.json) e bin (arquivos) */
async function aplicarDungeon(s,i,bin,{prox,nomeLivre,pasta,log}){
 const S=require('../core/sala3d.js'),op=k=>i.ops?.find(o=>o.op===k),cheio=()=>{if(s.itens.length>=20)throw Error('O mod já tem 20 objetos, que é o máximo.')},salaDe=(ops,b={})=>{const r={...b};for(const o of ops){if(['encaixe','vela','janela','descanso','teleporte'].includes(o.op))r[o.op]=true;if(o.op==='cura'||o.op==='comida'){r[o.op]=o.fator;r.descanso=true}if(o.op==='sentar')r.descanso=true}return r}
 if(i.tipo==='modo'){const f='modo-'+i.modo.id+'.png',b=i.arquivo?A.recortar(fs.readFileSync(i.arquivo)):ARTE.imagem(ARTE.objeto(i.modo.nome,i.texto),{lado:128});bin.set(f,b);s.modos=(s.modos||[]).filter(m=>m.id!==i.modo.id);s.modos.push({...i.modo,nome:i.nome,icone:f,descricao:simbolo(i.texto)});return i.nome}
 if(i.tipo==='comodo'||i.tipo==='objeto3d'){cheio()
  let slug=i.anexo.slug;while(s.itens.some(x=>x.modelo===slug))slug+='_2';const loc=new Map(),J=await A.converter({...i.anexo,slug},loc,log),nome=nomeLivre(i.nome),preco=op('preco')?.valor??s.itens.filter(x=>x.visual==='sala'&&x.preco>0).at(-1)?.preco??50,tx=n=>loc.get('modelos/'+n);let desc,extra,ver=J
  if(i.tipo==='comodo'){const q=S.preparar(J,slug,{teleporte:!!op('teleporte')}),n=q.anatomia.portas.length;ver=q.modelo;desc=nome+(q.anatomia.corredor?', para acoplar um no outro. ':'. ')+n+(n===1?' porta já no lugar':' portas já no lugar')+(op('teleporte')?': quem entra por uma sai por outra, menos onde você puser uma porta do jogo.':', que você pode trocar mas não apagar.');extra={visual:'sala',categoria:'Room',base:{tipo:'Room'},sala:salaDe(i.ops)}}
  else{desc=nome+'. Trazido pelo RIP do arquivo '+p.basename(i.anexo.arquivo)+'.';extra={visual:'modelo3d',categoria:'Decoration',base:{tipo:'GridObject'},tamanho:[1,1]}}
  for(const [n,b] of loc)bin.set(n,b);bin.set(slug+'.png',A.icone(ver,tx));s.itens.push({id:prox(910001),nome,descricao:(desc+(i.anexo.credito?' '+i.anexo.credito:'')).replace(/["\\\n]/g,' '),preco,icone:slug+'.png',modelo:slug,...extra});return nome}
 if(String(i.alvo).startsWith('modo:')){const m=(s.modos||[]).find(x=>'modo:'+x.id===i.alvo);if(!m)throw Error('Não achei o botão '+i.nome+'.');m.opcoes=op('opcoes').valores;return m.nome}
 const mo=(s.monstros||[]).find(m=>m.id===i.alvo),it=s.itens.find(x=>x.id===i.alvo)
 if(mo){const e=op('escala');if(e){mo.escala=Math.round(Math.min(10,Math.max(.1,(mo.escala||1)*e.fator))*100)/100;mo.descricao=mo.descricao.replace(/\b\d+(?:[.,]\d+)?×\s*maior/,x=>String((mo.gigante?2:1)*mo.escala).replace('.',',')+'× maior')}for(const o of i.ops)if(o.op==='atributo'&&o.valor>=1&&['vida','ataque'].includes(o.qual))mo[o.qual]=Math.round(o.valor);if(op('divide')){mo.divide=op('divide').vezes;if(!/se divide/.test(mo.descricao))mo.descricao=mo.descricao.replace(/\s*$/,' Ao morrer se divide em dois menores, '+mo.divide+' vidas, e cada uma vale mais XP e ouro.')}return mo.nome}
 if(!it)throw Error('Não achei '+i.nome+' no mod.');if(op('reprovar')){it.oculto=true;return null}
 let a=it;if(it.visual!=='sala'&&op('comodo')){if(!it.modelo)throw Error(it.nome+' não tem modelo 3D para virar cômodo.');cheio();/* número novo: o jogo salvo que já tem o cenário antigo continua abrindo */it.oculto=true;a={id:prox(910001),nome:it.nome,descricao:'',preco:it.preco,icone:it.icone,visual:'sala',modelo:it.modelo,categoria:'Room',base:{tipo:'Room'},sala:{}};s.itens.push(a)}
 if(a.visual==='sala'){a.sala=salaDe(i.ops,a.sala);const r=a.sala,l=op('sentar')?.lugares;if(a!==it||i.ops.some(o=>NA_SALA.includes(o.op)))a.descricao=((r.descanso?'Sala de descanso'+(l?' com '+l+' lugares':'')+'. '+(r.cura?'Recupera '+r.cura+'× mais que o acampamento'+(r.comida?' e tem '+r.comida+'× mais comida. ':'. '):''):'Cômodo pronto. ')+(r.encaixe?'Encoste a porta numa parede: ela abre a passagem. ':'')+'Aperte R para girar.').trim()}
 else if(op('cobrir')&&a.visual!=='carta-porta')Object.assign(a,{visual:'carta-porta',categoria:'Door',base:{tipo:'Door',excluirSeVerdadeiro:['isEntranceDoor']}})
 if(a.visual==='carta-porta'&&op('cobrir'))a.descricao='A porta normal do jogo com '+(a.nome.replace(/^Porta (do|da|de) /i,'a carta $1 '))+' cobrindo os dois lados.'+(op('preco')?.valor===0?' Decorativa e grátis.':'')
 if(op('preco'))a.preco=Math.round(op('preco').valor);if(op('escala')&&a.visual==='modelo3d')a.tamanho=(a.tamanho||[1,1]).map(n=>Math.max(1,Math.min(12,Math.round(n*op('escala').fator))));return a.nome
}
/* ---------- programas com lista no código, e mascotes que esta mesa já pôs ---------- */
const CAMPO={escala:/^(tamanho|size|raio|radius|escala|scale|largura|altura|width|height|w|h|r)$/i,preco:/^(preco|price|custo|cost)$/i,vida:/^(vida|vidas?max|hp|maxhp|health|life|pv)$/i,ataque:/^(ataque|atk|attack|dano|damage|forca|power|dmg)$/i,velocidade:/^(velocidade|vel|speed|spd|rapidez)$/i,defesa:/^(defesa|def|defense|armadura|armor)$/i}
async function coisasDe(P){
 const l=[],v=new Set();for(const tipo of ['personagem','objeto']){const c=await AN.achar(P,tipo);if(!c||v.has(c.arquivo+c.nome))continue;v.add(c.arquivo+c.nome);c.itens.forEach((x,k)=>{const n=x.props.find(q=>/^(nome|name|titulo|title|label)$/i.test(q.chave))?.valor||x.chave;if(typeof n==='string')l.push({id:c.arquivo+'#'+c.nome+'#'+k,nome:n,texto:x.props.filter(q=>/^desc/i.test(q.chave)).map(q=>q.valor).join(' '),arquivo:c.arquivo,tipo,k,props:x.props})})}
 for(const [f,s] of P.arquivos){const m=/rip-melhorias\/[^/]+\.js$/.test(f)&&/const NOME=("(?:[^"\\]|\\.)*"),IMAGEM=/.exec(s);if(m)l.push({id:f,nome:JSON.parse(m[1]),texto:'',arquivo:f,mascote:true})}
 return l
}
const muda=(o,v)=>{const n=o.fator?v*o.fator:o.valor;return Number.isInteger(v)&&(o.valor===undefined||Number.isInteger(o.valor))?Math.round(n):Math.round(n*100)/100},qual=o=>o.op==='atributo'?o.qual:o.op
function edicoes(c,s,ops){const e=[];for(const o of ops){if(c.mascote){const re=o.op==='escala'?/i\.width=(\d+)/:qual(o)==='velocidade'?/lado\*(\d+)\*d/:null,m=re&&re.exec(s);if(m){const i=m.index+m[0].indexOf(m[1]);e.push({ini:i,fim:i+m[1].length,de:+m[1],para:muda(o,+m[1]),campo:o.op==='escala'?'largura':'velocidade'})}continue}const re=CAMPO[qual(o)];if(re)for(const q of c.props)if(re.test(q.chave)&&q.tipo==='numero')e.push({ini:q.faixa[0],fim:q.faixa[1],de:q.valor,para:muda(o,q.valor),campo:q.chave})}return e}
async function planoLista(texto,P){
 const out=[],soltos=[];for(const b of blocos(texto)){if(b.arquivos.length)out.push({tipo:'objeto3d',chave:'anexo:'+out.length,nome:p.basename(b.arquivos[0]).slice(0,32),texto:b.texto,nao:'Arquivo anexado ainda só entra no mod de jogo Unity. Neste programa eu desenho a novidade a partir do texto.'});if(b.texto)soltos.push(b.texto)}
 const livre=soltos.join('\n\n'),cs=livre?await coisasDe(P):[],cor=cs.length?C.corrigir(livre,cs):[]
 for(const {coisa,ops} of cor){const e=edicoes(coisa,P.arquivos.get(coisa.arquivo),ops);if(!e.length&&ops.every(o=>o.op==='manter'))continue;out.push({tipo:'correcao',chave:'corr:'+coisa.id,alvo:coisa.id,nome:coisa.nome,texto:livre,ops,...(e.length?{como:'Em '+coisa.arquivo+': '+e.map(x=>x.campo+' de '+x.de+' para '+x.para).join(', ')+'.'}:{nao:'A ficha de '+coisa.nome+' não tem um número para isso ('+C.descreve(ops)+').'})})}
 return {itens:out,resto:cor.length||out.length&&!livre?C.novidades(livre):livre}
}
/* escreve a correção e devolve a prova: o número novo tem de estar no arquivo final */
async function aplicarLista(Q,i,grava,log){const c=(await coisasDe(Q)).find(x=>x.id===i.alvo);if(!c)throw Error('Não achei '+i.nome+' no código.');const s=Q.arquivos.get(c.arquivo),e=edicoes(c,s,i.ops).sort((a,b)=>b.ini-a.ini);let t=s;for(const x of e)t=t.slice(0,x.ini)+x.para+t.slice(x.fim);grava(c.arquivo,t);log('  ✎ '+c.arquivo+': '+i.nome+' · '+e.map(x=>x.campo+' '+x.de+' → '+x.para).join(', ')+'\n')
 return async R=>{const d=(await coisasDe(R)).find(x=>x.id===i.alvo),ok=!!d&&e.every(x=>edicoes(d,R.arquivos.get(d.arquivo),i.ops).some(y=>y.campo===x.campo&&y.de===x.para));return {nome:i.nome+': '+e.map(x=>x.campo+' '+x.de+' → '+x.para).join(', '),ok}}}
module.exports={planoDungeon,aplicarDungeon,planoLista,aplicarLista,NOVOS,ESP,blocos}
