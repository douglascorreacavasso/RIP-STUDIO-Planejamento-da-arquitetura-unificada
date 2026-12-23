(function(root){"use strict";
const R=root.RIPLogicLab;
function el(t,text,cls){const p=document.createElement(t);if(text!==undefined)p.textContent=text;if(cls)p.className=cls;return p;}
function btn(label,fn,id){let b=el("button",label);if(id)b.id=id;b.addEventListener("click",fn);return b;}
const mapSyntax={
"Sequência":"Python: move(\"E\"); JavaScript: move(\"E\"); — chamadas fornecidas pelo simulador.",
"Laço for":"Python: for i in range(n): …  ·  JS: for (let i=0; i<n; i++) { … }",
"Condicional":"Python: if condição: … else: …  ·  JS: if (condição) { … } else { … }",
"Variáveis":"Python: n = 4  ·  JS: let n = 4; (nomes e valores).",
"Enquanto":"Python: while condição: …  ·  JS: while (condição) { … }",
"Funções":"Python: def rotina(): …  ·  JS: function rotina() { … }",
"Funções e while":"Python: def e while  ·  JS: function e while (condição) { … }"
};
function mount(host,opts={}){let progress=R.progress(root.localStorage),selected=R.levels[0],timer=null,runner=null,paused=false;
 const shell=el("section",undefined,"logic-lab");shell.dataset.ripLogicLab="1";host.replaceChildren(shell);
 function stop(){if(timer!==null){clearTimeout(timer);timer=null;}paused=true;}
 const top=el("div",undefined,"logic-top");const back=btn("← Voltar ao Modo Aula",()=>{stop();opts.back?.();},"logic-back");const topTitles=el("div");topTitles.append(el("span","RIP STUDIO • MODO AULA","logic-kicker"),el("h1","Aprenda programando"));top.append(back,topTitles,el("span","Laboratório local · sem rede","logic-local"));shell.append(top);
 const picks=el("div",undefined,"logic-modes");const content=el("div",undefined,"logic-content");shell.append(picks,content);
 function tabs(){picks.replaceChildren();for(const [key,m] of Object.entries(R.modes)){let b=btn(m.label+"  "+progress.count(key)+"/6",()=>{if(selected.mode===key)return;choose(R.levels.find(l=>l.mode===key));},"logic-mode-"+key);b.className="logic-mode";b.setAttribute("aria-pressed",String(selected.mode===key));picks.append(b);}}
 function choose(l){stop();selected=l;runner=null;tabs();render();}
 function render(){content.replaceChildren();const m=R.modes[selected.mode],header=el("div",undefined,"logic-head");header.append(el("p",m.description));const lessonBar=el("div",undefined,"logic-lessonbar");for(const [i,l] of R.levels.filter(x=>x.mode===selected.mode).entries()){const b=btn((progress.get(l.id)?"✓ ":"")+(i+1)+" · "+l.title,()=>choose(l),"logic-lesson-"+l.id);b.setAttribute("aria-pressed",String(l.id===selected.id));lessonBar.append(b);}header.append(lessonBar);
 const intro=el("div",undefined,"logic-intro");intro.append(el("span",selected.topic,"logic-kicker"),el("h2",selected.title),el("p",selected.goal));const hint=el("p","","logic-hint");hint.hidden=true;const hintB=btn("Pista",()=>{hint.hidden=!hint.hidden;hintB.textContent=hint.hidden?"Pista":"Ocultar pista";},"logic-hint");hint.textContent=selected.hint;intro.append(hintB,hint);header.append(intro);content.append(header);
 const col=el("div",undefined,"logic-columns"),pane=el("div",undefined,"logic-pane"),stage=el("div",undefined,"logic-pane");col.append(pane,stage);content.append(col);pane.append(el("h3","Seu programa"),el("p","Linguagem didática: comandos semelhantes a Python. Quatro espaços nos blocos. Não executa Python real.","logic-muted"));
 const editor=el("textarea");editor.id="logic-code";editor.spellcheck=false;editor.setAttribute("aria-label","Editor de programa do laboratório");editor.value="# Escreva seu programa aqui\n";pane.append(editor);
 const add=el("div",undefined,"logic-insert");m.commands.forEach(c=>add.append(btn(c,()=>{editor.setRangeText(c,editor.selectionStart,editor.selectionEnd,"end");editor.focus();})));pane.append(add);
 const bar=el("div",undefined,"logic-controls");const run=btn("▶ Executar",()=>runLoop(),"logic-run"),step=btn("Avançar 1 passo",()=>one(),"logic-step"),pause=btn("Pausar",()=>{stop();feedback.textContent="Pausado · prossiga com executar ou passo.";update();},"logic-pause"),reset=btn("Reiniciar estado",()=>{stop();runner=null;feedback.textContent="Estado reiniciado. Seu código foi preservado.";update();},"logic-reset");bar.append(run,step,pause,reset);pane.append(bar,el("p","Atalhos: Ctrl+Enter executa; F10 avança um passo. Edite e reinicie para testar de novo.","logic-muted"),el("p",mapSyntax[selected.topic]||mapSyntax.Sequência,"logic-syntax"));
 const scene=el("div",undefined,"logic-scene");scene.id="logic-scene";stage.append(el("h3","Simulador educativo"),scene);const feedback=el("div","Escreva um programa e execute.","logic-feedback");feedback.id="logic-feedback";feedback.setAttribute("role","status");feedback.setAttribute("aria-live","polite");stage.append(feedback);
 const next=btn("Próxima lição →",()=>{const arr=R.levels.filter(l=>l.mode===selected.mode);const n=arr[arr.findIndex(l=>l.id===selected.id)+1];if(n)choose(n);},"logic-next");stage.append(next);
 function init(){if(runner)return true;try{runner=R.start(selected.id,editor.value);return true;}catch(e){feedback.textContent=e.message;feedback.dataset.status="error";return false;}}
 function one(){stop();if(init())runner.step();update();}
 function runLoop(){if(timer!==null)return;if(!init()){update();return;}paused=false;function tick(){timer=null;if(paused||!shell.isConnected)return;runner.step();if(["ready","running"].includes(runner.state.status))timer=setTimeout(tick,120);update();}tick();}
 editor.addEventListener("keydown",e=>{if(e.ctrlKey&&e.key==="Enter"){e.preventDefault();runLoop();}if(e.key==="F10"){e.preventDefault();one();}});
 editor.addEventListener("input",()=>{if(runner){stop();runner=null;feedback.textContent="Código alterado. Recomece a execução.";update();}});
 function update(){const s=runner?.state||{map:selected.map?.map(s=>s.split(""))||[],x:0,y:0,queue:selected.queue?[...selected.queue]:[],bins:{A:0,B:0},steps:0,harvested:0,stars:0,status:"ready",line:0};scene.replaceChildren();
 if(selected.mode==="factory"){const belt=el("div",undefined,"logic-belt");for(const [i,v] of s.queue.entries()){let p=el("span",v,"logic-piece logic-"+v);if(i===0)p.classList.add("logic-current");belt.append(p);}if(!s.queue.length)belt.append(el("span","Esteira vazia"));scene.append(el("p","ESTEIRA → próxima peça destacada","logic-kicker"),belt);let bins=el("div",undefined,"logic-bins");bins.append(el("div","CONTÊINER A  •  "+s.bins.A,"logic-A"),el("div","CONTÊINER B  •  "+s.bins.B,"logic-B"));scene.append(bins);}
 else {let board=el("div",undefined,"logic-grid");board.style.gridTemplateColumns="repeat("+s.map[0].length+", minmax(42px, 1fr))";const icon={".":selected.mode==="farm"?"·":"",P:"🌱",R:"🥕","#":"▧","*":"★",G:"⚑"};s.map.forEach((row,y)=>row.forEach((v,x)=>{let cell=el("div",undefined,"logic-tile logic-tile-"+({".":"empty",P:"plant",R:"ripe","#":"wall","*":"star",G:"goal"}[v]||"empty"));cell.append(el("span",icon[v]||""));if(x===s.x&&y===s.y){const actor=el("span",selected.mode==="farm"?"◈":"▣","logic-actor");cell.append(actor);cell.classList.add("logic-position");}cell.setAttribute("aria-label",x+","+y+" "+v+(x===s.x&&y===s.y?" posição atual":""));board.append(cell);}));scene.append(board,el("p",(selected.mode==="farm"?"Colheitas: "+s.harvested+" / "+selected.target:"Estrelas: "+s.stars)+" · posição ("+s.x+", "+s.y+")","logic-counter"));}
 scene.append(el("p","Instruções: "+s.steps+" / "+R.LIMITS.steps+" · linha "+s.line,"logic-counter"));if(runner){feedback.dataset.status=s.status;feedback.textContent=(s.status==="running"&&paused?"Pausa · ":"")+s.message;if(s.status==="passed"){progress.mark(selected.id);tabs();}}
 const final=runner&&!["running","ready"].includes(s.status);run.disabled=Boolean(final);step.disabled=Boolean(final);pause.disabled=timer===null;const arr=R.levels.filter(l=>l.mode===selected.mode);next.disabled=!progress.get(selected.id)||arr.at(-1).id===selected.id;
 }
 update();}
 tabs();render();return {stop};
}
root.RIPLogicGames={mount};
})(globalThis);
