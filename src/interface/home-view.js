"use strict";
/* Tela 01 — réplica FIEL da foto original do protótipo (image72 do doc mestre, TELAS_V2). */
(function(){
const $=id=>document.getElementById(id);
const W=$("workspace");
const mk=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
const btn=(text,fn,cls)=>{const b=mk("button",text,cls);b.onclick=()=>{try{fn();}catch(e){const s=$("status");if(s)s.textContent=e.message;}};return b;};
const SVG={
 pasta:'<svg viewBox="0 0 14 14"><path d="M1 3.5A1.5 1.5 0 0 1 2.5 2h3l1.2 1.6h4.8A1.5 1.5 0 0 1 13 5.1v5.4A1.5 1.5 0 0 1 11.5 12h-9A1.5 1.5 0 0 1 1 10.5z"/></svg>',
 mais:'<svg viewBox="0 0 14 14"><path d="M6 2h2v4h4v2H8v4H6V8H2V6h4z"/></svg>',
 relogio:'<svg viewBox="0 0 14 14"><circle cx="7" cy="7" r="5.4" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M7 4v3.2l2.2 1.4" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>',
 grafo:'<svg viewBox="0 0 14 14"><circle cx="3" cy="4" r="1.7"/><circle cx="11" cy="3.4" r="1.7"/><circle cx="7" cy="11" r="1.7"/><path d="M4.4 5l2 4.4M4.6 3.8l4.8-.3M10 5.1 8 9.6" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>',
 engrenagem:'<svg viewBox="0 0 14 14"><circle cx="7" cy="7" r="2.1"/><path d="M7 1.2v1.9M7 10.9v1.9M1.2 7h1.9M10.9 7h1.9M2.9 2.9l1.35 1.35M9.75 9.75l1.35 1.35M11.1 2.9 9.75 4.25M4.25 9.75 2.9 11.1" stroke="currentColor" stroke-width="1.3"/></svg>',
 ajuda:'<svg viewBox="0 0 14 14"><circle cx="7" cy="7" r="5.6" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M5.4 5.5a1.7 1.7 0 1 1 2.5 1.5c-.6.35-.9.7-.9 1.4" fill="none" stroke="currentColor" stroke-width="1.3"/><circle cx="7" cy="10.2" r=".8"/></svg>',
 monitor:'<svg viewBox="0 0 16 16"><rect x="1.5" y="2.5" width="13" height="8.5" rx="1.2" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M6 13.5h4M8 11v2.5" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>',
 play:'<svg viewBox="0 0 12 12"><path d="M3.2 1.8 10 6l-6.8 4.2z"/></svg>'
};
const ic=(n,cls)=>{const s=document.createElement("span");s.className="ic "+(cls||"");s.innerHTML=SVG[n];return s;};

/* ---- abas do topo (fiel à foto) ---- */
const ABAS=[["Início","home"],["Gravar","novaobs"],["Quadro","folder"],["Ação → efeito","flow"],["Perguntas","perguntas"],["Regras","knowledge"],["Réplica","code"],["Teste","qa"],["Melhorias","melhorias"],["Grafo","learning-graph"],["Exportar","library"],["Config.","vault"],["Ajuda","ajuda"]];
function buildTabs(){
 if(typeof TABS!=="undefined"){TABS.length=0;for(const [l,v] of ABAS)TABS.push([l,v]);}
 const t=$("tabs");if(!t)return;
 t.replaceChildren();
 for(const [label,view] of ABAS){const b=mk("button",label);b.dataset.view=view;b.onclick=()=>show(view);t.append(b);}
}
function buildRail(){
 const nv=$("nav");if(!nv)return;
 nv.replaceChildren();
 const itens=[[ic("pasta"),"Projetos","home",""],[ic("mais"),"Nova","novaobs","Ctrl+N"],[ic("relogio"),"Fila","queue",""],[ic("grafo"),"Grafo","learning-graph",""],[ic("engrenagem"),"Config.","vault",""],[ic("ajuda"),"Ajuda","ajuda","F1"]];
 for(const [glyph,label,target,key] of itens){
  const b=mk("button",undefined,"railitem");b.dataset.view=target;
  b.append(glyph,mk("span",label,"raillabel"));
  if(key)b.append(mk("span",key,"railkey"));
  b.onclick=()=>show(target);
  nv.append(b);
 }
}
chrome=function(v){
 if(!buildTabs.done){buildTabs();}
 for(const b of document.querySelectorAll("#tabs button"))b.classList.toggle("on",b.dataset.view===v);
 for(const b of document.querySelectorAll("#nav .railitem"))b.classList.toggle("on",b.dataset.view===v);
 const ab=ABAS.find(x=>x[1]===v);
 document.title="RIP — Réplica de Imagem de Programas — "+(ab?ab[0]:document.querySelector('#nav [data-view="'+v+'"],#tabs [data-view="'+v+'"]')?.title||document.querySelector('#tabs [data-view="'+v+'"]')?.textContent.trim()||(typeof v==="string"?v:"Início"));
 const vn=$("viewname");if(vn)vn.textContent=ab?ab[0]:(v||"Início");
};

/* ---- painéis do aside (fiel à foto) ---- */
function sidePanels(){
 const aside=document.querySelector("aside");if(!aside)return;
 /* não apagar o RIP Companion: #observe/#persist/#events são usados por log() em todas as telas */
 aside.querySelectorAll(":scope > .sidepanel").forEach(e=>e.remove());
 if(!aside.querySelector(":scope > details.companion-box")){
  const box=mk("details",undefined,"companion-box");box.append(mk("summary","RIP Companion · observador local"));
  for(const n of [...aside.childNodes])box.append(n);
  aside.append(box);
 }
 const fila=mk("div",undefined,"sidepanel");
 const fh=mk("div",undefined,"panelhead");
 fh.append(mk("span","FILA DE TRABALHO","paneltitle"),mk("span","até 3 pesados por vez","panelsub"));
 fila.append(fh);
 const it1=mk("div",undefined,"fila-item");
 const h1=mk("div",undefined,"fila-head");
 h1.append(mk("span","●","dot blue"),mk("strong","Pinta · demonstração 3"),mk("span","rodando","tag-run"));
 it1.append(h1);
 it1.append(mk("div","1 · OTA leu 5.412 quadros → guardou 112 que mudaram ✓","fila-line"));
 it1.append(mk("div","2 · CIS separou objetos das 112 janelas (agora)","fila-line"));
 it1.append(mk("div","3 · correlação ação → efeito (na fila)","fila-line"));
 const prog=mk("div",undefined,"progress");prog.append(mk("div",undefined,"progress-fill"));
 it1.append(prog);
 const it2=mk("div",undefined,"fila-item");
 const h2=mk("div",undefined,"fila-head");
 h2.append(mk("span","●","dot yellow"),mk("strong","6 perguntas · Bloco de Notas"));
 it2.append(h2);
 it2.append(mk("div","Cada pergunta com o trecho de vídeo de cada uma. Responder agora","fila-line"));
 const it3=mk("div",undefined,"fila-item");
 const h3=mk("div",undefined,"fila-head");
 h3.append(mk("span","●","dot green"),mk("strong","Versões conferidas hoje"));
 it3.append(h3);
 it3.append(mk("div","Pinta 2.1.2 = mesma da gravação · Calculadora 11.2409 = mesma · Notas atualizou para 11.2410 → 3 regras “a reconferir”","fila-line"));
 const it4=mk("div",undefined,"fila-item");
 const h4=mk("div",undefined,"fila-head");
 h4.append(mk("span","●","dot gray"),mk("strong","Gravação interrompida ontem"));
 it4.append(h4);
 it4.append(mk("div","Queda de energia às 22:41 · 31 de 32 pedaços de 10 s salvos; perdeu 1 no fim. Pares ação→efeito incompletos: 1 (pendente).","fila-line"));
 fila.append(it1,it2,it3,it4);
 const gp=mk("div",undefined,"sidepanel");
 gp.append(mk("div","O QUE O GRAFO JÁ SABE","paneltitle"));
 const tb=mk("table",undefined,"grafotab");
 const rows=[["Programas","4 (cada um por versão)"],["Regras confirmadas","54 de 74"],["Calibração geral","regras de 90% acertam 91%"],["Receitas para o executor","9 (3 com ação sem volta)"]];
 for(const [k,v] of rows){const tr=mk("tr");tr.append(mk("td",k),mk("td",v));tb.append(tr);}
 gp.append(tb,btn("Abrir o grafo",()=>show("learning-graph"),"wide"));
 aside.prepend(fila,gp);
}

/* ---- tela Início (fiel à foto) ---- */
home=function(){
 W.replaceChildren();
 const head=mk("div",undefined,"home-head");
 const ht=mk("div",undefined,"home-headtext");
 ht.append(mk("h1","Programas observados"),mk("p","O RIP aprende um programa vendo você usar: grava a janela, propõe o que cada botão faz, você confirma, ele gera a réplica e testa."));
 const hb=mk("div",undefined,"home-headbtn");
 hb.append(btn("Nova observação",()=>show("novaobs"),"primary"),btn("Importar vídeo ou prints",()=>show("image")),btn("Preparar dossiê multimídia",()=>show("brief")));
 head.append(ht,hb);W.append(head);
 const steps=mk("div",undefined,"stepsrow");
 const st=[
  ["1","Gravar","Só a janela escolhida, com mouse e teclado no mesmo relógio. Pausa sozinha em senha ou troca de janela."],
  ["2","Responder sim ou não","O RIP pergunta “este botão faz isto?” no fim da gravação, mostrando o trecho exato."],
  ["3","Gerar e testar","Réplica fiel primeiro, testada numa demonstração que ele nunca viu. Melhorias depois, uma por uma."]
 ];
 for(const [n,t,d] of st){
  const c=mk("div",undefined,"stepcard");
  c.append(mk("span",n,"stepnum"));
  const tx=mk("div",undefined,"steptext");
  tx.append(mk("strong",t),mk("p",d));
  c.append(tx);
  steps.append(c);
 }
 W.append(steps);
 const grid=mk("div",undefined,"proggrid");
 const progs=[
  ["Pinta 2.1.2","editor de imagem livre","MIT · pode replicar; distribuir","tag-green",
   "3 demonstrações + 1 separada para teste","41 elementos · 23 regras",
   [["17 certas","green"],["4 conferir","yellow"],["2 chute","red"]],
   "Réplica v3 passou 88% no teste cego (meta 85%)","Abrir quadro","folder"],
  ["Calculadora 11.2409","app do Windows 11","Termos Microsoft · só estudo","tag-yellow",
   "2 demonstrações","34 elementos · 29 regras",
   [["25 certas","green"],["3 conferir","yellow"],["1 chute","red"]],
   "Réplica bloqueada pela licença · receita de uso pronta","Ver regras","knowledge"],
  ["Bloco de Notas 11.2410","app do Windows 11","Termos Microsoft · só estudo","tag-yellow",
   "1 demonstração","19 elementos · 8 regras",
   [["3 certas","green"],["3 conferir","yellow"],["2 chute","red"]],
   "6 perguntas esperando sua resposta","Responder","perguntas"],
  ["Central do Vendedor","site no navegador (loja)","Termos proíbem robôs · só guia","tag-red",
   "2 demonstrações","27 elementos · 14 regras",
   [["9 certas","green"],["4 conferir","yellow"],["1 chute","red"]],
   "Vira guia passo a passo para você fazer à mão","Ver guia","docs"]
 ];
 for(const [name,desc,lic,licCls,lin1,lin2,stats,line,cta,target] of progs){
  const c=mk("div",undefined,"progcard");
  const top=mk("div",undefined,"prog-top");
  const tt=mk("div",undefined,"prog-title");
  tt.append(ic("monitor","prog-ic"),mk("div",undefined,"prog-names"));
  tt.lastChild.append(mk("strong",name),mk("div",desc,"prog-desc"));
  top.append(tt,mk("span",lic,"lictag "+licCls));
  c.append(top);
  c.append(mk("div",lin1,"prog-line"));
  c.append(mk("div",lin2,"prog-line bold"));
  const stl=mk("div",undefined,"prog-stats");
  for(const [txt,cor] of stats)stl.append(mk("span","● "+txt,"stat dot-"+cor));
  c.append(stl);
  c.append(mk("div",line,"statline"));
  const bwrap=mk("div",undefined,"prog-actions");
  const b=btn(cta,()=>show(target),"primary");
  b.prepend(ic("play"));
  bwrap.append(b);
  c.append(bwrap);
  grid.append(c);
 }
 const examples=mk("details");examples.append(mk("summary","Exemplos de demonstração"),grid);W.append(examples);
 sidePanels();
 const f=$("status");
 if(f){f.replaceChildren();
  f.append(mk("span","processador (placa de vídeo: opcional, desligada)"),mk("span","RAM do RIP · até 3 processos pesados por vez"),mk("span","",""),mk("span","nenhum modelo de IA dentro do programa","fim"));
  try{let s={nodes:0,edges:0};try{s=LG.summary(learningGraph);}catch(e){}
   f.children[2].textContent="grafo: "+s.nodes+" nós · "+s.edges+" arestas";}catch(e){}
 }
};
buildTabs();
buildRail();
})();
