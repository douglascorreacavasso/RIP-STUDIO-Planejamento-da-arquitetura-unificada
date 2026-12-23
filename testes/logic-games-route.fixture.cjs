// This fixture exercises actual pinned renderer JS + new scripts. It is not Chromium, not an Electron IPC test.
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict");
const app=path.resolve(process.argv[2]||path.join(__dirname,"..")),dir=path.join(app,"src/interface");
let memory=new Map(),ticks=new Map(),tickId=0;
class Element {
 constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.parent=null;this.attrs={};this.dataset={};this.style={};this._text="";this.className="";this.value="";this.checked=false;this.hidden=false;this.disabled=false;this.events={};this.classList={add:x=>this.className+=" "+x};this.selectionStart=this.selectionEnd=0;}
 get isConnected(){return this.tagName==="BODY"||Boolean(this.parent?.isConnected);}
 get textContent(){return this._text+this.children.map(x=>x.textContent).join("");}
 set textContent(x){this._text=String(x);for(const child of this.children)child.parent=null;this.children=[];}
 append(...xs){for(let x of xs){if(!(x instanceof Element)){let n=new Element("text");n.textContent=x;x=n;}x.parent=this;this.children.push(x);}}
 appendChild(x){this.append(x);return x;}
 replaceChildren(...xs){this.textContent="";this.append(...xs);}
 setAttribute(k,v){this.attrs[k]=String(v);}
 getAttribute(k){return this.attrs[k]??null;}
 querySelector(s){return this.descendants().find(x=>s[0]==="#"?x.id===s.slice(1):x.tagName.toLowerCase()===s.toLowerCase())||null;}
 descendants(){return this.children.flatMap(x=>[x,...x.descendants()]);}
 addEventListener(type,fn){(this.events[type]||=[]).push(fn);}
 dispatch(type,ev={}){ev.target=this;ev.preventDefault ||=()=>{};for(let f of this.events[type]||[])f(ev);return this['on'+type]?.(ev);}
 click(){if(!this.disabled)return this.dispatch("click");}
 focus(){}
 setRangeText(v,a,b){this.value=this.value.slice(0,a)+v+this.value.slice(b);}
}
const body=new Element("body");
const document={createElement:tag=>new Element(tag),getElementById:id=>body.querySelector("#"+id),body};
for(const id of ["nav","workspace","status","save","load","observe","events","suggestions","persist","learning-enabled"]){let node=new Element(id==="nav"?"nav":id==="workspace"?"main":"div");node.id=id;body.append(node);if(id==="nav")node.append(new Element("button"));if(id==="observe")node.checked=true;}
const localStorage={getItem:k=>memory.get(k)||null,setItem:(k,v)=>memory.set(k,String(v)),removeItem:k=>memory.delete(k)};
const context={document,localStorage,console,URL,Blob,TextEncoder,TextDecoder,structuredClone,Date,Math,confirm:()=>false,setTimeout:(f)=>{let n=++tickId;ticks.set(n,f);return n;},clearTimeout:n=>ticks.delete(n),setInterval:()=>{throw Error("interval not requested")},clearInterval:()=>{}};
context.window=context;context.self=context;context.globalThis=context;
vm.createContext(context);
const html=fs.readFileSync(path.join(dir,"app.html"),"utf8");
for(let match of html.matchAll(/<script src="([^"]+)"/g)){if(match[1].includes("vendor/monaco"))continue;const source=path.resolve(dir,match[1]);vm.runInContext(fs.readFileSync(source,"utf8"),context,{filename:source});}
const W=document.getElementById("workspace");
const byId=id=>document.getElementById(id),button=(text,where=body)=>where.descendants().find(x=>x.tagName==="BUTTON"&&x.textContent===text);
let passed=0;function check(label,condition){assert.ok(condition,label);passed++;console.log("PASS",label);}
function flush(max=600){let n=0;while(ticks.size){if(++n>max)throw Error("fixture timeout");let [id,f]=ticks.entries().next().value;ticks.delete(id);f();}}
function edit(s){let editor=byId("logic-code");editor.value=s;editor.dispatch("input");}
function exec(code){edit(code);byId("logic-run").click();flush();}
async function main(){
 button("Aulas").click();check("entrada catálogo pin 86cbb133",W.textContent.includes("Modo Aula · academia RIP"));
 check("56 cursos visíveis",W.descendants().filter(x=>x.tagName==="BUTTON"&&x.textContent==="Abrir curso").length===56);
 check("refresh botão disponível",Boolean(button("Atualizar conteúdo dos cursos")));
 button("Laboratório lúdico · lógica").click();check("laboratório via rota original",W.textContent.includes("Aprenda programando"));
 check("pista inicialmente oculta",W.descendants().find(x=>x.className==="logic-hint").hidden===true);
 byId("logic-hint").click();check("pista sob ação",!W.descendants().find(x=>x.className==="logic-hint").hidden);
 // F10 one-step then final step.
 edit("harvest()");byId("logic-code").dispatch("keydown",{key:"F10"});check("passo de colheita",byId("logic-feedback").textContent.includes("Colheita +1"));byId("logic-step").click();check("primeira lição passou",byId("logic-feedback").dataset.status==="passed");
 byId("logic-next").click();exec("plant()\nwater()\nharvest()");check("segunda lição passou",byId("logic-feedback").dataset.status==="passed");
 byId("logic-lesson-f3").click();edit('for i in range(3):\n    harvest()\n    move("E")');
 byId("logic-code").dispatch("keydown",{key:"Enter",ctrlKey:true});check("atalho Ctrl+Enter agenda passos",ticks.size>0);byId("logic-pause").click();const before=byId("logic-scene").textContent;check("pausa cancela steps",ticks.size===0&&before===byId("logic-scene").textContent);byId("logic-run").click();flush();check("retomada do laço",byId("logic-feedback").dataset.status==="passed");
 byId("logic-mode-maze").click();byId("logic-lesson-m5").click();exec('while free("E"):\n    move("E")\n    if star():\n        collect()');check("labirinto while e if",byId("logic-feedback").dataset.status==="passed");
 byId("logic-mode-factory").click();byId("logic-lesson-a6").click();exec('def classificar():\n    if item() == "A":\n        sort("A")\n    else:\n        sort("B")\nwhile remaining() > 0:\n    classificar()');check("fábrica função e laço",byId("logic-feedback").dataset.status==="passed");
 byId("logic-lesson-a1").click();exec('sort("B")');check("peça errada rejeitada",byId("logic-feedback").dataset.status==="error");byId("logic-reset").click();check("reset preserva código",byId("logic-code").value==='sort("B")');
 exec("window.alert(1)");check("execução externa rejeitada",byId("logic-feedback").dataset.status==="error");
 exec("while True:\n    n = 1");check("loop infinito limitado no simulador",byId("logic-feedback").dataset.status==="error"&&byId("logic-feedback").textContent.includes("Limite"));
 byId("logic-back").click();check("volta ao catálogo",button("Abrir curso",W)!==undefined);
 button("Laboratório lúdico · lógica").click();check("progresso após reabrir",byId("logic-mode-farm").textContent.includes("3/6")&&byId("logic-mode-maze").textContent.includes("1/6")&&byId("logic-mode-factory").textContent.includes("1/6"));
 byId("logic-back").click();button("Atualizar conteúdo dos cursos").click();check("rota refresh real",W.textContent.includes("Autoatualização de conteúdo"));
 button("Consultar próximo lote",W).click();await new Promise(resolve=>setImmediate(resolve));await new Promise(resolve=>setImmediate(resolve));check("offline UX preserva revisões",W.textContent.includes("Offline — última revisão mantida"));
 button("Voltar ao Modo Aula",W).click();button("Abrir curso",W).click();check("curso original abre com evidência",W.textContent.includes("Currículo detalhado para estudo")&&W.textContent.includes("Evidência da revisão"));
 check("progresso jogos separado",memory.has("rip-logic-games-progress-v1")&&memory.has("rip-course-refresh-v1"));
 console.log("PASS DOM FIXTURE",passed,"(não é Chromium)");
}
main().catch(e=>{console.error(e);process.exitCode=1});
