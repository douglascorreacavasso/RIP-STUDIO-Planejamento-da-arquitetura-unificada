"use strict";
/* Tela 02 — réplica FIEL da foto original do protótipo (image73 do doc mestre, TELAS_V2). */
(function(){
if(typeof RIPObservacoes!=="function"||typeof show!=="function")return;
const $=id=>document.getElementById(id);
const W=$("workspace");
const mk=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
const btn=(text,fn,cls)=>{const b=mk("button",text,cls);b.onclick=()=>{try{fn();}catch(e){const s=$("status");if(s)s.textContent=e.message;}};return b;};
const OBS=RIPObservacoes({
 read:()=>{try{return JSON.parse(localStorage.getItem("rip-observacoes-v1"));}catch(e){return null;}},
 write:d=>localStorage.setItem("rip-observacoes-v1",JSON.stringify(d))
});
const prevShow=show;
show=function(v){if(v==="novaobs"){render();return;}prevShow(v);};

const JANELAS=[
 ["Pinta 2.1.2 — praia_teste.png","pinta.exe · processo 11040 · 1180×760","escolhida",true],
 ["Explorador de Arquivos — amostras","explorer.exe","",false],
 ["WhatsApp","lista de privacidade · nunca gravável","bloqueada",false],
 ["Nerael · conversa","grafo protegido · nunca gravável","bloqueada",false],
 ["Calculadora","calculatorapp.exe · 320×500","",false]
];
const PRIV=[[true,"Pausar sozinho em campo de senha","as teclas digitadas nesse campo nunca são gravadas"],
 [true,"Borrar notificações e janelas de outros programas",""],
 [true,"Borrar textos com cara de segredo","CPF, cartão, token, e-mail"],
 [true,"Usar arquivo de teste próprio","E:\\RIP\\amostras\\praia_teste.png (cópia)"],
 [true,"Vigiar só esta pasta de saída","E:\\RIP\\amostras\\saida · só nome e tipo, nunca o conteúdo · só do processo 11040"],
 [true,"Pausar o executor de fundo durante a gravação","eventos de outro autor são descartados"],
 [true,"Mouse e teclado no mesmo relógio do vídeo",""],
 [true,"Print sem perder a cada clique e tecla",""],
 [true,"Som do sistema como sonar de alertas (bipe de erro)",""],
 [true,"Gravar em pedaços de 10 s (aguenta queda de luz)",""]];
const FICHA=[["Programa","Pinta (pinta.exe)",""],
 ["Versão","2.1.2 · lida do arquivo do programa","igual às demos 1–3"],
 ["Data","16/11/2026 21:07",""],
 ["Tela","monitor 1 · 2560×1440 · escala do Windows 125%",""],
 ["Janela","1180×760 · posições guardadas relativas à janela",""],
 ["Tema","claro (guardado como variável da gravação)",""],
 ["Licença","MIT · fonte: arquivo LICENSE na pasta do programa","conferir por você em 14/11"]];

function render(){
 W.replaceChildren();
 const cols=mk("div",undefined,"obs-cols");
 /* 1 · QUAL JANELA GRAVAR */
 const c1=mk("div",undefined,"card obscol");
 c1.append(mk("h2","1 · QUAL JANELA GRAVAR","coltitle"));
 let escolhida=0;
 const lista=mk("div",undefined,"winlist");
 const winBtns=[];
 JANELAS.forEach(([nome,sub,tag],i)=>{
  const it=mk("button",undefined,"winitem"+(tag==="bloqueada"?" blocked":"")+(i===escolhida?" chosen":""));
  it.append(mk("span",undefined,"winthumb"));
  const tx=mk("span",undefined,"wintext");
  tx.append(mk("strong",nome),mk("span",sub,"winsub"));
  it.append(tx);
  if(tag)it.append(mk("span",tag,"winchips "+(tag==="escolhida"?"chip-blue":"chip-gray")));
  it.onclick=()=>{if(JANELAS[i][2]!=="bloqueada"){escolhida=i;winBtns.forEach((b,k)=>b.classList.toggle("chosen",k===i));}};
  winBtns.push(it);
  lista.append(it);
 });
 c1.append(lista);
 c1.append(mk("div","Grava só a janela (captura por janela do Windows). Se ela sair da frente, for coberta ou trocar de tamanho, a gravação pausa sozinha e avisa “gravação pausada”.","winnota"));
 c1.append(mk("h2","OBJETIVO DA DEMONSTRAÇÃO","coltitle"));
 const alvo=mk("input");alvo.value="Ajustar o brilho só da área selecionada e salvar como cópia";
 c1.append(alvo);
 const tipoWrap=mk("div",undefined,"row");
 const tA=mk("input");tA.type="radio";tA.name="obs-tipo";tA.checked=true;
 const tB=mk("input");tB.type="radio";tB.name="obs-tipo";
 const lbA=mk("label","Aprendizado (demonstração 4)");lbA.prepend(tA);
 const lbB=mk("label","Separada para teste — nunca usada para aprender");lbB.prepend(tB);
 tipoWrap.append(lbA,lbB);
 c1.append(tipoWrap);
 /* 2 · FICHA DO PROGRAMA */
 const c2=mk("div",undefined,"card obscol");
 const fh=mk("div",undefined,"panelhead");
 fh.append(mk("span","2 · FICHA DO PROGRAMA","coltitle"),mk("span","lida sozinha · confira","panelsub"));
 c2.append(fh);
 const ficha=mk("table",undefined,"fichatab");
 for(const [k,v,tag] of FICHA){
  const tr=mk("tr");
  tr.append(mk("td",k,"fichak"));
  const tdv=mk("td",undefined,"fichav");
  tdv.append(mk("span",v));
  if(tag)tdv.append(mk("span",tag,"mini-chip"));
  tr.append(tdv);
  ficha.append(tr);
 }
 c2.append(ficha);
 c2.append(mk("div","PODE REPLICAR PARA","coltitle"));
 const seg=mk("div",undefined,"segwrap");
 const segs=["Só estudo","Uso próprio","distribuir"];
 const segBtns=[];
 segs.forEach((s,i)=>{
  const b=mk("button",(i===2?"● ":"")+s,"seg"+(i===2?" on":""));
  b.onclick=()=>{segBtns.forEach(x=>x.classList.remove("on"));b.classList.add("on");b.textContent=(i===2?"● ":"")+segs[i];};
  segBtns.push(b);seg.append(b);
 });
 c2.append(seg);
 c2.append(mk("div","“Só estudo” trava o Exportar réplica e guarda só a receita de uso. Sites com termos contra robôs viram guia para você fazer à mão.","fichanota"));
 c2.append(mk("div","PARTES QUE DEPENDEM DE FORA","coltitle"));
 c2.append(mk("div","Faixa “Nova versão disponível!” → conteúdo de fora; não vira regra","fora-line"));
 c2.append(mk("div","Ajuda ▸ Verificar atualizações → serviço de fora; na réplica fica ponto de ligação simulado","fora-line"));
 /* 3 · PRIVACIDADE E SEGURANÇA */
 const c3=mk("div",undefined,"card obscol");
 c3.append(mk("h2","3 · PRIVACIDADE E SEGURANÇA","coltitle"));
 const checks=[];
 PRIV.forEach(([def, titulo, sub])=>{
  const row=mk("div",undefined,"switchrow");
  const sw=mk("span",undefined,"switch"+(def?" on":""));
  sw.onclick=()=>sw.classList.toggle("on");
  row.append(sw);
  const tx=mk("span",undefined,"switchtext");
  tx.append(mk("strong",titulo));
  if(sub)tx.append(mk("span",sub,"switchsub"));
  row.append(tx);
  checks.push(sw);
  c3.append(row);
 });
 c3.append(mk("div","Calibração ainda não feita para esta versão. Recomendado: mexer a mão nos botões de escala antes, para medir acertos; inventados e falhantes. Medir agora","aviso-amarelo"));
 const acoes=mk("div",undefined,"row spread");
 acoes.append(btn("Cancelar",()=>show("home")),btn("Iniciar gravação",()=>{
  const janela=JANELAS[escolhida][0];
  const saved=OBS.save({programa:"Pinta",versao:"2.1.2",janela,escala:"125%",licenca:"distribuir",tipo:tA.checked?"aprendizado":"teste",objetivo:alvo.value,privacidade:{pausar_senha:checks[0].classList.contains("on"),borrar_janelas:checks[1].classList.contains("on"),descartar_outro_autor:checks[5].classList.contains("on")}},Date.now());
  try{learn({kind:"evidence",topic:"observacao:"+saved.programa+"@"+saved.versao});}catch(e){}
  const s=$("status");if(s)s.textContent="Ficha salva ("+saved.programa+" "+saved.versao+") — abrindo a gravação/análise";
  show("folder");
 },"danger"));
 c3.append(acoes);
 cols.append(c1,c2,c3);
 W.append(cols);
}
})();
