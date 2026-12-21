"use strict";
/* Telas fiéis às fotos do protótipo (doc mestre):
   Perguntas = image77 (opções múltiplas), Ajuda = Modo instrução F1 = image85,
   com o estilo de 3 colunas das fotos: trilho de ferramentas à esquerda,
   conteúdo central e coluna direita de painéis.
   Carregado por último em app.html. */
(function(){
if(typeof show!=="function")return;
const $=id=>document.getElementById(id);
const W=$("workspace");
const mk=(t,x,c)=>{const e=document.createElement(t);if(x!==undefined)e.textContent=x;if(c)e.className=c;return e;};
const btn=(x,fn,c)=>{const b=mk("button",x,c||"");b.onclick=()=>{try{fn();}catch(e){const s=$("status");if(s)s.textContent=e.message;}};return b;};
const SVG={
 pasta:'<svg viewBox="0 0 14 14"><path d="M1 3.5A1.5 1.5 0 0 1 2.5 2h3l1.2 1.6h4.8A1.5 1.5 0 0 1 13 5.1v5.4A1.5 1.5 0 0 1 11.5 12h-9A1.5 1.5 0 0 1 1 10.5z"/></svg>',
 mais:'<svg viewBox="0 0 14 14"><path d="M6 2h2v4h4v2H8v4H6V8H2V6h4z"/></svg>',
 relogio:'<svg viewBox="0 0 14 14"><circle cx="7" cy="7" r="5.4" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M7 4v3.2l2.2 1.4" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>',
 grafo:'<svg viewBox="0 0 14 14"><circle cx="3" cy="4" r="1.7"/><circle cx="11" cy="3.4" r="1.7"/><circle cx="7" cy="11" r="1.7"/><path d="M4.4 5l2 4.4M4.6 3.8l4.8-.3M10 5.1 8 9.6" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>',
 engrenagem:'<svg viewBox="0 0 14 14"><circle cx="7" cy="7" r="2.1"/><path d="M7 1.2v1.9M7 10.9v1.9M1.2 7h1.9M10.9 7h1.9M2.9 2.9l1.35 1.35M9.75 9.75l1.35 1.35M11.1 2.9 9.75 4.25M4.25 9.75 2.9 11.1" stroke="currentColor" stroke-width="1.3"/></svg>',
 ajuda:'<svg viewBox="0 0 14 14"><circle cx="7" cy="7" r="5.6"fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M5.4 5.5a1.7 1.7 0 1 1 2.5 1.5c-.6.35-.9.7-.9 1.4" fill="none" stroke="currentColor" stroke-width="1.3"/><circle cx="7" cy="10.2" r=".8"/></svg>',
 check:'<svg viewBox="0 0 14 14"><path d="M2.5 7.5 6 11l5.5-8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
 xis:'<svg viewBox="0 0 14 14"><path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
 lapis:'<svg viewBox="0 0 14 14"><path d="M2 12l1-3 7-7 2 2-7 7z" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>',
 pular:'<svg viewBox="0 0 14 14"><path d="M3 3v8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M6.5 7 11 3.5v7z"/></svg>',
 tela:'<svg viewBox="0 0 14 14"><rect x="1.5" y="2.5" width="11" height="8" rx="1" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M5 12.5h4" stroke="currentColor" stroke-width="1.3"/></svg>',
 mira:'<svg viewBox="0 0 14 14"><rect x="2" y="2" width="10" height="10" rx="1" fill="none" stroke="currentColor" stroke-width="1.3" stroke-dasharray="2.5 2"/><circle cx="7" cy="7" r="1.6"/></svg>',
 marcador:'<svg viewBox="0 0 14 14"><path d="M7 2l4.5 2.2v3.3C11.5 10 9.6 11.6 7 12.5 4.4 11.6 2.5 10 2.5 7.5V4.2z" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>',
 letra:'<svg viewBox="0 0 14 14"><path d="M3.5 11 7 3l3.5 8M4.8 8.4h4.4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>',
 juntar:'<svg viewBox="0 0 14 14"><rect x="1.5" y="4" width="6" height="6" rx="1" fill="none" stroke="currentColor" stroke-width="1.2"/><rect x="6.5" y="4" width="6" height="6" rx="1" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>',
 fora:'<svg viewBox="0 0 14 14"><rect x="2" y="2" width="10" height="10" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M2 2l10 10" stroke="currentColor" stroke-width="1.2"/></svg>',
 tesoura:'<svg viewBox="0 0 14 14"><circle cx="3.5" cy="4" r="1.6" fill="none" stroke="currentColor" stroke-width="1.2"/><circle cx="3.5" cy="10" r="1.6" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="M5 5l7 5M12 4 5 9" stroke="currentColor" stroke-width="1.2"/></svg>',
 lupa:'<svg viewBox="0 0 14 14"><circle cx="6" cy="6" r="3.6" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M9 9l3.4 3.4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>',
 raio:'<svg viewBox="0 0 14 14"><path d="M7.5 1.5 3 8h3l-.5 4.5L10 6H7z"/></svg>'
};
const ic=n=>{const s=document.createElement("span");s.className="ic";s.innerHTML=SVG[n]||"";return s;};

/* ---- CSS das telas (injetado; CSP do app permite style inline) ---- */
const css=`
.qchips{margin:2px 0 10px}
.qchip{display:inline-block;background:#f2cf5b;color:#4a3a08;font-weight:700;border-radius:10px;padding:2px 10px;font-size:11px;margin-right:6px}
.qchip.gray{background:#1c2c47;color:#9fb6d8;font-weight:500}
.perg-layout{display:flex;gap:16px;align-items:flex-start}
.perg-shot{flex:1.25;min-width:0}
.perg-right{flex:1;display:flex;flex-direction:column;gap:8px;min-width:0}
.qquestion{font-size:17px;line-height:1.35;margin:2px 0 8px}
.opt{display:block;width:100%;text-align:left;background:#16253d;border:1px solid #2c4162;color:#dbe7f6;border-radius:8px;padding:10px 12px;font-size:13px;cursor:pointer}
.opt:hover{border-color:#446a9e}
.opt-green{background:#1e7a3e;border-color:#2f9a52;color:#eafff0;font-weight:700}
.optrow{display:flex;gap:8px}
.optrow .opt{flex:1}
.qnote{border-left:3px solid #3d81d8;background:#14213a;padding:8px 10px;border-radius:0 8px 8px 0;font-size:12px;color:#c6d7ef}
.qnote b{color:#7db4f0;text-decoration:underline;cursor:pointer}
.perg-two{display:flex;gap:12px;margin-top:14px}
.qcard{flex:1;background:#132036;border:1px solid #24395c;border-radius:10px;padding:10px 12px}
.qcard h3{margin:0 0 6px;font-size:12px;color:#8fb3e0}
.qcard p{margin:0;font-size:12px;color:#c6d7ef;line-height:1.45}
.limbar{height:8px;border-radius:4px;background:#0e1a2e;position:relative;margin:8px 0}
.limbar i{position:absolute;left:0;top:0;bottom:0;width:80%;background:linear-gradient(90deg,#2f7fd1,#57a8ef);border-radius:4px}
.limval{position:absolute;right:0;top:-20px;font-size:12px;color:#9fc3ea}
.instr-layout{display:flex;gap:16px;align-items:flex-start}
.instr-stage{position:relative;flex:1;min-width:0}
.balloon{position:absolute;max-width:210px;background:#fdf3cf;border:1px solid #d8c37a;color:#4a3d10;font-size:10px;line-height:1.35;border-radius:8px;padding:7px 8px 7px 24px;box-shadow:0 6px 18px rgba(0,0,0,.45);z-index:6}
.bal-n{position:absolute;left:6px;top:5px;width:13px;height:13px;border-radius:50%;background:#c0392b;color:#fff;font-size:9px;font-weight:700;display:flex;align-items:center;justify-content:center}
.elemrow{display:flex;gap:8px;align-items:center;padding:3px 0;border-bottom:1px solid #1c2f4d;font-size:12px}
.elemrow .n{width:16px;color:#7f9cc7}
.elemrow .nm{flex:1;color:#dce8f8}
.elemrow .tp{color:#8aa5cc;font-size:11px;width:74px}
.elemrow .ct{width:30px;text-align:right;color:#9fb6d8;font-size:11px}
.elemrow .dt{width:8px;height:8px;border-radius:50%}
.dt.g{background:#37b26c}.dt.y{background:#e5b13c}.dt.r{background:#e05252}.dt.x{background:#5a7194}
.instrbtns{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}
.instrbtns button{font-size:11px;padding:4px 10px}
.timeline{margin-top:12px;background:#101d33;border:1px solid #24395c;border-radius:10px;padding:10px 12px}
.tlbar{height:22px;background:#0b1628;border-radius:5px;position:relative;margin-top:6px}
.tlbar i{position:absolute;top:2px;bottom:2px;width:2px;background:#e5b13c}
/* maquete da janela observada (Pinta) */
.pinta{background:#e9e9e9;border:1px solid #cfcfcf;border-radius:6px;font-size:10px;color:#222;position:relative;width:100%;min-height:360px;display:flex;flex-direction:column;box-shadow:0 8px 30px rgba(0,0,0,.45);overflow:hidden}
.pinta-title{background:#f7f7f7;padding:4px 8px;border-bottom:1px solid #ddd;display:flex;gap:6px;align-items:center}
.pinta-logo{width:10px;height:10px;border-radius:2px;background:#8a4fd8;display:inline-block}
.pinta-menu{background:#f2f2f2;padding:3px 8px;border-bottom:1px solid #ddd;display:flex;gap:10px;color:#333}
.pinta-menu span.hl{background:#cfe3f7;border-radius:3px;padding:0 4px}
.pinta-bar{background:#f2f2f2;padding:4px 8px;border-bottom:1px solid #ddd;display:flex;gap:5px}
.pinta-bar i{width:17px;height:14px;background:#fff;border:1px solid #ccc;border-radius:3px;display:inline-block}
.pinta-body{flex:1;display:flex;gap:8px;padding:8px;background:#d9d9d9;min-height:250px}
.pinta-tools{width:24px;display:flex;flex-direction:column;gap:4px}
.pinta-tools i{height:17px;background:#fff;border:1px solid #c5c5c5;border-radius:3px}
.pinta-canvas{flex:1;position:relative;border:1px solid #b5b5b5;background:linear-gradient(180deg,#cdeaf8 0%,#cdeaf8 30%,#8fb4d6 30%,#8fb4d6 42%,#98a6b4 42%,#98a6b4 47%,#5d93c4 47%,#5d93c4 62%,#ead069 62%,#ead069 100%)}
.pinta-verao{position:absolute;top:9%;left:7%;font-size:26px;font-weight:800;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.4);letter-spacing:1px}
.pinta-sel{position:absolute;left:16%;top:24%;width:36%;height:44%;border:1.5px dashed #1a6fb0}
.pinta-stripe{position:absolute;left:5%;right:5%;top:12%;height:15px;background:repeating-linear-gradient(45deg,#eee7cd 0 8px,#cdc5a8 8px 16px);border:1px solid #b3ac8e;font-size:9px;color:#6b6547;padding-left:6px;line-height:14px}
.pinta-camadas{width:158px;background:#fff;border:1px solid #c5c5c5;border-radius:4px;padding:6px;font-size:10px;color:#333}
.pinta-camadas h4{margin:0 0 6px;font-size:10px;font-weight:600}
.pinta-layer{padding:4px 6px;border:1px solid #e2e2e2;border-radius:3px;margin-bottom:4px;display:flex;gap:6px;align-items:center;background:#fff}
.pinta-layer.on{background:#dceafd;border-color:#9cc3ef}
.pinta-sw{width:16px;height:10px;border-radius:2px;display:inline-block}
.pinta-camfoot{display:flex;gap:4px;margin-top:6px}
.pinta-camfoot i{width:18px;height:14px;border:1px solid #ccc;border-radius:3px;background:#fff;display:inline-block}
.pinta-camfoot i.add{outline:2px solid #2f7fd1;outline-offset:1px}
.pinta-dialogo{position:absolute;left:36%;top:32%;width:225px;background:#fff;border:1px solid #bbb;border-radius:8px;box-shadow:0 10px 26px rgba(0,0,0,.35);padding:10px;font-size:10px;color:#333;z-index:4}
.pinta-dialogo h4{margin:0 0 4px;font-size:11px}
.pinta-slider{position:relative;height:4px;background:#cfd8e3;border-radius:2px;margin:12px 0 16px}
.pinta-slider em{position:absolute;top:-18px;font-style:normal;color:#555}
.pinta-slider i{position:absolute;top:-4px;width:12px;height:12px;border-radius:50%;background:#2f7fd1}
.pinta-prev{display:flex;gap:5px;align-items:center;color:#555}
.pinta-dbtns{display:flex;gap:8px;justify-content:flex-end;margin-top:10px}
.pinta-dbtns b{background:#2f7fd1;color:#fff;border-radius:4px;padding:3px 14px;font-weight:600;position:relative}
.pinta-dbtns b s{position:absolute;left:-9px;top:-7px;width:13px;height:13px;border-radius:50%;background:#e5b13c;color:#222;font-size:8px;text-decoration:none;display:flex;align-items:center;justify-content:center}
.pinta-dbtns span{border:1px solid #bbb;border-radius:4px;padding:3px 10px}
.pinta-status{background:#f2f2f2;border-top:1px solid #ddd;padding:3px 8px;color:#555;display:flex;gap:14px}
`;
const st=document.createElement("style");st.textContent=css;document.head.append(st);

/* ---- trilho esquerdo (estilo das fotos: ícone + rótulo + tecla) ---- */
const RAILPADRAO=[["pasta","Projetos","home",""],["mais","Nova","novaobs","Ctrl+N"],["relogio","Fila","queue",""],["grafo","Grafo","learning-graph",""],["engrenagem","Config.","vault",""],["ajuda","Ajuda","ajuda","F1"]];
function rail(itens){
 const nv=$("nav");if(!nv)return;nv.replaceChildren();
 for(const it of itens){
  const b=mk("button",undefined,"railitem");
  b.append(ic(it.ic),mk("span",it.label,"raillabel"));
  if(it.key)b.append(mk("span",it.key,"railkey"));
  b.onclick=it.fn||(it.go?()=>show(it.go):()=>{});
  nv.append(b);
 }
}
function railPadrao(){rail(RAILPADRAO.map(r=>({ic:r[0],label:r[1],go:r[2],key:r[3]})));}

/* ---- maquete da janela observada (estilo das fotos) ---- */
function pintaMock(o){
 o=o||{};
 const w=mk("div",undefined,"pinta");
 const t=mk("div",undefined,"pinta-title");
 t.append(mk("span",undefined,"pinta-logo"),mk("b","Pinta 2.1.2 — praia_teste.png (cópia de teste)"));
 w.append(t);
 const menu=mk("div",undefined,"pinta-menu");
 for(const m of ["Arquivo","Editar","Exibir","Imagem","Camadas","Ajustes","Efeitos","Complementos","Janela","Ajuda"])menu.append(mk("span",m,o.hlMenu===m?"hl":undefined));
 w.append(menu);
 const bar=mk("div",undefined,"pinta-bar");
 for(let i=0;i<9;i++)bar.append(mk("i"));
 w.append(bar);
 const body=mk("div",undefined,"pinta-body");
 const tools=mk("div",undefined,"pinta-tools");
 for(let i=0;i<11;i++)tools.append(mk("i"));
 body.append(tools);
 const cv=mk("div",undefined,"pinta-canvas");
 cv.append(mk("span","Verão","pinta-verao"));
 if(o.stripe)cv.append(mk("div","conteúdo de fora","pinta-stripe"));
 if(o.sel)cv.append(mk("div",undefined,"pinta-sel"));
 body.append(cv);
 if(o.camadas){
  const p=mk("div",undefined,"pinta-camadas");
  p.append(mk("h4","Camadas"));
  const l1=mk("div",undefined,"pinta-layer"+(o.selLayer===0?" on":""));l1.append(mk("span","","pinta-sw"),mk("span","Texto 'Verão'"));p.append(l1);
  const l2=mk("div",undefined,"pinta-layer"+(o.selLayer===1?" on":""));const sw2=mk("span","","pinta-sw");sw2.style.background="linear-gradient(90deg,#63b3e4,#2f7fb8)";l2.append(sw2,mk("span","Céu e mar"));p.append(l2);
  const l3=mk("div",undefined,"pinta-layer"+(o.selLayer===2?" on":""));const sw3=mk("span","","pinta-sw");sw3.style.background="#ead069";l3.append(sw3,mk("span","Fundo"));p.append(l3);
  const foot=mk("div",undefined,"pinta-camfoot");
  for(let i=0;i<6;i++)foot.append(mk("i",undefined,i===0&&o.camAdd?"add":undefined));
  p.append(foot);
  body.append(p);
 }
 if(o.dialogo){
  const d=mk("div",undefined,"pinta-dialogo");
  d.append(mk("h4","Brilho / Contraste"));
  const s1=mk("div",undefined,"pinta-slider");const e1=mk("em","Brilho");e1.style.left="2%";const k1=mk("i");k1.style.left="70%";s1.append(e1,k1);d.append(s1);
  const s2=mk("div",undefined,"pinta-slider");const e2=mk("em","Contraste");e2.style.left="2%";const k2=mk("i");k2.style.left="48%";s2.append(e2,k2);d.append(s2);
  d.append(mk("label","☐  Prévia","pinta-prev"));
  const db=mk("div",undefined,"pinta-dbtns");
  const ok=mk("b","OK");if(o.contador!==undefined)ok.append(mk("s",String(o.contador)));
  db.append(ok,mk("span","Cancelar"));
  d.append(db);
  body.append(d);
 }
 w.append(body);
 const stt=mk("div",undefined,"pinta-status");
 stt.append(mk("span","Imagem 1280 × 853"),mk("span","Seleção 600 × 400"),mk("span","Cursor 412, 288"),mk("span","100%"));
 w.append(stt);
 return w;
}

/* ================= TELA PERGUNTAS (image77) ================= */
const PERGUNTAS=[
 {q:"Este botão (+) cria uma camada nova vazia logo acima da camada selecionada?",
  sim:"R-021 vira verdade (2 confirmações: demo + sua resposta). As regras R-022, R-023, R-024 (sair, dizer, excluir camada) passam a usar “camada selecionada” como estado.",
  trecho:"trecho 01:12–01:15 · demonstração 2",afeta:"afeta 4 regras"},
 {q:"“Desfocar” na demo 2 abriu diálogo e na demo 3 aplicou direto. Qual das duas é o caminho normal?",
  sim:"A regra guarda os dois caminhos: com diálogo quando o valor é novo, direto quando repete o último. R-033 deixa de ser chute.",
  trecho:"trecho 00:58–01:03 · demonstração 3",afeta:"afeta 2 regras"},
 {q:"No Histórico, clicar num item volta o programa até ele?",
  sim:"R-038 sai da lista de chute e vira regra com 1 confirmação; o trecho 02:44 fica guardado como prova.",
  trecho:"trecho 02:42–02:46 · demonstração 2",afeta:"afeta 2 regras"}
];
let qAtual=0,qResp=0;
function responder(tipo){
 qResp++;
 const s=$("status");
 if(s)s.textContent="Resposta registrada (“"+tipo+"”) · "+qResp+" de 12 respondidas nesta sessão · nunca troco nada sozinho";
 qAtual=(qAtual+1)%PERGUNTAS.length;
 renderPerguntas();
}
function renderPerguntas(){
 rail([
  {ic:"check",label:"Sim",key:"S",fn:()=>responder("sim, é isso")},
  {ic:"xis",label:"Não",key:"N",fn:()=>responder("não")},
  {ic:"lapis",label:"Corrigir",key:"C",fn:()=>responder("corrigir com minhas palavras")},
  {ic:"relogio",label:"Depois",key:"D",fn:()=>responder("responder depois")},
  {ic:"pular",label:"Pular",key:"P",fn:()=>responder("pular")},
  {ic:"tela",label:"Demo",fn:()=>show("novaobs")}
 ]);
 W.replaceChildren();
 const p=PERGUNTAS[qAtual];
 const chips=mk("div",undefined,"qchips");
 chips.append(mk("span","pergunta "+(qAtual+1)+" de 12","qchip"),mk("span",p.trecho,"qchip gray"),mk("span",p.afeta,"qchip gray"));
 W.append(chips);
 const layout=mk("div",undefined,"perg-layout");
 const shot=mk("div",undefined,"perg-shot");
 shot.append(pintaMock({camadas:true,sel:true,selLayer:2,stripe:true,hlMenu:"Camadas",camAdd:true}));
 layout.append(shot);
 const right=mk("div",undefined,"perg-right");
 right.append(mk("h2",p.q,"qquestion"));
 right.append(btn("Sim, é isso",()=>responder("sim, é isso"),"opt opt-green"));
 right.append(btn("+  Não — sempre no topo",()=>responder("não — sempre no topo"),"opt"));
 right.append(btn("A   Corrigir com minhas palavras",()=>responder("corrigir com minhas palavras"),"opt"));
 const row=mk("div",undefined,"optrow");
 row.append(btn("Responder depois",()=>responder("responder depois"),"opt"),btn("Pular",()=>responder("pular"),"opt"));
 right.append(row);
 const noteWrap=mk("div",undefined,"qnote");
 noteWrap.append(mk("div","Pedido de demonstração curta (uma coisa só): selecione a camada Fundo e clique em + mais uma vez.",""),btn("Gravar 10 s agora",()=>show("novaobs"),""));
 right.append(noteWrap);
 layout.append(right);
 W.append(layout);
 const dois=mk("div",undefined,"perg-two");
 const c1=mk("div",undefined,"qcard");c1.append(mk("h3","✓  Se você disser “sim”"),mk("p",p.sim));dois.append(c1);
 const c2=mk("div",undefined,"qcard");c2.append(mk("h3","⊙  Quem manda"),mk("p","Sua resposta fica acima da observação automática. Se um vídeo novo contradisser, eu pergunto de novo — nunca troco sozinho. Cada resposta guarda a versão do programa (Pinta 2.1.2)."));dois.append(c2);
 W.append(dois);
 asidePerguntas();
 if(typeof chrome==="function")chrome("perguntas");
 document.title="RIP · Réplica de Programas — Perguntas · passo 2 de 3";
}
const FILA=[
 ["1 · + camada cria acima da atual ou no topo?","afeta 4 regras · vista 1×","blue"],
 ["2 · Condição: demo 2 > demo 3 em Efeitos > Desfocar","demo 2 abriu diálogo, demo 3 aplicou direto","yellow"],
 ["3 · Sua correção de 15/11 + demo 3","você disse: OK e brilho. Uso o parecer contraste","yellow"],
 ["4 · Nome: “filtro” ou “efeito”?","os dois viram apelido do mesmo nó; qual é o principal?","yellow"],
 ["5 · Histórico: clicar num item volta até ele?","afeta 2 regras · trecho 02:44","yellow"],
 ["6 · Faixa amarela mudou sozinha às 01:20","proposta: conteúdo de fora, sem regra","gray"]
];
function asidePerguntas(){
 const aside=document.querySelector("aside");if(!aside)return;
 aside.querySelectorAll(":scope > .sidepanel").forEach(x=>x.remove()); /* preserva o RIP Companion */
 const f=mk("div",undefined,"sidepanel");
 const fh=mk("div",undefined,"panelhead");
 fh.append(mk("span","FILA DE PERGUNTAS","paneltitle"),mk("span","mais impacto primeiro","panelsub"));
 f.append(fh);
 for(const [tt,sub] of FILA){
  const it=mk("div",undefined,"fila-item");
  it.append(mk("div","● "+tt,"fila-head"));
  it.append(mk("div",sub,"fila-line"));
  f.append(it);
 }
 f.append(mk("div","+ 6 perguntas de baixo impacto escondidas","fila-line"));
 const l=mk("div",undefined,"sidepanel");
 l.append(mk("div","LIMITE DE PERGUNTAS","paneltitle"));
 l.append(mk("div","Perguntar quando a confiança ficar abaixo de","fila-line"));
 const bar=mk("div",undefined,"limbar");bar.append(mk("i"));l.append(bar,mk("div","80% de confiança","panelsub"));
 l.append(mk("div","Durante a gravação nunca interromper; no fim: no máximo 12 por sessão","fila-line"));
 l.append(btn("Ir para as regras",()=>show("knowledge"),"wide"));
 aside.prepend(f,l);
}

/* ================= TELA AJUDA · MODO INSTRUÇÃO F1 (image85) ================= */
const ELEMENTOS=[
 ["1","Ajustes","menu","g","3×"],["2","Salvar","botão ⚠","g","3×"],["3","Desfazer","botão ⚠","g","3×"],
 ["4","Seleção ret.","ferramenta","g","3×"],["5","Área de desenho","painel","g","3×"],["6","Camadas","lista","g","3×"],
 ["7","+ camada","botão ⚠","y","1×"],["8","Excluir camada","botão ⚠","y","2×"],["9","Brilho","controle","g","3×"],
 ["10","OK · “Aplicar”","botão","g","3×"],["11","Cancelar","botão","y","2×"],["12","Histórico","lista","y","2×"],
 ["13","Efeitos","menu","r","1×"],["F","Faixa de atualização","de fora","x","—"]
];
const BALOES=[
 [1,13,1,"Abas na ordem do trabalho: Gravar → Quadro → Ação→efeito → Perguntas → Regras → Réplica → Teste → Melhorias → Exportar."],
 [2,56,4,"Ficha do quadro: demonstração, escala, janela, tema e versão do programa, guardadas em cada quadro."],
 [3,3,20,"! vermelho = ação sem volta (salvar por cima, excluir). Na receita sempre pede sua confirmação."],
 [4,1,46,"Ajustar à mão: Selecionar, Marcar, Nomear, Juntar (só o mesmo), Fora. Cortar trecho. O normal é só responder sim ou não."],
 [5,40,40,"Listrado cinza = conteúdo de fora. Nunca vira regra."],
 [6,74,26,"Elementos achados: nome, tipo, contagem e em quantas demonstrações aparece. Clique para ver a identidade."],
 [7,50,70,"Número + contorno duplo (claro por fora, escuro dentro) aparece onde houve mudança de cor. Cor do número = confiança: verde certo, amarelo conferir, vermelho chute."],
 [8,8,86,"Linha do tempo: só os quadros-chave, antes e depois de cada ação. Clique num trecho para parar até ele."]
];
let balOn=true;
function renderInstrucao(){
 rail([
  {ic:"mira",label:"Selecion.",key:"S"},{ic:"marcador",label:"Marcar",key:"M"},{ic:"letra",label:"Nomear",key:"N"},
  {ic:"juntar",label:"Juntar",key:"J"},{ic:"fora",label:"Fora",key:"F"},{ic:"tesoura",label:"Cortar",key:"C"},
  {ic:"lupa",label:"Zoom",key:"Z"},{ic:"raio",label:"Ação",key:"A"}
 ]);
 W.replaceChildren();
 const chips=mk("div",undefined,"qchips");
 for(const t of ["Demonstração 2","quadro-chave 37 de 112 (de 5.412 gravados)","escala 125%","janela 1180×760","tema claro","Pinta 2.1.2"])chips.append(mk("span",t,"qchip gray"));
 W.append(chips);
 const layout=mk("div",undefined,"instr-layout");
 const stage=mk("div",undefined,"instr-stage");
 stage.append(pintaMock({dialogo:true,camadas:true,sel:true,stripe:true,hlMenu:"Ajustes",contador:10}));
 for(const [n,x,y,txt] of BALOES){
  const b=mk("div",undefined,"balloon");b.dataset.bal="1";
  b.append(mk("span","?","bal-n"),mk("span",txt));
  b.style.left=x+"%";b.style.top=y+"%";
  stage.append(b);
 }
 layout.append(stage);
 W.append(layout);
 const tl=mk("div",undefined,"timeline");
 tl.append(mk("div","Quadros-chave guardados (antes/depois de cada ação):  31   32   33   34   35   36   37   38   39   40   41   42   · vídeo bruto apagado após extração aprovada","fila-line"));
 const bar=mk("div",undefined,"tlbar");
 for(let i=0;i<14;i++){const m=mk("i");m.style.left=(4+i*6.8)+"%";bar.append(m);}
 tl.append(bar);
 W.append(tl);
 asideInstr();
 if(typeof chrome==="function")chrome("ajuda");
 document.title="RIP — Réplica de Imagem de Programas — Modo instrução (F1)";
}
function asideInstr(){
 const aside=document.querySelector("aside");if(!aside)return;
 aside.querySelectorAll(":scope > .sidepanel").forEach(x=>x.remove()); /* preserva o RIP Companion */
 const e=mk("div",undefined,"sidepanel");
 const eh=mk("div",undefined,"panelhead");
 eh.append(mk("span","ELEMENTOS ACHADOS","paneltitle"),mk("span","41 · 14 nesta tela","panelsub"));
 e.append(eh);
 for(const [n,nm,tp,cor,ct] of ELEMENTOS){
  const r=mk("div",undefined,"elemrow");
  r.append(mk("span",n,"n"),mk("span",nm,"nm"),mk("span",tp,"tp"),mk("span","","dt "+cor),mk("span",ct,"ct"));
  e.append(r);
 }
 const m=mk("div",undefined,"sidepanel");
 m.append(mk("div","MODO INSTRUÇÃO","paneltitle"));
 m.append(mk("div","Cada balão explica uma ferramenta desta tela. Em qualquer tela, F1 liga e desliga os balões.","fila-line"));
 const bs=mk("div",undefined,"instrbtns");
 for(const [lbl,v] of [["Gravar","novaobs"],["Ação→efeito","flow"],["Perguntas","perguntas"],["Réplica","code"],["Teste","qa"],["Regras","knowledge"]])bs.append(btn(lbl,()=>show(v)));
 m.append(bs);
 m.append(btn("Fechar ajuda",()=>{balOn=true;show("home");},"wide"));
 aside.prepend(e,m);
}
window.addEventListener("keydown",ev=>{
 if(ev.key==="F1"){
  ev.preventDefault();
  if(window.RIP_VIEW!=="ajuda"){balOn=true;show("ajuda");return;}
  balOn=!balOn;
  document.querySelectorAll(".balloon").forEach(b=>b.style.display=balOn?"":"none");
  const s=$("status");
  if(s)s.textContent=balOn?"Modo instrução ligado — F1 desliga os balões":"Modo instrução desligado — F1 liga os balões";
 }
});

/* ---- intercepta as abas Perguntas (companion) e Ajuda (docs); resto segue como estava ---- */
const prevShow=show;
show=function(v){
 if(v==="perguntas"){renderPerguntas();return;}
 if(v==="ajuda"){renderInstrucao();return;}
 railPadrao();
 prevShow(v);
};
})();
