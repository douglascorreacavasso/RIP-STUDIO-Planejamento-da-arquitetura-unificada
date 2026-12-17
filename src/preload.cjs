"use strict";
const {contextBridge,ipcRenderer}=require("electron");
contextBridge.exposeInMainWorld("RIPLocalSQL",Object.freeze({query:(table,spec)=>ipcRenderer.invoke("rip:sql-query",table,spec)}));
