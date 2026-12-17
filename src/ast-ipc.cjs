"use strict";
const {ipcMain}=require("electron"),{pathToFileURL}=require("node:url"),path=require("node:path"),acorn=require("acorn"),A=require("./core/ast.js");
function registerAST(){const expected=pathToFileURL(path.join(__dirname,"interface/app.html")).href;ipcMain.handle("rip:ast",(event,source,mode,convert)=>{if(!event.senderFrame||event.senderFrame!==event.sender.mainFrame||event.senderFrame.url!==expected||typeof convert!=="boolean")throw Error("Origem ou operação não autorizada");return A.analyze(source,mode,acorn,convert);});}
module.exports={registerAST};
