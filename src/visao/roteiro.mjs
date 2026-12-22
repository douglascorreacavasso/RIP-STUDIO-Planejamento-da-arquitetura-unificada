// RIP · roteiro de visão para extensões: abre o popup, passa o mouse no 1º item, aperta cada ação e cada controle
// do reprodutor, e registra o que aparece e o que muda (vídeo pausado, tempo, som, índice "1/5"...).
import {clicarAcao,canonica} from './visao.mjs';
const espera=ms=>new Promise(r=>setTimeout(r,ms));
const ESTADO_VIDEO=`(()=>{const v=[...document.querySelectorAll('video')].find(v=>v.getBoundingClientRect().width>2);if(!v)return null;return {pausado:v.paused,tempo:+v.currentTime.toFixed(2),mudo:v.muted,volume:+v.volume.toFixed(2),velocidade:v.playbackRate,telaCheia:!!document.fullscreenElement,pip:!!document.pictureInPictureElement,src:(v.currentSrc||'').split('/').pop(),texto:(document.body.innerText.match(/\\b\\d+\\s*\\/\\s*\\d+\\b/)||[''])[0]}})()`;
export async function explorar(S,pg){
 const estados={},comport=[];
 estados.lista=await S.capturar(pg,'lista');
 // passa o mouse no primeiro item que tem ação de reproduzir (as ações às vezes só aparecem no hover)
 await pg.evaluate(()=>{const b=[...document.querySelectorAll('button,[role=button]')].find(e=>/play|reproduzir|▶/i.test((e.className&&e.className.baseVal!==undefined?'':e.className)+' '+(e.title||'')+' '+(e.getAttribute('aria-label')||'')+' '+e.textContent));const it=b&&(b.closest('li,article,[class*=item],[class*=card]')||b.parentElement);if(it)it.scrollIntoView({block:'center'});window.__ripItem=it});
 const r=await pg.evaluate(()=>{const it=window.__ripItem;if(!it)return null;const q=it.getBoundingClientRect();return {x:q.x+q.width/2,y:q.y+q.height/2}});
 if(r){await pg.mouse.move(r.x,r.y);await espera(400)}
 estados.item=await S.capturar(pg,'item');
 // reprodutor
 if(await clicarAcao(pg,'reproduzir',{dentro:null})){
  await espera(2200);estados.reprodutor=await S.capturar(pg,'reprodutor',{animar:true});
  const controles=['pausar','reproduzir','mudo','volume','tela-cheia','pip','velocidade','proximo','anterior','progresso','recarregar'];
  for(const c of controles){
   const antes=await pg.evaluate(ESTADO_VIDEO);if(!antes)break;
   const ok=await clicarAcao(pg,c,{dentro:'[class*=modal],[class*=player],[class*=Player],[role=dialog],dialog,.bvModal'});
   if(!ok)continue;await espera(700);
   const depois=await pg.evaluate(ESTADO_VIDEO);
   const efeito={};if(depois)for(const k of Object.keys(antes))if(JSON.stringify(antes[k])!==JSON.stringify(depois[k]))efeito[k]=[antes[k],depois[k]];
   comport.push({controle:c,efeito});
   if(c==='tela-cheia'&&depois&&depois.telaCheia)await pg.evaluate(()=>document.exitFullscreen&&document.exitFullscreen()).catch(()=>{});
   if(c==='pip'&&depois&&depois.pip)await pg.evaluate(()=>document.exitPictureInPicture&&document.exitPictureInPicture()).catch(()=>{});
  }
  estados.reprodutorDepois=await S.capturar(pg,'reprodutor-depois');
  await clicarAcao(pg,'fechar',{dentro:'[class*=modal],[class*=player],[role=dialog],dialog,.bvModal'});await espera(400);
 }
 // QR
 if(r){await pg.mouse.move(r.x,r.y);await espera(300)}
 if(await clicarAcao(pg,'qr')){await espera(800);estados.qr=await S.capturar(pg,'qr');await clicarAcao(pg,'fechar',{dentro:'[class*=modal],[role=dialog],dialog,.bvModal'});await espera(300)}
 return {estados,comport};
}
// efeitos colaterais da original que NÃO são para copiar (o video.js pausa ao clicar na barra; o tempo anda sozinho)
export const IGNORAR={progresso:['pausado'],pausar:['tempo'],reproduzir:['tempo']};
// compara: o que a original mostra/faz e a minha não
export function comparar(A,B){
 const lac=[];const acoes=e=>new Set((e?e.componentes:[]).map(c=>c.acao).filter(Boolean));
 for(const nome of Object.keys(A.estados)){
  const a=acoes(A.estados[nome]),b=acoes(B.estados[nome]);
  if(!B.estados[nome]){lac.push({estado:nome,tipo:'tela',falta:'a tela "'+nome+'" não abriu na minha extensão'});continue}
  for(const x of a)if(!b.has(x)&&!['selecionar','avaliar','ajuda','tema'].includes(x))lac.push({estado:nome,tipo:'componente',falta:x,exemplo:(A.estados[nome].componentes.find(c=>c.acao===x)||{}).nome||''});
  const va=A.estados[nome].movimento,vb=B.estados[nome].movimento;
  if(va&&vb&&va.mudaram>0&&vb.mudaram===0)lac.push({estado:nome,tipo:'movimento',falta:'na original a imagem se mexe (vídeo tocando); na minha fica parada'});
 }
 for(const c of A.comport){
  if(!Object.keys(c.efeito).length)continue;
  const m=B.comport.find(x=>x.controle===c.controle);
  if(!m){if(Object.keys(c.efeito).some(k=>!(IGNORAR[c.controle]||[]).includes(k)))lac.push({estado:'reprodutor',tipo:'comportamento',falta:c.controle,esperado:c.efeito});}
  else{for(const k of Object.keys(c.efeito))if(!m.efeito[k]&&!(IGNORAR[c.controle]||[]).includes(k))lac.push({estado:'reprodutor',tipo:'comportamento',falta:c.controle+' → '+k,esperado:c.efeito[k]})}
 }
 return lac;
}
