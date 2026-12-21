"use strict";
/* Integração final da interface (carregado por último, antes de hash-jump.js).
   - Mantém as telas fiéis às fotos do doc (Início, Nova observação, Perguntas, Modo instrução).
   - Devolve acesso a TODAS as ferramentas da versão completa (alpha.2–28 + Academia 56 cursos + grafo),
     ao Clonador, ao GitHub e às Melhorias, pelo trilho lateral e pela tela "Ferramentas".
   - Pendências do inventário 19/12: tema claro/escuro e tamanho de fonte ajustável (acessibilidade).
   - Abre na Tela 01 depois que todas as views estão carregadas. */
(function(){
if(typeof show!=="function")return;
const $=id=>document.getElementById(id);
const mk=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
const btn=(text,fn,cls)=>{const b=mk("button",text,cls);b.onclick=()=>{try{fn();}catch(e){const s=$("status");if(s)s.textContent=e.message;}};return b;};
const W=$("workspace");
const store={get(k,d){try{const v=localStorage.getItem(k);return v===null?d:v;}catch(_){return d;}},set(k,v){try{localStorage.setItem(k,String(v));}catch(_){}}};

/* ---- preferências de acessibilidade ---- */
function aplicarPrefs(){
 const claro=store.get("rip.tema","escuro")==="claro";
 document.body.classList.toggle("tema-claro",claro);
 const z=Math.min(1.4,Math.max(0.8,Number(store.get("rip.zoom","1"))||1));
 document.body.style.zoom=String(z);
}
function zoom(d){const z=Math.min(1.4,Math.max(0.8,(Number(store.get("rip.zoom","1"))||1)+d));store.set("rip.zoom",z.toFixed(2));aplicarPrefs();}
function alternarTema(){store.set("rip.tema",store.get("rip.tema","escuro")==="claro"?"escuro":"claro");aplicarPrefs();}

/* ---- grupos de ferramentas da versão completa ---- */
const GRUPOS=[
 ["Clonar e reconstruir",["image","video","folder","web","clone","source","ast","architecture","library","code","monaco"]],
 ["Automação e lógica",["flow","n8n","batch","sim","formula","debug","math"]],
 ["Dados",["data","sql","joins"]],
 ["Testes e qualidade",["qa","benchmark","guard","melhorias"]],
 ["Aprendizado e memória",["learning-graph","cognitive","companion","knowledge","memory","retrieval","semantic","neural","ollama","queue","history"]],
 ["Ensino",["lessons","docs"]],
 ["Sistema",["github","vault"]]
];
const EXTRA=[["Clonador de código · Modo Pasta","clone"],["GitHub · conectar e publicar","github"],["Melhorias de código · pontos","melhorias"]];
function todas(){const l=(typeof RIP_FERRAMENTAS!=="undefined"?RIP_FERRAMENTAS.slice():[]);for(const e of EXTRA)if(!l.some(x=>x[1]===e[1]))l.push(e);return l.filter(x=>!["melhorias","github","lessons","history","queue","qa","flow","learning-graph","vault"].includes(x[1]));}

function ferramentas(){
 W.replaceChildren();
 W.append(mk("h1","Ferramentas"),mk("p","Tudo o que o RIP já tem implementado (versão completa do repositório). As telas do protótipo do documento ficam nas abas do topo; aqui estão as bancadas de trabalho."));
 const l=todas(),usados=new Set();
 for(const [titulo,ids] of GRUPOS){
  const itens=ids.map(id=>l.find(x=>x[1]===id)).filter(Boolean);if(!itens.length)continue;
  W.append(mk("h2",titulo));const g=mk("div",undefined,"grid");
  for(const [label,id] of itens){usados.add(id);g.append(btn(label,()=>show(id),"toolbtn"));}
  W.append(g);
 }
 const resto=l.filter(x=>!usados.has(x[1])&&!/^\d+$/.test(x[1]));
 if(resto.length){W.append(mk("h2","Outras"));const g=mk("div",undefined,"grid");for(const [label,id] of resto)g.append(btn(label,()=>show(id),"toolbtn"));W.append(g);}
 const cat=l.filter(x=>/^\d+$/.test(x[1]));
 if(cat.length){W.append(mk("h2","Catálogo dos estúdios ("+cat.length+")"));const g=mk("div",undefined,"grid");for(const [label,id] of cat)g.append(btn(label,()=>show(id),"toolbtn"));W.append(g);}
 const a=mk("div",undefined,"card");
 a.append(mk("h2","Acessibilidade"),mk("p","Tema e tamanho do texto ficam salvos neste computador."),btn("Alternar tema claro/escuro",alternarTema),btn("Texto maior (A+)",()=>zoom(0.1)),btn("Texto menor (A−)",()=>zoom(-0.1)),btn("Tamanho padrão",()=>{store.set("rip.zoom","1");aplicarPrefs();}));
 W.append(a);
 if(typeof chrome==="function")try{chrome("ferramentas");}catch(_){}
}

/* ---- trilho: itens extras sempre presentes ---- */
const EXTRAS_RAIL=[["Melhorias","melhorias"],["Clonador","clone"],["GitHub","github"],["Ferram.","ferramentas"]];
function railExtras(v){
 const nv=$("nav");if(!nv)return;
 nv.querySelectorAll(".railextra").forEach(e=>e.remove());
 if(!nv.querySelector(".railitem"))return; /* telas com trilho próprio (Perguntas) */
 const ref=[...nv.querySelectorAll(".railitem")].find(x=>x.dataset.view==="vault")||null;
 for(const [label,id] of EXTRAS_RAIL){
  if(nv.querySelector('.railitem[data-view="'+id+'"]:not(.railextra)'))continue;
  const b=mk("button",undefined,"railitem railextra");b.dataset.view=id;b.append(mk("span",label,"raillabel"));b.onclick=()=>show(id);nv.insertBefore(b,ref);
 }
 for(const b of nv.querySelectorAll(".railitem"))b.classList.toggle("on",b.dataset.view===v);
}

const prev=show;
show=function(v){
 window.RIP_VIEW=v;
 if(!["home","perguntas","ajuda"].includes(v)){const as=document.querySelector("aside");if(as)as.querySelectorAll(":scope > .sidepanel").forEach(x=>x.remove());}
 prev(v); /* sempre passa pela cadeia: restaura o trilho padrão e limpa a área */
 if(v==="ferramentas"){ferramentas();const vn=$("viewname");if(vn)vn.textContent="Ferramentas";document.title="RIP — Réplica de Imagem de Programas — Ferramentas";}
 railExtras(v);
};

window.addEventListener("keydown",ev=>{
 if((ev.ctrlKey||ev.metaKey)&&!ev.shiftKey&&(ev.key==="n"||ev.key==="N")){ev.preventDefault();show("novaobs");}
 else if((ev.ctrlKey||ev.metaKey)&&(ev.key==="+"||ev.key==="=")){ev.preventDefault();zoom(0.1);}
 else if((ev.ctrlKey||ev.metaKey)&&ev.key==="-"){ev.preventDefault();zoom(-0.1);}
});

aplicarPrefs();
const h=(location.hash||"").replace("#","");
if(!h)show("home");
})();
