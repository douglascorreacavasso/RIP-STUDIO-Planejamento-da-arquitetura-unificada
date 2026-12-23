"use strict";
const {contextBridge,ipcRenderer}=require("electron");
contextBridge.exposeInMainWorld("RIPLocalSQL",Object.freeze({query:(table,spec)=>ipcRenderer.invoke("rip:sql-query",table,spec)}));

contextBridge.exposeInMainWorld("RIPLocalAST",Object.freeze({analyze:(source,mode,convert)=>ipcRenderer.invoke("rip:ast",source,mode,convert),modules:files=>ipcRenderer.invoke("rip:module-map",files),rename:(source,mode,from,to)=>ipcRenderer.invoke("rip:rename",source,mode,from,to)}));

contextBridge.exposeInMainWorld("RIPLocalVault",Object.freeze({list:()=>ipcRenderer.invoke("rip:vault-list"),save:(id,secret,replace)=>ipcRenderer.invoke("rip:vault-save",id,secret,replace),remove:id=>ipcRenderer.invoke("rip:vault-remove",id)}));

contextBridge.exposeInMainWorld("RIPLocalWorker",Object.freeze({benchmark:(graph,options)=>ipcRenderer.invoke("rip:benchmark-worker",graph,options),cancel:()=>ipcRenderer.invoke("rip:benchmark-cancel")}));

contextBridge.exposeInMainWorld("RIPLocalOllama",Object.freeze({list:()=>ipcRenderer.invoke("rip:ollama-list"),chat:raw=>ipcRenderer.invoke("rip:ollama-chat",raw),cancel:()=>ipcRenderer.invoke("rip:ollama-cancel"),buildIndex:(memory,model)=>ipcRenderer.invoke("rip:semantic-build",memory,model),searchIndex:query=>ipcRenderer.invoke("rip:semantic-search",query)}));

contextBridge.exposeInMainWorld("RIPLocalCloner",Object.freeze({scan:dir=>ipcRenderer.invoke("rip:clone-scan",dir),assembly:p=>ipcRenderer.invoke("rip:clone-assembly",p)}));

contextBridge.exposeInMainWorld("RIPLocalGitHub",Object.freeze({plan:(action,params)=>ipcRenderer.invoke("rip:github-plan",action,params),run:(plan,cwd)=>ipcRenderer.invoke("rip:github-run",plan,cwd)}));
contextBridge.exposeInMainWorld("RIPLocalBrowser",Object.freeze({scan:input=>ipcRenderer.invoke("rip:browser-scan",input),dossier:dir=>ipcRenderer.invoke("rip:extension-dossier",dir),compare:(a,b)=>ipcRenderer.invoke("rip:extension-compare",a,b),arena:(minha,storage)=>ipcRenderer.invoke("rip:extension-arena",minha,storage)}));
contextBridge.exposeInMainWorld("Oficina",{call:(k,d)=>ipcRenderer.invoke("rip:mesa",k,d),menu:fn=>ipcRenderer.on("rip:tela",(_,v)=>fn(v)),casoLog:fn=>ipcRenderer.on("rip:caso-log",(_,t,id)=>fn(String(t),String(id||""))),bancada:fn=>ipcRenderer.on("rip:bancada",(_,t)=>fn(t))});
contextBridge.exposeInMainWorld("RIPGrafo",Object.freeze({fontes:()=>ipcRenderer.invoke("rip:grafo-fontes"),nerael:g=>ipcRenderer.invoke("rip:grafo-nerael",g)}));
contextBridge.exposeInMainWorld("RIPDialogo",Object.freeze({ouvir:fn=>ipcRenderer.on("rip:dialogo",(_,p)=>fn(p)),recebido:id=>ipcRenderer.send("rip:dialogo-recebido",String(id)),responder:(id,i)=>ipcRenderer.send("rip:dialogo-resposta",String(id),Number(i))}));
contextBridge.exposeInMainWorld("RIPMesas",Object.freeze({call:(k,d)=>ipcRenderer.invoke("rip:mesas",k,d),ouvir:fn=>ipcRenderer.on("rip:mesas-ev",(_,m)=>fn(m))}));

contextBridge.exposeInMainWorld("RIPLocalJanus",Object.freeze({review:raw=>ipcRenderer.invoke("rip:janus-review",raw)}));
