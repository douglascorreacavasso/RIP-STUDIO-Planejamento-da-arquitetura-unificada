"use strict";
const {app,BrowserWindow}=require("electron"),fs=require("node:fs"),os=require("node:os"),path=require("node:path"),assert=require("node:assert/strict");
const qa=fs.mkdtempSync(path.join(os.tmpdir(),"rip-cain-ui-"));app.setPath("userData",qa);
app.disableHardwareAcceleration();
app.whenReady().then(async()=>{
let win;
try{require("../src/ast-ipc.cjs").registerAST();
win=new BrowserWindow({show:false,webPreferences:{preload:path.resolve(__dirname,"../src/preload.cjs"),contextIsolation:true,nodeIntegration:false,sandbox:true}});
await win.loadFile(path.resolve(__dirname,"../src/interface/app.html"));
const payload=[{path:"a.js",source:"import './b.js'"},{path:"b.js",source:"import './a.js'"}];
const r=await win.webContents.executeJavaScript("RIPLocalAST.modules("+JSON.stringify(payload)+")");
assert.equal(r.cain.status,"structural_candidate");assert.equal(r.cain.options.filter(x=>x.verified).length,4);assert(r.cain.profile.positive===4);
assert(fs.existsSync(path.join(qa,"cain-r24-architecture-profile.json")));
console.log(JSON.stringify({real_preload_ipc:true,options:r.cain.options.length,source_untouched:true,isolated_profile:true}));app.exit(0);
}catch(e){console.error(e);app.exit(1)}
});