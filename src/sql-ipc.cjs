"use strict";
const {ipcMain}=require("electron"),{pathToFileURL}=require("node:url"),path=require("node:path");
const Q=require("./core/sql-query.js");
function registerSQL(){const expected=pathToFileURL(path.join(__dirname,"interface/app.html")).href;ipcMain.handle("rip:sql-query",(event,table,spec)=>{if(!event.senderFrame||event.senderFrame!==event.sender.mainFrame||event.senderFrame.url.split("#")[0]!==expected)throw Error("Origem não autorizada");const {DatabaseSync}=require("node:sqlite");return Q.run(table,spec,DatabaseSync);});}
module.exports={registerSQL};
