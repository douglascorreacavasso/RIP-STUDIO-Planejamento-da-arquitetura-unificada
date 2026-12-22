"use strict";
/* Tela Melhorias — análise de código, auto-teste, estresse e aulas com sistema de pontos embutido.
   Carregada depois de app.js: intercepta show("melhorias"); pontos persistidos em localStorage. */
(function(){
if(typeof RIPMelhorias!=="function"||typeof show!=="function")return;
const $=id=>document.getElementById(id);
const W=$("workspace");
const M=RIPMelhorias({
 read:()=>{try{return JSON.parse(localStorage.getItem("rip-pontos-v1"));}catch(e){return null;}},
 write:d=>localStorage.setItem("rip-pontos-v1",JSON.stringify(d))
});
const mk=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
const btn=(text,fn,cls)=>{const b=mk("button",text,cls);b.onclick=()=>{try{fn();}catch(e){const s=$("status");if(s)s.textContent=e.message;}};return b;};
const prevShow=show;
show=function(v){if(v==="melhorias"){render();return;}prevShow(v);};
try{
 if(typeof TABS!=="undefined"&&!TABS.some(t=>t[1]==="melhorias"))TABS.push(["Melhorias","melhorias"]);
 const nv=$("nav");
 if(nv&&!nv.querySelector('[data-view="melhorias"]')){
  const b=mk("button",undefined,"railitem");b.dataset.view="melhorias";b.append(mk("span","Melhorias","raillabel"));b.onclick=()=>show("melhorias");
  let ref=null;for(const x of nv.querySelectorAll(".railitem"))if(x.dataset.view==="vault")ref=x;
  nv.insertBefore(b,ref||null);
 }
}catch(e){}
const CODE_LIMPO='"use strict";\nfunction soma(a,b){\n return a + b;\n}\n';
const feito={};

function render(){
 W.replaceChildren();
 const head=mk("div",undefined,"home-head");
 const ht=mk("div",undefined,"home-headtext");
 ht.append(mk("h1","Melhorias"),mk("p","Análise do código, auto-teste, teste de estresse e aulas — com sistema de pontos embutido. Tudo roda neste computador."));
 head.append(ht);W.append(head);
 const st=M.load();
 const placar=mk("div",undefined,"card");
 const pTxt=mk("strong",st.pontos+" pontos · nível "+M.nivel(st.pontos));
 placar.append(mk("div","PLACAR","side-sub"),pTxt,mk("div","+100 pontos = próximo nível · aulas valem 40–60 pontos · nada é enviado para fora","ex-note"));
 W.append(placar);
 if(window.Oficina){
  const box=mk("section",undefined,"card"),log=mk("div"),state=mk("p","Consulta e arena do mod instalado na copia. Nao altera o original nem promove o selo anterior.")
  const probe=btn("Conferir copia do Dungeon",async()=>{
   try{const r=await Oficina.call("dungeon-rodada75-identificar",{});log.replaceChildren()
    log.append(mk("p",r.executavel+" / "+r.mod+" | selo historico "+(r.historico?r.historico.certas+"/"+r.historico.total:"sem selo")))
    for(const f of r.pendencias)log.append(mk("p","Pendente: "+f))
   }catch(e){state.textContent=e.message}
  })
  const run=btn("Rodar arena nova da copia",async()=>{
   run.disabled=true
   try{const r=await Oficina.call("dungeon-rodada75-arena",{});state.textContent=r?(r.ok?"Arena concluida: ":"Arena nao aprovada: ")+r.certas+"/"+r.total+". "+r.motivo+" Evidencia: "+r.pasta+" ("+r.fotos+" fotos). Novos requisitos nao homologados.":"Arena cancelada."}
   catch(e){state.textContent=e.message}finally{run.disabled=false}
  })
  box.append(mk("h2","Dungeon Tycoon | oficina da copia"),state,probe,run,log);W.append(box)
 }
 const cols=mk("div",undefined,"obs-cols");
 /* 1 · análise */
 const c1=mk("div",undefined,"card obscol");
 c1.append(mk("h2","1 · Análise de código"));
 const ta=mk("textarea");ta.rows=8;ta.placeholder="Cole aqui o código (JavaScript) que quer melhorar…";
 const achados=mk("div",undefined,"achados");
 c1.append(ta,btn("Analisar código",()=>{
  const f=M.analyze(ta.value);
  achados.replaceChildren();
  if(!f.length)achados.append(mk("p","Nenhum achado — nota 100.","tag tag-green"));
  else{
   achados.append(mk("p","Nota do código: "+M.nota(ta.value)+"/100 · "+f.length+" achado(s)","prog-desc"));
   for(const a of f.slice(0,60)){
    const row=mk("div",undefined,"obs-flag");
    row.append(mk("span",a.severidade,"tag "+(a.severidade==="alta"?"tag-red":(a.severidade==="media"?"tag-yellow":"tag-green"))),mk("span","["+a.regra+"] "+a.msg+(a.linha?" (linha "+a.linha+")":"")+" → "+a.sugestao,"fila-line"));
    achados.append(row);
   }
  }
  if(!feito.analise&&f.length){feito.analise=1;const r=M.addPoints("analisou código com achados",5,Date.now());pTxt.textContent=r.pontos+" pontos · nível "+r.nivel;}
  try{if(typeof learn==="function")learn({kind:"evidence",topic:"melhorias:analise"});}catch(e){}
 },"primary"),achados);
 cols.append(c1);
 /* 2 · auto-teste e estresse */
 const c2=mk("div",undefined,"card obscol");
 c2.append(mk("h2","2 · Auto-teste e estresse"));
 const res=mk("div",undefined,"achados");
 c2.append(btn("Rodar auto-teste do modo",()=>{
  const r=M.selfTest([
   {name:"análise rejeita não-texto",fn:()=>{try{M.analyze(42);return false;}catch(e){return true;}}},
   {name:"estresse rejeita não-função",fn:()=>{try{M.stress(null);return false;}catch(e){return true;}}},
   {name:"análise acha var no código ruim",fn:()=>M.analyze("var x=1;\n").some(a=>a.regra==="var")},
   {name:"nota do código limpo é 100",fn:()=>M.nota(CODE_LIMPO)===100},
   {name:"pontos persistem (soma +1)",fn:()=>{const a=M.load().pontos;M.addPoints("smoke do auto-teste",1,Date.now());return M.load().pontos===a+1;}}
  ]);
  res.replaceChildren();
  res.append(mk("p","Auto-teste: "+r.passou+"/"+r.total+" aprovados",r.ok?"tag tag-green":"tag tag-red"));
  for(const f2 of r.falhas)res.append(mk("div","FALHOU "+f2.name+": "+f2.error,"fila-line"));
  if(r.ok&&!feito.autoteste){feito.autoteste=1;const p=M.addPoints("auto-teste aprovado",10,Date.now());pTxt.textContent=p.pontos+" pontos · nível "+p.nivel;}
 }));
 c2.append(btn("Teste de estresse (2.000 repetições)",()=>{
  const f=n=>{let s=0;for(let i=0;i<300;i++)s+=(n%i)+i;return s;};
  const r=M.stress(f,{repetitions:2000,budgetMs:1500});
  res.replaceChildren();
  res.append(mk("p","Estresse: "+r.runs+" execuções em "+r.totalMs+" ms (média "+r.avgMs+" ms/"+(r.degradacao!==null?" · degradação "+r.degradacao+"x":" · estável")+")",r.ok?"tag tag-green":"tag tag-red"));
  if(r.ok&&!feito.estresse){feito.estresse=1;const p=M.addPoints("estresse aprovado",15,Date.now());pTxt.textContent=p.pontos+" pontos · nível "+p.nivel;}
 }),res);
 cols.append(c2);
 /* 3 · aulas com pontos */
 const c3=mk("div",undefined,"card obscol");
 c3.append(mk("h2","3 · Aulas (ganhe pontos)"));
 for(const a of M.aulas()){
  const done=M.aulaConcluida(a.id);
  const box=mk("div",undefined,"fila-item");
  const h=mk("div",undefined,"fila-head");
  h.append(mk("span","●","dot "+(done?"green":"blue")),mk("strong",a.titulo),mk("span","+"+a.pontos+" pts","tag "+(done?"tag-green":"tag-yellow")));
  box.append(h);
  for(const p of a.passos)box.append(mk("div","· "+p,"fila-line"));
  if(done)box.append(mk("div","concluída — pontos já creditados","fila-line"));
  else box.append(btn("Concluir aula (+"+a.pontos+")",()=>{
   const r=M.completarAula(a.id,Date.now());
   pTxt.textContent=r.pontos+" pontos · nível "+r.nivel;
   try{if(typeof learn==="function")learn({kind:"evidence",topic:"melhorias:aula-"+a.id});}catch(e){}
   render();
  }));
  c3.append(box);
 }
 cols.append(c3);
 W.append(cols);
 /* histórico */
 const hist=M.load().historico.slice(-10).reverse();
 if(hist.length){
  W.append(mk("h2","Últimos lançamentos de pontos"));
  const card=mk("div",undefined,"card");
  for(const h of hist)card.append(mk("div","+"+h.pontos+" · "+h.motivo+" · "+new Date(h.at).toLocaleString(),"fila-line"));
  W.append(card);
 }
 W.append(mk("div","A análise é de regras locais (var, ==, linhas longas, duplicação, funções longas, aninhamento, TODO). Ela orienta; quem aprova a melhoria é você.","ex-note big"));
}
})();
