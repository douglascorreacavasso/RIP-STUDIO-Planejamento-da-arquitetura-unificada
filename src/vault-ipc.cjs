"use strict";
const {app,ipcMain,safeStorage}=require("electron"),path=require("node:path"),{pathToFileURL}=require("node:url");
const createVault=require("./core/vault.js"),{createFileStore}=require("./vault-store.cjs");
function createOSVault(dir){
 return createVault(createFileStore(dir),{
  available:()=>safeStorage.isEncryptionAvailable()&&(process.platform!=="linux"||typeof safeStorage.getSelectedStorageBackend==="function"&&!["basic_text","unknown"].includes(safeStorage.getSelectedStorageBackend())),
  encrypt:s=>safeStorage.encryptString(s).toString("base64"),
  decrypt:c=>safeStorage.decryptString(Buffer.from(c,"base64"))
 });
}
function registerVault(dir=path.join(app.getPath("userData"),"credentials")){
 const vault=createOSVault(dir),expected=pathToFileURL(path.join(__dirname,"interface/app.html")).href;
 const guard=e=>{if(!e.senderFrame||e.senderFrame!==e.sender.mainFrame||e.senderFrame.url.split("#")[0]!==expected)throw Error("Origem não autorizada");};
 ipcMain.handle("rip:vault-list",e=>{guard(e);return vault.metadata();});
 ipcMain.handle("rip:vault-save",(e,id,secret,replace)=>{guard(e);return vault.save(id,secret,Date.now(),replace);});
 ipcMain.handle("rip:vault-remove",(e,id)=>{guard(e);return vault.remove(id);});
 return vault;
}
module.exports={registerVault,createOSVault};
