"use strict";
const fs=require("node:fs"),path=require("node:path"),esbuild=require("esbuild");
const out=path.resolve(__dirname,"../src/interface/vendor"),root=path.resolve(__dirname,"../node_modules/monaco-editor");
fs.mkdirSync(out,{recursive:true});
esbuild.buildSync({entryPoints:{"monaco":path.resolve(__dirname,"../src/editor/monaco-entry.js"),"editor.worker":path.join(root,"esm/vs/editor/editor.worker.js"),"ts.worker":path.join(root,"esm/vs/language/typescript/ts.worker.js"),"json.worker":path.join(root,"esm/vs/language/json/json.worker.js"),"css.worker":path.join(root,"esm/vs/language/css/css.worker.js"),"html.worker":path.join(root,"esm/vs/language/html/html.worker.js")},bundle:true,format:"iife",platform:"browser",target:"chrome130",outdir:out,loader:{".ttf":"file"},minify:true,legalComments:"eof"});
for(const name of ["LICENSE","ThirdPartyNotices.txt"]){const p=path.join(root,name);if(fs.existsSync(p))fs.copyFileSync(p,path.join(out,"monaco-"+name));}
