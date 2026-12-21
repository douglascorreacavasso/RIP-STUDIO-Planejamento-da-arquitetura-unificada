"use strict";
const {ipcMain}=require("electron"),path=require("node:path"),{pathToFileURL}=require("node:url");
const S=require("./browser-scan.cjs");
function registerBrowser(){
 const expected=pathToFileURL(path.join(__dirname,"interface/app.html")).href;
 const guard=e=>{if(!e.senderFrame||e.senderFrame!==e.sender.mainFrame||e.senderFrame.url.split("#")[0]!==expected)throw Error("Origem não autorizada");};
 ipcMain.handle("rip:browser-scan",(e,input)=>{guard(e);return S.scanBrowser(input);});
 ipcMain.handle("rip:extension-compare",(e,a,b)=>{guard(e);return S.BX.compararMotores(S.dossierFromDir(a),S.dossierFromDir(b));});
 ipcMain.handle("rip:extension-arena",async(e,minha,storage)=>{guard(e);const A=require("./arena-extensao.cjs"),g=A.lerGabarito(storage);if(!g.itens.length)throw Error("A extensão original ainda não gravou capturas neste perfil: abra o site com ela e dê play no vídeo.");const r=await A.arena({pastaMinha:minha,gabarito:g});return {gabarito:{titulo:g.titulo,cdn:g.cdn,itens:g.itens.length},aprovado:r.aprovado,passos:r.passos,ms:r.ms};});
 ipcMain.handle("rip:extension-dossier",(e,dir)=>{guard(e);const d=S.dossierFromDir(dir);return {dossie:d,grafo:S.BX.graphFrom(d,Date.now())};});
}
module.exports={registerBrowser};
