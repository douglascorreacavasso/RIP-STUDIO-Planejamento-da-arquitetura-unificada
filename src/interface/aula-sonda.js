/* RIP · Aula ao vivo — sonda que roda DENTRO do site estudado (injetada pelo RIP, nunca gravada no projeto).
   Vê o site funcionando: classes que mudam, animações CSS que começam, transições, laços de requestAnimationFrame
   e timers (com arquivo:linha:coluna de onde vieram). Deixa congelar, mudar a velocidade, voltar o quadro,
   apontar um elemento e editar a animação ao vivo. Fala com o RIP só por postMessage. */
(function(){
'use strict';
if(window.__ripSonda)return;window.__ripSonda=true;
const pai=window.parent;const manda=m=>{try{pai.postMessage(Object.assign({rip:'aula'},m),'*')}catch(e){}};
const raiz=location.origin+'/';
/* ---------- relógio virtual: pausa e velocidade valem também para animações feitas em JS ---------- */
const realNow=performance.now.bind(performance),realRAF=window.requestAnimationFrame.bind(window),realCAF=window.cancelAnimationFrame.bind(window);
const realST=window.setTimeout.bind(window),realSI=window.setInterval.bind(window);
let vel=1,pausado=false,base=realNow(),virt=base;
const agora=()=>pausado?virt:virt+(realNow()-base)*vel;
function ajustar(){virt=agora();base=realNow()}
performance.now=agora;
/* de onde veio a chamada (arquivo do projeto, linha, coluna) */
const reOrigem=new RegExp('(?:at\\s+(?:(.*?)\\s+\\()?)?('+location.origin.replace(/[.*+?^${}()|[\]\\\/]/g,'\\$&')+'/[^)\\s]+?):(\\d+):(\\d+)');
function origem(){const s=(new Error().stack||'').split('\n').slice(2);for(const l of s){const m=l.match(reOrigem);if(m&&!/__rip\//.test(m[2])){return {funcao:(m[1]||'').replace(/^Object\.|^HTMLButtonElement\./,'')||'(anônima)',arquivo:decodeURIComponent(m[2].replace(raiz,'').split('?')[0]),linha:+m[3],coluna:+m[4]}}}return null}
const lacos=new Map();let filaPausa=[];
window.requestAnimationFrame=function(fn){const o=origem();if(o){const k=o.arquivo+':'+o.linha+':'+o.coluna;const l=lacos.get(k)||{...o,quadros:0,desde:Date.now()};l.quadros++;l.ultimo=Date.now();if(!lacos.has(k)){lacos.set(k,l);evento({tipo:'laco',texto:'Animação em JS (requestAnimationFrame) começou em '+o.arquivo+' L'+o.linha+' · função '+o.funcao,origem:o})}}
 return realRAF(t=>{if(pausado){filaPausa.push(fn);return}fn(agora())})};
window.cancelAnimationFrame=realCAF;
window.setTimeout=function(fn,ms,...a){const o=origem();const d=Math.max(0,(+ms||0)/vel);if(o&&typeof fn==='function'&&ms>=100)evento({tipo:'timer',texto:'Espera de '+ms+' ms marcada em '+o.arquivo+' L'+o.linha+' ('+o.funcao+')',origem:o,ms});
 return realST(function w(){if(pausado){realST(w,60);return}typeof fn==='function'?fn(...a):0},d)};
window.setInterval=function(fn,ms,...a){const o=origem();if(o&&ms>=100)evento({tipo:'timer',texto:'Repetição a cada '+ms+' ms em '+o.arquivo+' L'+o.linha,origem:o,ms});return realSI(function(){if(!pausado&&typeof fn==='function')fn(...a)},Math.max(4,(+ms||0)/vel))};
function todasAnimacoes(){try{return document.getAnimations()}catch(e){return []}}
function aplicarTempo(){for(const a of todasAnimacoes()){try{a.playbackRate=vel;if(pausado){if(a.playState==='running')a.pause()}else if(a.playState==='paused'&&!a.__ripUsuario)a.play()}catch(e){}}}
/* ---------- elementos: id estável para o RIP falar deles ---------- */
const els=[];const idDe=e=>{let i=els.indexOf(e);if(i<0){els.push(e);i=els.length-1}return i};
const linhaDe=e=>{for(let n=e;n&&n.nodeType===1;n=n.parentElement){const v=n.getAttribute&&n.getAttribute('data-rip-l');if(v)return {linha:+v,doMesmo:n===e,arquivo:n.getAttribute('data-rip-f')||''}}return null};
function desc(e){if(!e||e.nodeType!==1)return '';let s=e.tagName.toLowerCase();if(e.id)s+='#'+e.id;const c=[...(e.classList||[])].filter(x=>!/^rip-/.test(x)).slice(0,3);if(c.length)s+='.'+c.join('.');return s}
function caminho(e){const p=[];for(let n=e;n&&n.nodeType===1&&p.length<5;n=n.parentElement){p.unshift(desc(n));if(n.id)break}return p.join(' > ')}
/* ---------- diário do que acontece ---------- */
const diario=[];let t0=Date.now();
function evento(x){x.t=Date.now()-t0;diario.push(x);if(diario.length>600)diario.shift();manda({tipo:'evento',evento:x})}
const estiloCont=new Map();
new MutationObserver(ms=>{for(const m of ms){const e=m.target;if(!e||e.nodeType!==1||e.closest&&e.closest('.rip-sonda'))continue;
 if(m.attributeName==='style'){const k=idDe(e);const c=(estiloCont.get(k)||0)+1;estiloCont.set(k,c);if(c===30)evento({tipo:'estilo-js',alvo:idDe(e),alvoDesc:desc(e),texto:desc(e)+' está sendo movido por JS a cada quadro (estilo inline muda sem parar)'});continue}
 const antes=m.oldValue||'',depois=e.getAttribute(m.attributeName)||'';
 if(m.attributeName==='class'){const A=new Set(antes.split(/\s+/).filter(Boolean)),D=new Set(depois.split(/\s+/).filter(Boolean));const mais=[...D].filter(x=>!A.has(x)),menos=[...A].filter(x=>!D.has(x));if(!mais.length&&!menos.length)continue;
  evento({tipo:'classe',alvo:idDe(e),alvoDesc:desc(e),mais,menos,origem:null,texto:desc(e)+(mais.length?' ganhou a classe '+mais.map(x=>'.'+x).join(' '):'')+(menos.length?' perdeu '+menos.map(x=>'.'+x).join(' '):'')})}
 else if(antes!==depois)evento({tipo:'atributo',alvo:idDe(e),alvoDesc:desc(e),texto:desc(e)+' · '+m.attributeName+': "'+antes.slice(0,40)+'" → "'+depois.slice(0,40)+'"'})}})
 .observe(document.documentElement,{subtree:true,attributes:true,attributeOldValue:true,attributeFilter:['class','hidden','style','aria-expanded','aria-pressed','disabled','open']});
/* quem mexe em classList (para achar a linha do JS que trocou a classe) */
const CL=DOMTokenList.prototype;for(const f of ['add','remove','toggle','replace']){const o=CL[f];CL[f]=function(...a){const og=origem();if(og){evento({tipo:'js-classe',texto:'JS '+f+'("'+a[0]+'") em '+og.arquivo+' L'+og.linha+' ('+og.funcao+')',origem:og,classe:String(a[0])})}return o.apply(this,a)}}
for(const tipo of ['animationstart','transitionstart']){document.addEventListener(tipo,ev=>{const e=ev.target;if(!e||e.nodeType!==1)return;
 const nome=ev.animationName||ev.propertyName;if(tipo==='transitionstart'&&estiloCont.get(idDe(e))>30)return;
 let quadros=null;if(ev.animationName){const a=e.getAnimations().find(x=>x.animationName===ev.animationName);try{quadros=a&&a.effect.getKeyframes().map(k=>limpaQuadro(k))}catch(_){}}
 evento({tipo:tipo==='animationstart'?'animacao':'transicao',alvo:idDe(e),alvoDesc:desc(e),nome,duracao:ev.elapsedTime,quadros,texto:(tipo==='animationstart'?'Animação CSS "'+nome+'"':'Transição de '+nome)+' começou em '+desc(e)});
 if(pausado||vel!==1)aplicarTempo()},true)}
/* ---------- modo: usar o site ou apontar ---------- */
let modo='explorar';
// Só guarda referências fracas. Os listeners originais continuam sob controle do navegador.
const links=new WeakMap(), created=new WeakMap()
const add=EventTarget.prototype.addEventListener
EventTarget.prototype.addEventListener=function(type,fn,...rest){
 const result=add.call(this,type,fn,...rest)
 if(fn && ['click','change','input','pointerdown','submit'].includes(type)){
  const at=origem()
  if(at && this instanceof Element){
   const list=links.get(this)||[]
   if(list.length<10)list.push({...at,type,body:typeof fn==='function'?Function.prototype.toString.call(fn).slice(0,500):''})
   links.set(this,list)
  }
 }
 return result
}
for(const key of ['createElement','createElementNS']){
 const make=Document.prototype[key]
 Document.prototype[key]=function(...args){
  const e=make.apply(this,args),at=origem()
  if(at)created.set(e,at)
  return e
 }
}
function explain(e){
 const c=getComputedStyle(e), handlers=[]
 let dest='',inline='',control='',component=''
 for(let x=e;x&&handlers.length<12;x=x.parentElement){
  const react=Object.keys(x).find(k=>k.startsWith('__reactFiber$'))
  let fiber=react&&x[react]
  for(let i=0;fiber&&i<24&&!component;i++,fiber=fiber.return)component=String(fiber.type?.displayName||fiber.type?.name||'').slice(0,80)
  if(!control&&x.matches('a,button,input,select,textarea,[role=button]'))control=desc(x)
  if(!dest&&x.matches('a[href]'))dest=x.getAttribute('href')
  if(!inline&&typeof x.onclick==="function")inline=x.getAttribute('onclick')||String(x.onclick).slice(0,500)
  for(const h of links.get(x)||[])handlers.push({...h,element:desc(x)})
 }
 return {handlers,component,creation:created.get(e),dest:dest.slice(0,220),inline:inline.slice(0,500),control,
 style:[c.display,c.backgroundColor,c.color,c.border,c.padding],parents:[e,e.parentElement,e.parentElement?.parentElement].filter(Boolean).map(x=>({id:idDe(x),desc:desc(x)}))}
}
let armed=null
function stop(ev){ev.preventDefault();ev.stopImmediatePropagation()}
function target(ev){return ev.composedPath().find(n=>n instanceof Element)}
for(const t of ['pointerdown','pointerup','mousedown','mouseup','touchstart','touchend','click']){
 window.addEventListener(t,ev=>{
  if(modo!=='explorar'||!ev.isTrusted)return
  const e=target(ev)
  if(!e)return
  if(e===armed){
   if(t==='click'){
    armed=null;caixa.style.display=etiqueta.style.display='none'
    manda({tipo:'passoReal',texto:'Clique liberado em '+desc(e)})
    const before=location.href
    let changes=0
    const obs=new MutationObserver(ms=>{changes+=ms.length})
    obs.observe(document.body,{subtree:true,childList:true,attributes:true,characterData:true})
    realST(()=>{obs.disconnect();manda({tipo:'passoReal',texto:before!==location.href?'Rota aberta → '+location.pathname+location.hash:changes?'Após o clique · '+changes+' alterações na página':'Clique entregue · sem mudança visual detectada em 450 ms'})},450)
   }
   return
  }
  if(t.startsWith('touch'))ev.stopImmediatePropagation()
  else stop(ev)
  if(t==='click'){
   armed=selecionado=e;mostrar(e)
   ultimasCamadas=document.elementsFromPoint(ev.clientX,ev.clientY).slice(0,7).map(x=>({id:idDe(x),desc:desc(x)}))
   manda({tipo:'selecionado',info:info(e)})
  }
 },{capture:true,passive:false})
}
window.addEventListener('scroll',()=>{if(armed&&armed.isConnected)mostrar(armed)},true)


const caixa=document.createElement('div');caixa.className='rip-sonda';caixa.style.cssText='position:fixed;z-index:2147483647;pointer-events:none;border:2px solid #ffb22e;background:rgba(255,178,46,.08);border-radius:3px;display:none;transition:all .05s';
const etiqueta=document.createElement('div');etiqueta.className='rip-sonda';etiqueta.style.cssText='position:fixed;z-index:2147483647;pointer-events:none;background:#102732;color:#ffd38a;font:12px system-ui;padding:2px 6px;border-radius:4px;display:none';
document.addEventListener('DOMContentLoaded',()=>document.documentElement.append(caixa,etiqueta));
function mostrar(e){const r=e.getBoundingClientRect();Object.assign(caixa.style,{display:'block',left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});const an=animDe(e).length;etiqueta.textContent=desc(e)+(an?'  · '+an+' animação(ões)':'');Object.assign(etiqueta.style,{display:'block',left:Math.max(0,r.left)+'px',top:Math.max(0,r.top-20)+'px'})}
let sob=null;
document.addEventListener('mousemove',ev=>{if(modo!=='apontar')return;const e=pegar(ev.clientX,ev.clientY);if(e&&e!==sob){sob=e;mostrar(e)}},true);
document.addEventListener('click',ev=>{
 if(modo==='apontar'){ev.preventDefault();ev.stopPropagation();ev.stopImmediatePropagation();const e=pegar(ev.clientX,ev.clientY);if(e){selecionado=e;mostrar(e);manda({tipo:'selecionado',info:info(e)})}return}
 const e=ev.target&&ev.target.nodeType===1?ev.target:null;if(e)evento({tipo:'clique',alvo:idDe(e),alvoDesc:desc(e),seletor:caminho(e),texto:'Você clicou em '+desc(e)+(e.textContent.trim()?' ("'+e.textContent.trim().slice(0,30)+'")':'')})},true);
for(const t of ['mousedown','mouseup','pointerdown','pointerup','submit']){document.addEventListener(t,ev=>{if(modo==='apontar'){ev.preventDefault();ev.stopPropagation();ev.stopImmediatePropagation()}},true)}
/* elementos animados finos ou sem clique (pseudo-elementos, svg) — escolhe o mais útil sob o ponteiro */
function camadasEm(x,y){/* inclui o que tem pointer-events:none (comum em animação) — elementsFromPoint ignora esses */
 const out=[];for(const e of document.body.querySelectorAll('*')){if(e.classList.contains('rip-sonda'))continue;const r=e.getBoundingClientRect();if(!r.width||!r.height||x<r.left||x>r.right||y<r.top||y>r.bottom)continue;const c=getComputedStyle(e);if(c.display==='none'||c.visibility==='hidden')continue;let d=0;for(let n=e;n;n=n.parentElement)d++;out.push({e,d,anim:animDe(e,true).length})}
 const topo=document.elementsFromPoint(x,y).filter(e=>!e.classList.contains('rip-sonda'));
 out.sort((a,b)=>b.d-a.d||(topo.indexOf(a.e)<0?99:topo.indexOf(a.e))-(topo.indexOf(b.e)<0?99:topo.indexOf(b.e)));return out}
function pegar(x,y){const cs=camadasEm(x,y);if(!cs.length)return null;const fundo=cs.slice(0,8);const comAnim=fundo.find(c=>c.anim);ultimasCamadas=cs.slice(0,10).map(c=>({id:idDe(c.e),desc:desc(c.e),anim:c.anim}));return (comAnim||fundo[0]).e}
let ultimasCamadas=[];
let selecionado=null;
/* ---------- o que se sabe de um elemento ---------- */
function limpaQuadro(k){const o={};for(const p in k){if(['computedOffset','composite'].includes(p))continue;if(p==='offset'){o.offset=k.offset;continue}if(p==='easing'&&k.easing==='linear')continue;o[p]=k[p]}return o}
function animDe(e,soEste){const lista=[];try{for(const a of e.getAnimations())lista.push([a,'este'])}catch(_){}if(soEste)return lista;
 let n=e.parentElement,i=1;while(n&&i<=3){try{for(const a of n.getAnimations())lista.push([a,'ancestral '+i+' ('+desc(n)+')'])}catch(_){}n=n.parentElement;i++}
 try{for(const a of e.getAnimations({subtree:true}))if(a.effect&&a.effect.target!==e&&!lista.some(x=>x[0]===a))lista.push([a,'dentro ('+desc(a.effect.target)+')'])}catch(_){}
 return lista.slice(0,14)}
function infoAnim([a,onde]){const t=a.effect&&a.effect.getTiming?a.effect.getTiming():{};let quadros=[];try{quadros=a.effect.getKeyframes().map(limpaQuadro)}catch(_){}
 const tipo=a.constructor&&a.constructor.name||'Animation';
 return {tipo,onde,nome:a.animationName||a.transitionProperty||a.id||'(Web Animations em JS)',alvo:a.effect&&a.effect.target?idDe(a.effect.target):null,alvoDesc:a.effect&&a.effect.target?desc(a.effect.target)+(a.effect.pseudoElement||''):'',
  duracao:t.duration,atraso:t.delay,repeticoes:t.iterations,curva:t.easing!=='linear'?t.easing:((quadros[0]&&quadros[0].easing)||'linear'),direcao:t.direction,preenchimento:t.fill,estado:a.playState,progresso:a.effect&&a.effect.getComputedTiming?+(a.effect.getComputedTiming().progress||0).toFixed(3):null,quadros,pseudo:a.effect&&a.effect.pseudoElement||''}}
function regrasDe(e){const out=[];const kf={};const visitar=(regras,folha)=>{for(const r of regras){try{
  if(r.type===1){let casa=false;try{casa=e.matches(r.selectorText.replace(/::?(before|after|placeholder|selection|marker)/g,''))}catch(_){}
   if(casa){const s=r.style;const temAnim=/animation|transition|transform|opacity|filter|clip-path|offset|rotate|scale|translate/.test(r.style.cssText);out.push({seletor:r.selectorText,folha,texto:r.cssText.slice(0,700),anima:temAnim,pseudo:/::?(before|after)/.test(r.selectorText),props:[...s].slice(0,40)})}}
  else if(r.type===7)kf[r.name]=(kf[r.name]||[]).concat([{folha,texto:r.cssText.slice(0,1600)}]);
  else if(r.cssRules)visitar(r.cssRules,folha)}catch(_){}}};
 for(const s of document.styleSheets){let rs;try{rs=s.cssRules}catch(_){continue}visitar(rs,s.href?decodeURIComponent(s.href.replace(raiz,'').split('?')[0]):'(estilo dentro do HTML)')}
 return {regras:out.slice(-30),keyframes:kf}}
const PROPS=['display','position','animation','transition','transform','opacity','filter','clip-path','color','background-color','background-image','font-size','font-weight','font-family','letter-spacing','text-shadow','border-radius','border','padding','margin','box-shadow','width','height','gap','flex-direction','justify-content','align-items','grid-template-columns','z-index','cursor','mix-blend-mode'];
function estilo(e,pseudo){const c=getComputedStyle(e,pseudo||null),o={};for(const p of PROPS){const v=c.getPropertyValue(p);if(v&&!['none','normal','auto','0px','rgba(0, 0, 0, 0)','all 0s ease 0s','none 0s ease 0s 1 normal none running'].includes(v))o[p]=v.slice(0,160)}return o}
function tipoDe(e){const t=e.tagName.toLowerCase(),c=getComputedStyle(e);if(t==='canvas')return 'canvas';if(t==='svg'||e.ownerSVGElement)return 'svg';if(t==='img'||t==='video'||t==='picture')return 'imagem';if(t==='button'||t==='a'||e.getAttribute('role')==='button'||c.cursor==='pointer')return 'botao';if(t==='input'||t==='select'||t==='textarea')return 'campo';if(/flex|grid/.test(c.display)&&e.children.length>1)return 'container';if(e.children.length===0&&e.textContent.trim())return 'texto';return 'bloco'}
function info(e){const r=e.getBoundingClientRect();const brutas=animDe(e);const an=brutas.map(infoAnim);let {regras,keyframes}=regrasDe(e);
 /* regras que ligam animações de ancestrais/filhos também (ex.: o pai gira e você apontou o filho) */
 const alvos=new Set(brutas.map(([a])=>a.effect&&a.effect.target).filter(t=>t&&t!==e));for(const t of alvos){const x=regrasDe(t);for(const rg of x.regras)if(rg.anima)regras.push(Object.assign({},rg,{de:desc(t)}));Object.assign(keyframes,x.keyframes)}
 const vistos=new Set();regras=regras.filter(rg=>{const k=rg.folha+'|'+rg.seletor+'|'+rg.texto.length;if(vistos.has(k))return false;vistos.add(k);return true});
 const nomes=new Set(an.map(a=>a.nome));for(const rg of regras){const m=rg.texto.match(/animation(?:-name)?\s*:\s*([^;}]+)/);if(m)m[1].split(',').forEach(x=>{const n=x.trim().split(/\s+/).find(w=>keyframes[w]);if(n)nomes.add(n)})}
 const kfUsados={};for(const n of nomes)if(keyframes[n])kfUsados[n]=keyframes[n];
 const ligados=diario.filter(x=>x.alvo!=null&&(x.alvo===idDe(e)||(els[x.alvo]&&els[x.alvo].contains&&els[x.alvo].contains(e)))).slice(-25);
 return {id:idDe(e),tag:e.tagName.toLowerCase(),desc:desc(e),caminho:caminho(e),idAttr:e.id||'',classes:[...e.classList].filter(c=>!/^rip-/.test(c)),texto:(e.textContent||'').trim().slice(0,80),
  study:explain(e),fonte:linhaDe(e),tipo:tipoDe(e),retangulo:{x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)},
  animacoes:an,regras,keyframes:kfUsados,estilo:estilo(e),antes:estilo(e,'::before'),depois:estilo(e,'::after'),
  camadas:ultimasCamadas,lacos:[...lacos.values()].filter(l=>Date.now()-l.ultimo<4000||l.quadros<3).slice(0,8),historico:ligados,experimentos:experimentos(e,an)}}
/* ---------- experimentos que fazem sentido PARA ESTE elemento (nada fixo) ---------- */
function experimentos(e,an){const c=getComputedStyle(e),t=tipoDe(e),x=[];const px=v=>parseFloat(v)||0;const add=(rotulo,css,porque,grupo)=>x.push({rotulo,css,porque,grupo});
 if(an.length){const a=an[0],d=typeof a.duracao==='number'?a.duracao:0;
  add('Animação 2× mais lenta',{'animation-duration':(d*2/1000||1)+'s'},'animation-duration de '+(d/1000)+'s → '+(d*2/1000)+'s','animação');
  add('Animação 2× mais rápida',{'animation-duration':(d/2000||.3)+'s'},'animation-duration → '+(d/2000)+'s','animação');
  if(a.repeticoes!==Infinity)add('Repetir sem parar',{'animation-iteration-count':'infinite'},'animation-iteration-count: infinite','animação');
  add('Ida e volta',{'animation-direction':'alternate','animation-iteration-count':a.repeticoes===1?'2':String(a.repeticoes===Infinity?'infinite':a.repeticoes)},'animation-direction: alternate','animação');
  for(const [n,v] of [['Curva elástica','cubic-bezier(.34,1.56,.64,1)'],['Curva linear','linear'],['Entrada suave','ease-out']])if(a.curva!==v)add(n,{'animation-timing-function':v},'animation-timing-function: '+v,'animação');
  if(a.atraso)add('Sem atraso',{'animation-delay':'0s'},'animation-delay de '+a.atraso/1000+'s → 0s','animação')}
 if(c.transitionDuration&&c.transitionDuration!=='0s')add('Transição 3× mais lenta',{'transition-duration':c.transitionDuration.split(',').map(v=>px(v)*3+'s').join(',')},'transition-duration '+c.transitionDuration+' → 3×','animação');
 if(t==='texto'||t==='botao'){const f=px(c.fontSize);add('Texto '+f+' → '+Math.round(f*1.25)+' px',{'font-size':Math.round(f*1.25)+'px'},'font-size','texto');add('Peso '+(c.fontWeight>=600?'normal':'negrito'),{'font-weight':c.fontWeight>=600?'400':'700'},'font-weight','texto');
  add('Espaçar letras',{'letter-spacing':(px(c.letterSpacing)+2)+'px'},'letter-spacing','texto');add('Brilho no texto',{'text-shadow':'0 0 10px '+c.color},'text-shadow com a própria cor','texto')}
 if(t==='botao'){const r=px(c.borderRadius);add(r>10?'Cantos retos':'Cantos arredondados',{'border-radius':r>10?'2px':'999px'},'border-radius '+c.borderRadius,'forma');
  add('Mais espaço interno',{'padding':(px(c.paddingTop)+6)+'px '+(px(c.paddingLeft)+10)+'px'},'padding','forma');add('Brilho ao redor',{'box-shadow':'0 0 18px '+(c.borderColor||c.color)},'box-shadow','efeito');
  add('Inverter cores',{'color':c.backgroundColor==='rgba(0, 0, 0, 0)'?'#111':c.backgroundColor,'background-color':c.color},'troca color ↔ background-color','cor')}
 if(t==='imagem'||t==='svg'||t==='canvas'){add('Aumentar 30%',{'transform':(c.transform!=='none'?c.transform+' ':'')+'scale(1.3)'},'transform: scale(1.3)','forma');add('Girar 15°',{'transform':(c.transform!=='none'?c.transform+' ':'')+'rotate(15deg)'},'transform: rotate(15deg)','forma');
  add('Preto e branco',{'filter':'grayscale(1)'},'filter: grayscale(1)','efeito');add('Tom dourado',{'filter':'sepia(.8) saturate(1.6)'},'filter: sepia','efeito')}
 if(t==='container'){const g=px(c.gap);add('Mais espaço entre itens ('+g+' → '+(g+16)+' px)',{'gap':(g+16)+'px'},'gap','layout');if(/flex/.test(c.display))add(c.flexDirection.startsWith('row')?'Empilhar em coluna':'Lado a lado',{'flex-direction':c.flexDirection.startsWith('row')?'column':'row'},'flex-direction','layout');
  add('Centralizar tudo',{'justify-content':'center','align-items':'center'},'justify-content/align-items','layout')}
 if(c.opacity<1)add('Opacidade total',{'opacity':'1'},'opacity '+c.opacity+' → 1','efeito');
 if(t==='bloco'&&c.backgroundImage!=='none')add('Esconder a imagem de fundo',{'background-image':'none'},'background-image','efeito');
 if(!an.length&&t!=='container')add('Pulsar (animação de exemplo)',{'animation':'rip-pulsar 1.2s ease-in-out infinite'},'cria @keyframes rip-pulsar só na prévia — copie para o seu CSS','animação');
 return x}
const estiloRip=document.createElement('style');estiloRip.textContent='@keyframes rip-pulsar{50%{transform:scale(1.08);filter:brightness(1.3)}}';document.documentElement.append(estiloRip);
/* ---------- comandos do RIP ---------- */
const originais=new Map();
window.addEventListener('message',ev=>{if(ev.source!==pai)return;const m=ev.data;if(!m||m.rip!=='aula')return;
 const e=m.alvo!=null?els[m.alvo]:selecionado;
 switch(m.cmd){
  case 'modo':armed=null;modo=m.modo;if(modo!=='apontar'){caixa.style.display='none';etiqueta.style.display='none'}break;
  case 'pausar':ajustar();pausado=true;aplicarTempo();manda({tipo:'tempo',pausado,vel});break;
  case 'tocar':ajustar();pausado=false;const f=filaPausa;filaPausa=[];f.forEach(fn=>realRAF(()=>fn(agora())));for(const a of todasAnimacoes())a.__ripUsuario=false;aplicarTempo();manda({tipo:'tempo',pausado,vel});break;
  case 'velocidade':ajustar();vel=+m.vel||1;aplicarTempo();manda({tipo:'tempo',pausado,vel});break;
  case 'passo':{for(const a of todasAnimacoes()){try{a.pause();a.currentTime=(a.currentTime||0)+(m.ms||100)}catch(_){}}ajustar();virt+=m.ms||100;base=realNow();const fila=filaPausa;filaPausa=[];fila.forEach(fn=>{try{fn(agora())}catch(_){}});break}
  case 'quadro':{if(!e)break;for(const [a] of animDe(e)){try{const t=a.effect.getComputedTiming();const tot=(t.activeDuration===Infinity?t.duration:t.activeDuration)||0;a.pause();a.__ripUsuario=true;a.currentTime=(t.delay||0)+tot*m.fracao}catch(_){}}break}
  case 'info':armed=null;if(e)manda({tipo:'selecionado',info:info(e)});break;
  case 'realcar':if(e){mostrar(e);if(modo!=='explorar')e.scrollIntoView({block:'center',behavior:'smooth'})}break;
  case 'estilo':{if(!e)break;const k=idDe(e);if(!originais.has(k))originais.set(k,e.getAttribute('style'));for(const [p,v] of Object.entries(m.css||{}))e.style.setProperty(p,v,'important');
   if(m.reiniciar){const n=e.style.animationName;e.style.setProperty('animation-name','none','important');void e.offsetWidth;e.style.removeProperty('animation-name');if(m.css&&m.css['animation-name'])e.style.setProperty('animation-name',m.css['animation-name'],'important')}
   manda({tipo:'selecionado',info:info(e)});break}
  case 'reiniciar':{if(!e)break;for(const [a] of animDe(e)){try{a.__ripUsuario=false;a.cancel();a.play();a.playbackRate=vel}catch(_){}}manda({tipo:'selecionado',info:info(e)});break}
  case 'keyframes':{/* troca o @keyframes só na prévia */for(const s of document.styleSheets){let rs;try{rs=s.cssRules}catch(_){continue}for(let i=0;i<rs.length;i++){const r=rs[i];if(r.type===7&&r.name===m.nome){try{s.deleteRule(i);s.insertRule(m.texto,i)}catch(err){manda({tipo:'erro',texto:'CSS inválido: '+err.message})}}}}
   if(e){const n=getComputedStyle(e).animationName;e.style.setProperty('animation-name','none','important');void e.offsetWidth;e.style.removeProperty('animation-name');manda({tipo:'selecionado',info:info(e)})}break}
  case 'desfazer':{for(const [k,v] of originais){const el=els[k];if(!el)continue;v==null?el.removeAttribute('style'):el.setAttribute('style',v)}originais.clear();if(e)manda({tipo:'selecionado',info:info(e)});break}
  case 'diario':manda({tipo:'diario',diario,lacos:[...lacos.values()]});break;
  case 'repetir':{/* refaz os cliques gravados, na ordem, com os mesmos intervalos */const cl=m.cliques||[];let acc=0;for(const c of cl){acc+=c.dt;realST(()=>{const alvo=document.querySelector(c.seletor.replace(/ > /g,'>'));if(alvo){evento({tipo:'repeticao',texto:'RIP repetiu o clique em '+c.seletor});alvo.click()}},acc/vel)}break}
 }});
window.addEventListener('error',ev=>evento({tipo:'erro',texto:'Erro no site: '+ev.message+' ('+String(ev.filename||'').replace(raiz,'')+' L'+ev.lineno+')'}));
document.addEventListener('DOMContentLoaded',()=>{t0=Date.now();manda({tipo:'pronto',titulo:document.title,url:location.href.replace(raiz,'')})});
})();
