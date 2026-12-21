"use strict";
const {ipcMain}=require("electron"),path=require("node:path"),{pathToFileURL}=require("node:url");
const S=require("./browser-scan.cjs");
function registerBrowser(){
 const expected=pathToFileURL(path.join(__dirname,"interface/app.html")).href;
 const guard=e=>{if(!e.senderFrame||e.senderFrame!==e.sender.mainFrame||e.senderFrame.url.split("#")[0]!==expected)throw Error("Origem não autorizada");};
 ipcMain.handle("rip:browser-scan",(e,input)=>{guard(e);return S.scanBrowser(input);});
 ipcMain.handle("rip:extension-compare",(e,a,b)=>{guard(e);return S.BX.compararMotores(S.dossierFromDir(a),S.dossierFromDir(b));});
 ipcMain.handle("rip:extension-dossier",(e,dir)=>{guard(e);const d=S.dossierFromDir(dir);return {dossie:d,grafo:S.BX.graphFrom(d,Date.now())};});
}
module.exports={registerBrowser};
