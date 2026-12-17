"use strict";
const {contextBridge,ipcRenderer}=require("electron");
contextBridge.exposeInMainWorld("RIPLocalSQL",Object.freeze({query:(table,spec)=>ipcRenderer.invoke("rip:sql-query",table,spec)}));

contextBridge.exposeInMainWorld("RIPLocalAST",Object.freeze({analyze:(source,mode,convert)=>ipcRenderer.invoke("rip:ast",source,mode,convert),modules:files=>ipcRenderer.invoke("rip:module-map",files),rename:(source,mode,from,to)=>ipcRenderer.invoke("rip:rename",source,mode,from,to)}));
