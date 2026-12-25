"use strict";
const http=require("node:http"),path=require("node:path"),fs=require("node:fs");
const {Cognition,ROOT,BASE}=require("./cognitive.cjs");
const profile=path.join(BASE,"profiles",process.argv[2]||"browser-r1");
const engine=new Cognition(profile);const types={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".png":"image/png",".svg":"image/svg+xml",".woff2":"font/woff2",".ttf":"font/ttf"};
let server;
function reply(res,status,value){res.writeHead(status,{"Content-Type":"application/json","Cache-Control":"no-store"});res.end(JSON.stringify(value))}
server=http.createServer((req,res)=>{try{
 const port=server.address().port,origin="http://127.0.0.1:"+port;
 if(req.headers.host!=="127.0.0.1:"+port)return reply(res,403,{error:"host"});
 const u=new URL(req.url,origin);
 if(u.pathname==="/api/cognitive/admit"&&req.method==="POST"){
  if(req.headers.origin!==origin)return reply(res,403,{error:"origin"});let body="",failed=false;
  req.on("data",c=>{if(failed)return;body+=c;if(body.length>65536){failed=true;reply(res,413,{error:"limit"})}});
  req.on("end",()=>{if(failed)return;try{reply(res,200,engine.admit(JSON.parse(body)))}catch(e){reply(res,400,{error:String(e.message).slice(0,300)})}});return
 }
 if(u.pathname==="/"&&req.method==="GET"){res.writeHead(302,{Location:"/src/interface/app.html"});return res.end()}
 if(req.method!=="GET"||!["/src/interface/","/src/core/","/assets/"].some(x=>u.pathname.startsWith(x)))return reply(res,404,{error:"path"});
 const p=path.resolve(ROOT,"."+decodeURIComponent(u.pathname)),real=fs.realpathSync(p);
 if(![path.join(ROOT,"src/interface")+path.sep,path.join(ROOT,"src/core")+path.sep,path.join(ROOT,"assets")+path.sep].some(x=>real.startsWith(x))||!fs.statSync(real).isFile())return reply(res,404,{error:"path"});
 res.writeHead(200,{"Content-Type":types[path.extname(real)]||"application/octet-stream"});fs.createReadStream(real).pipe(res)
}catch(e){reply(res,404,{error:"not found"})}});
server.listen(0,"127.0.0.1",()=>console.log(JSON.stringify({port:server.address().port,scope:"candidate same-origin synthetic only"})));
