"use strict";
/* Clonador · modo navegador/plugin (pedido do Doug, 20/12/2026).
   Cole o atalho do navegador → o RIP acha o navegador e os perfis → pergunta:
   usar o NAVEGADOR ou um PLUGIN? → lista as extensões → dossiê, aula, receita e grafo da escolhida. */
(function(){
if(typeof show!=="function")return;
const $=id=>document.getElementById(id);
const mk=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
const say=t=>{const s=$("status");if(s)s.textContent=t;};
const act=(text,fn,cls)=>{const b=mk("button",text,cls);b.onclick=async()=>{try{await fn();}catch(e){say("Navegador/plugin: "+String(e&&e.message||e).replace(/^Error invoking remote method '[^']+': (Error: )?/,""));}};return b;};
let scan=null,modo=null,doss=null,comp=null,arenaR=null,origem=null;

function render(host){
 host.replaceChildren();
 host.append(mk("h2","Navegador ou plugin"),mk("p","Cole o atalho do navegador (ex.: C:\\Users\\Douglas\\Desktop\\Navegador Opera.lnk). O RIP acha o navegador, os perfis e as extensões sozinho."));
 const inp=mk("input");inp.placeholder="Atalho .lnk ou opera.exe / chrome.exe / msedge.exe";inp.style.minWidth="460px";if(scan)inp.value=scan._input||"";
 host.append(inp,act("Ler atalho",async()=>{if(!window.RIPLocalBrowser)throw Error("IPC indisponível nesta janela");scan=await RIPLocalBrowser.scan(inp.value.trim());scan._input=inp.value.trim();modo=null;doss=null;say("Navegador: "+scan.browser.name);render(host);}));
 if(!scan)return;
 const nExt=scan.profiles.reduce((s,p)=>s+p.extensions.length,0);
 host.append(mk("p",scan.browser.name+" · "+scan.exe+" · "+scan.profiles.length+" perfil(is) · "+nExt+" extensão(ões)"));
 if(scan.aviso)host.append(mk("p",scan.aviso));
 const q=mk("div",undefined,"row");
 q.append(mk("strong","Você deseja usar o navegador ou algum plugin específico dele?"),act("Navegador",async()=>{modo="navegador";doss=null;render(host);}),act("Plugin",async()=>{modo="plugin";doss=null;render(host);}));
 host.append(q);
 if(modo==="navegador"){
  host.append(mk("p","Programa: "+scan.exe+" — analise a pasta dele no Clonador acima (Analisar caminho no disco) para o dossiê do executável."));
  for(const p of scan.profiles)host.append(mk("p","Perfil "+p.name+" · "+p.path));
 }
 if(modo==="plugin"&&!doss){
  for(const p of scan.profiles){
   host.append(mk("h3","Perfil "+p.name));
   const g=mk("div",undefined,"grid");
   for(const x of p.extensions){
    const c=mk("div",undefined,"card");
    c.append(mk("strong",x.name),mk("p","v"+x.version+" · "+x.locationLabel+(x.enabled?"":" · desativada")),mk("p",x.id));
    c.append(act("Clonar este plugin",async()=>{if(!x.dir)throw Error("Pasta da extensão não encontrada no disco");origem={id:x.id,perfil:p.path};const r=await RIPLocalBrowser.dossier(x.dir);doss=r.dossie;try{if(typeof learn==="function")learn({kind:"evidence",topic:"extensao:"+(doss.curto||doss.nome).slice(0,60),evidence:doss.motor.length+" peças de motor"});}catch(_){}say("Dossiê pronto: "+doss.nome);render(host);}));
    g.append(c);
   }
   host.append(g);
  }
 }
 if(doss){
  host.append(mk("h3","Dossiê · "+doss.nome+" v"+doss.versao),mk("p",doss.licenca));
  host.append(mk("h3","Motor"));for(const m of doss.motor)host.append(mk("p","· "+m));
  host.append(mk("h3","Aula"));for(const s of doss.aula.passos)host.append(mk("p",s));
  host.append(mk("h3","Receita para reproduzir com código próprio"));
  for(const r of doss.receita)host.append(mk("p",(r.presente?"✓ ":"· ")+r.peca+" — "+r.como));
  const outras=scan.profiles.flatMap(p=>p.extensions).filter(x=>x.dir&&x.dir!==doss.pasta);
  if(outras.length){
   const sel=mk("select");for(const x of outras){const o=mk("option",x.name+" v"+x.version);o.value=x.dir;sel.append(o);}
   const mine=outras.find(x=>/baixar/i.test(x.name));if(mine)sel.value=mine.dir;
   const row=mk("div",undefined,"row");row.append(mk("strong","Comparar com:"),sel,act("Arena (prova real)",async()=>{if(!origem)throw Error("Escolha a extensão original na lista");const st=origem.perfil+(origem.perfil.includes("\\")?"\\":"/")+"Local Extension Settings"+(origem.perfil.includes("\\")?"\\":"/")+origem.id;arenaR=await RIPLocalBrowser.arena(sel.value,st);try{if(typeof learn==="function")learn({kind:"evidence",topic:"arena:"+(doss.curto||doss.nome).slice(0,40),evidence:(arenaR.aprovado?"APROVADO":"REPROVADO")+" "+arenaR.passos.filter(p=>!p.ok).map(p=>p.nome).join("; ").slice(0,150)});}catch(_){}say("Arena: "+(arenaR.aprovado?"APROVADO":"REPROVADO"));render(host);}),act("Comparar motores",async()=>{comp=await RIPLocalBrowser.compare(doss.pasta,sel.value);try{if(typeof learn==="function")learn({kind:"evidence",topic:"comparacao:"+(doss.curto||doss.nome).slice(0,40),evidence:comp.resumo.slice(0,180)});}catch(_){}say(comp.resumo);render(host);}));
   host.append(row);
  }
  if(arenaR){host.append(mk("h3","Arena — "+(arenaR.aprovado?"APROVADO":"REPROVADO")),mk("p","Gabarito gravado pela original: "+arenaR.gabarito.titulo+" · "+arenaR.gabarito.cdn+" · "+arenaR.gabarito.itens+" qualidades"));for(const p of arenaR.passos)host.append(mk("p",(p.ok?"✔ ":"✖ ")+p.nome+(p.detalhe?" — "+p.detalhe:"")));}
  if(comp){
   host.append(mk("h3","Por que um acha e o outro não"),mk("p",comp.resumo));
   for(const l of comp.lacunas){const c=mk("div",undefined,"card");c.append(mk("strong",(l.regra?"Regra do projeto · ":"Peso "+l.peso+" · ")+l.aspecto),mk("p","Original: "+l.original),mk("p","Minha: "+l.meu),mk("p",l.efeito),mk("p","Correção: "+l.correcao));host.append(c);}
   if(comp.iguais.length)host.append(mk("p","Iguais nos pontos medidos: "+comp.iguais.join(", ")));
  }
  host.append(act("Baixar dossiê (JSON)",async()=>{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(doss,null,1)],{type:"application/json"}));a.download="dossie-extensao.json";a.click();}),act("Voltar à lista",async()=>{doss=null;render(host);}));
 }
}
const prev=show;
show=function(v){
 prev(v);
 if(v==="clone"){const w=$("workspace");const host=mk("section",undefined,"card");host.id="navegador-plugin";w.append(host);render(host);}
};
})();
