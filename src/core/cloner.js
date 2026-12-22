"use strict";
function createCloner(){
 const MAX_FILES=5000,MAX_BUFFER=64*1024*1024;
 const idRe=/^[A-Za-z_][A-Za-z0-9_]{1,127}$/;
 const VER_RE=/20\d\d\.\d+\.\d+[a-z]\d+/;
 function inv(filesRaw){
  if(!Array.isArray(filesRaw)||!filesRaw.length||filesRaw.length>MAX_FILES)throw Error("Inventário inválido (1–5000 arquivos)");
  return filesRaw.map(f=>{
   if(!f||typeof f.path!=="string"||!f.path.trim()||f.path.length>800)throw Error("Arquivo do inventário inválido");
   const size=Number(f.size);
   return {path:f.path.replace(/\\/g,"/"),size:Number.isSafeInteger(size)&&size>=0?size:0};
  });
 }
 function detect(filesRaw){
  const files=inv(filesRaw);
  const paths=files.map(f=>f.path.toLowerCase());
  const names=new Set(paths.map(p=>p.split("/").pop()));
  let platform="Genérico",confidence=0.3;const engine=[];
  if(names.has("assembly-csharp.dll")&&(names.has("unityplayer.dll")||names.has("globalgamemanagers"))){platform="Unity (Mono)";confidence=0.95;engine.push("C# em Assembly-CSharp.dll (decompilável com dnSpy/AssetRipper)","cenas level0..N","arte/dados em resources.assets e sharedassets*.assets");}
  else if(names.has("gameassembly.dll")){platform="Unity (IL2CPP)";confidence=0.9;engine.push("código nativo IL2CPP","global-metadata.dat permite recuperar nomes com Il2CppDumper");}
  else if(names.has("resources.pak")||names.has("app.asar")){platform="Electron";confidence=0.9;engine.push("JavaScript/HTML em app.asar (extraível com npx asar extract)","renderer Chromium");}
  else if(paths.some(p=>p.endsWith(".py"))){platform="Python";confidence=0.75;engine.push("fontes .py de texto editáveis no VS Code","dependências em requirements.txt");}
  else if(paths.some(p=>p.endsWith(".csproj"))||(paths.some(p=>p.endsWith(".sln"))&&paths.some(p=>p.endsWith(".cs")))){platform=".NET";confidence=0.8;engine.push("projeto C# com fonte disponível");}
  else if(paths.filter(p=>/\.(c|cc|cpp|cxx|h|hpp)$/.test(p)).length>=5||[...names].some(n=>/^(mfc\d+u?|msvcr\d+|msvcp\d+|vcruntime\d+)\.dll$/.test(n))){const src=paths.filter(p=>/\.(c|cc|cpp|cxx|h|hpp)$/.test(p)).length;platform="Nativo C/C++ (Win32)";confidence=src>=5?0.85:0.6;engine.push(src?"fontes C/C++ incluídas ("+src+" arquivos .c/.cpp/.h) — leia e recompile":"binário nativo sem fonte: dossiê por imports, strings e recursos (Ghidra/x64dbg para estudo)",[...names].some(n=>/^mfc/.test(n))?"interface MFC (Microsoft Foundation Classes)":"interface Win32");}
  else if(paths.some(p=>p.endsWith(".jar"))||names.has("manifest.mf")){platform="Java";confidence=0.65;engine.push("bytecode .jar (decompilável com ferramentas Java)");}
  else if(names.has("package.json")){platform="Node.js";confidence=0.8;engine.push("fontes JavaScript de texto editáveis no VS Code");}
  const entry=files.filter(f=>/\.(exe|bat|cmd|sh|py|jar)$/i.test(f.path.split("/").pop())).slice(0,10).map(f=>f.path);
  const dataFiles=files.filter(f=>/\.(dll|assets|pak|asar|jar|pyd|so|db|sqlite)$/i.test(f.path)).length;
  return {platform,engine,confidence,entryPoints:entry,totalFiles:files.length,totalBytes:files.reduce((s,f)=>s+f.size,0),dataFiles};
 }
 function parseDotNetNames(buffer){
  if(!(buffer instanceof Uint8Array)&&!ArrayBuffer.isView(buffer)&&!(buffer instanceof ArrayBuffer))throw Error("Buffer necessário");
  const u8=buffer instanceof Uint8Array?buffer:(ArrayBuffer.isView(buffer)?new Uint8Array(buffer.buffer,buffer.byteOffset,buffer.byteLength):new Uint8Array(buffer));
  if(u8.length<256||u8.length>MAX_BUFFER)throw Error("Assembly fora dos limites de tamanho (256 B–64 MB)");
  const dv=new DataView(u8.buffer,u8.byteOffset,u8.byteLength);
  let meta=-1;
  for(let i=0;i<u8.length-4;i++){if(dv.getUint8(i)===0x42&&dv.getUint8(i+1)===0x53&&dv.getUint8(i+2)===0x4a&&dv.getUint8(i+3)===0x42){meta=i;break;}}
  if(meta<0)throw Error("Metadados .NET (BSJB) não localizados — pode ser binário protegido ou não gerenciado");
  const vlen=dv.getUint32(meta+12,true);
  let p=meta+16+vlen;
  if(p+4>u8.length)throw Error("Metadados .NET truncados");
  p+=2;const nStreams=dv.getUint16(p,true);p+=2;
  let sOff=-1,sSize=0,usOff=-1,usSize=0;
  for(let k=0;k<nStreams&&p+8<=u8.length;k++){
   const off=dv.getUint32(p,true),size=dv.getUint32(p+4,true);p+=8;
   let e=p;while(e<u8.length&&dv.getUint8(e)!==0)e++;
   const name=String.fromCharCode.apply(null,u8.subarray(p,Math.min(e,p+32))).toLowerCase();
   p=e+1;p=meta+((p-meta+3)&~3);
   if(name==="#strings"){sOff=off;sSize=size;}else if(name==="#us"){usOff=off;usSize=size;}
  }
  if(sOff<0||sSize<=0||meta+sOff+sSize>u8.length)throw Error("Heap #Strings ausente ou inválida");
  const types=[],seen=new Set();let start=-1;
  for(let i=0;i<sSize&&types.length<20000;i++){
   const ch=dv.getUint8(meta+sOff+i);
   if(ch===0){if(start>=0){if(i-start>=3&&i-start<=128){const w=String.fromCharCode.apply(null,u8.subarray(meta+sOff+start,meta+sOff+i));if(idRe.test(w)&&!seen.has(w)){seen.add(w);types.push(w);}}start=-1;}}
   else if(start<0)start=i;
  }
  const strings=[];
  if(usOff>=0&&usSize>0&&meta+usOff+usSize<=u8.length){
   let txt="";
   for(let i=0;i+1<usSize&&strings.length<5000;i+=2){
    const c=dv.getUint16(meta+usOff+i,true);
    if(c>=32&&c!==0x7f&&(c<0xd800||c>0xdfff)){if(txt.length<180)txt+=String.fromCharCode(c);}
    else{if(txt.length>=4)strings.push(txt);txt="";}
   }
   if(txt.length>=4&&strings.length<5000)strings.push(txt);
  }
  return {schema:"rip-dotnet-names/1",count:types.length,types,strings};
 }
 function traceInstall(exeName,filesRaw){
  const files=inv(filesRaw);
  const name=String(exeName||"").trim().toLowerCase();
  if(!name||/[\\/]|\.\./.test(name))throw Error("Nome de executável inválido");
  const hit=files.find(f=>f.path.toLowerCase().split("/").pop()===name);
  if(!hit)throw Error("Executável não encontrado no inventário informado");
  const parts=hit.path.split("/");parts.pop();
  const root=parts.join("/")||".";
  return {root,exe:hit.path,size:hit.size,filesUnderRoot:files.filter(f=>f.path===hit.path||f.path.startsWith(root+"/")).length};
 }
 function lesson(analysis){
  if(!analysis||!analysis.platform)throw Error("Análise ausente");
  const steps=[];
  if(analysis.platform==="Unity (Mono)"){
   steps.push("1. Mods sem tocar no original: instale o BepInEx 5 (Mono) na pasta do jogo; crie no VS Code um projeto de classe .NET Framework 4.7.2 referenciando Assembly-CSharp.dll e UnityEngine.dll da pasta Managed; escreva patches [HarmonyPatch] com [HarmonyPrefix]/[HarmonyPostfix] para alterar qualquer comportamento (economia, dano, desbloqueios); coloque o .dll do mod em BepInEx/plugins e execute o jogo.",
    "2. Edição direta do código clonado: abra Assembly-CSharp.dll no dnSpy/dnSpyEx — ele decompila para C# e recompila ao salvar. Faça backup do original antes.",
    "3. Projeto Unity completo: rode o AssetRipper apontando para a pasta do jogo para exportar arte, cenas e scripts como projeto Unity editável no Unity Hub + VS Code.",
    "4. Balanceamento: valores de jogo (ScriptableObjects e dados serializados) ficam em resources.assets/sharedassets*.assets — editáveis via AssetRipper/UABE sem programar.");
  }else if(analysis.platform==="Unity (IL2CPP)"){
   steps.push("1. O código virou nativo (IL2CPP): use Il2CppDumper com global-metadata.dat + GameAssembly.dll para recuperar os nomes de classes.",
    "2. Mods via BepInEx (variante IL2CPP) + HarmonyX; edição direta do código exige descompilador nativo (Ghidra/IDA).");
  }else if(analysis.platform==="Electron"){
   steps.push("1. Extraia resources/app.asar com `npx asar extract app.asar app` — fontes JS/HTML editáveis direto no VS Code.",
    "2. Após editar, empacote de volta com `npx asar pack app app.asar` (mantenha backup do original).");
  }else if(analysis.platform==="Python"||analysis.platform==="Node.js"){
   steps.push("1. Fontes de texto: abra a pasta no VS Code, edite e teste direto (python main.py / npm start).",
    "2. Dependências e comandos: consulte requirements.txt ou package.json.");
  }else if(analysis.platform===".NET"||analysis.platform==="Java"){
   steps.push("1. Fonte ou bytecode com ferramentas próprias da plataforma (Visual Studio / IDE Java); assemblies .exe/.dll também abrem no dnSpy.",
    "2. Compile e substitua os binários mantendo backup.");
  }else{
   steps.push("1. Plataforma genérica: examine o executável e os arquivos de dados com um editor hex; documente os formatos antes de editar.",
    "2. Nenhum decompilador confiável identificado para esta plataforma nesta rodada — registre a limitação.");
  }
  return {title:"Modo Aula — "+analysis.platform,steps};
 }
 const CATS={texturas:["png","jpg","jpeg","tga","dds","bmp","psd","exr","hdr","tif","tiff","webp","astc","pvr","ktx"],
  audio:["wav","mp3","ogg","flac","aiff","m4a","aac","fsb","wem","bnk","bank","mod","xm","it","s3m"],
  video:["mp4","avi","mkv","mov","webm","wmv","usm","bk2","ivf"],
  modelos:["fbx","obj","dae","blend","3ds","gltf","glb","skp"],
  fontes:["ttf","otf","fnt","ttc","woff","woff2"],
  scripts:["cs","js","ts","py","lua","cpp","c","h","hpp","java","go","rs","m","gd","as"],
  config:["json","xml","yaml","yml","ini","cfg","toml","config","manifest","plist","html","htm"],
  dados:["assets","asset","bundle","ress","resource","dll","pak","asar","jar","bytes","unity","unity3d","prefab","dat","db","sqlite","so","pyd"]};
 function classifyStrings(strs){
  const c={urls:[],caminhos:[],interface:[]};let outros=0;
  if(!Array.isArray(strs))strs=strs==null?[]:[strs];
  for(let s of strs){if(typeof s!=='string'){if(s==null)continue;s=String(s);}
   if(/^(https?:\/\/|www\.)/i.test(s)){if(c.urls.length<100)c.urls.push(s.slice(0,120));}
   else if(/[\\/]/.test(s)&&/\.[a-z0-9]{1,6}$/i.test(s)){if(c.caminhos.length<100)c.caminhos.push(s.slice(0,120));}
   else if(s.includes(" ")&&/[A-Za-z]/.test(s)){if(c.interface.length<100)c.interface.push(s.slice(0,120));}
   else outros++;
  }
  return {urls:c.urls.length,caminhos:c.caminhos.length,interface:c.interface.length,outros,amostraUrls:c.urls,amostraInterface:c.interface};
 }
 function readText(readBytes,rel,max){
  try{
   const b=readBytes(rel,max);
   if(b&&b.length){let t="";for(let i=0;i<b.length;i+=4096)t+=String.fromCharCode.apply(null,b.subarray(i,Math.min(i+4096,b.length)));return t;}
  }catch(e){}
  return "";
 }
 function deepDossier(filesRaw,readBytes,opts={}){
  const files=inv(filesRaw);
  if(typeof readBytes!=="function")throw Error("Leitor de bytes necessário (readBytes(caminho, máximo))");
  const a=detect(files);
  const warnings=[];let analyzed=0;
  const low=p=>p.toLowerCase();
  /* versão do Unity — leitura direta (string solta) e 4 fontes alternativas */
  let unityVersion=null,verSource=null;
  const ggm=files.find(f=>/globalgamemanagers$/.test(low(f.path)));
  if(ggm){
   const m=VER_RE.exec(readText(readBytes,ggm.path,256));
   if(m){unityVersion=m[0];verSource="globalgamemanagers";analyzed++;}
   else warnings.push("globalgamemanagers: versão não localizada no cabeçalho — tentando fontes alternativas");
  }
  const tryAlt=(re,label,max)=>{
   if(unityVersion)return;
   const hit=files.find(f=>re.test(low(f.path)));
   if(!hit)return;
   const m=VER_RE.exec(readText(readBytes,hit.path,max));
   if(m){unityVersion=m[0];verSource=label;analyzed++;}
  };
  if(!unityVersion)tryAlt(/app\.info$/,"app.info",512);
  if(!unityVersion)tryAlt(/boot\.config$/,"boot.config",1024);
  if(!unityVersion)tryAlt(/globalgamemanagers\.assets$/,"globalgamemanagers.assets",512);
  if(!unityVersion){
   const exe=files.filter(f=>/\.exe$/i.test(f.path)).sort((x,y)=>y.size-x.size)[0];
   if(exe){const m=VER_RE.exec(readText(readBytes,exe.path,65536));if(m){unityVersion=m[0];verSource=exe.path.split("/").pop();analyzed++;}}
  }
  /* categorias de arquivos (bytes por grupo) */
  const agg={};
  for(const f of files){
   const ext=low(f.path).split(".").pop();
   let g="outros";
   for(const [gn,ls] of Object.entries(CATS))if(ls.includes(ext)){g=gn;break;}
   if(!agg[g])agg[g]={arquivos:0,bytes:0};
   agg[g].arquivos++;agg[g].bytes+=f.size;
  }
  const categories=Object.entries(agg).map(([grupo,v])=>({grupo,arquivos:v.arquivos,bytes:v.bytes})).sort((x,y)=>y.bytes-x.bytes);
  const managed=files.filter(f=>/managed\/[^/]+\.dll$/.test(low(f.path))).map(f=>({path:f.path,size:f.size}));
  const scenes=files.filter(f=>/\/level\d+$/.test(low(f.path))).map(f=>f.path.split("/").pop()).sort((x,y)=>Number(x.slice(5))-Number(y.slice(5)));
  const dataAssets=files.filter(f=>/\.(assets|bundle|resource|ress)$/.test(low(f.path))).sort((x,y)=>y.size-x.size).slice(0,15).map(f=>({path:f.path,size:f.size}));
  const assemblies=[];
  for(const name of ["assembly-csharp.dll","assembly-csharp-firstpass.dll"]){
   const hit=files.find(f=>low(f.path).split("/").pop()===name);
   if(!hit)continue;
   try{
    const parsed=parseDotNetNames(readBytes(hit.path,MAX_BUFFER));
    const classes=parsed.types.filter(w=>/^[A-Z]/.test(w));
    assemblies.push({name:hit.path,size:hit.size,identifiers:parsed.count,classes:classes.length,metodosECampos:parsed.count-classes.length,
     amostraClasses:classes.slice(0,120),identificadores:parsed.types,userStrings:parsed.strings.length,textos:parsed.strings.slice(0,800),
     tiposTexto:classifyStrings(parsed.strings)});
    analyzed++;
   }catch(e){warnings.push(hit.path+": "+e.message);}
  }
  if(a.platform==="Unity (Mono)"&&!assemblies.length)warnings.push("Nenhum assembly Managed legível — código C# não recuperável nesta pasta");
  const out={schema:"rip-clone-dossier/2",platform:a.platform,confidence:a.confidence,engine:a.engine,unityVersion,unityVersionSource:verSource,
   totals:{files:a.totalFiles,bytes:a.totalBytes,dataFiles:a.dataFiles,analyzed,coveragePct:a.totalFiles?Math.round(analyzed*1000/a.totalFiles)/10:0},
   entryPoints:a.entryPoints,scenes,managed,dataAssets,categories,assemblies,recipe:lesson(a).steps,warnings,
   generatedAt:Number.isSafeInteger(opts.now)?opts.now:Date.now()};
  try{JSON.stringify(out);}catch(e){throw Error("Dossiê não serializável");}
  return out;
 }
 function graphFrom(doss,programName,at){
  if(!doss||doss.schema!=="rip-clone-dossier/2")throw Error("Dossiê v2 necessário");
  const atv=Number.isSafeInteger(at)&&at>=0?at:Date.now();
  const slug=s=>String(s).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/(^-+|-+$)/g,"").slice(0,40)||"prog";
  const ps=slug(programName||doss.platform);
  const P="projeto:"+ps;
  const nodes=[{id:P,type:"projeto",label:String(programName||doss.platform).slice(0,100),count:1,last:atv}];
  const edges=[];
  const A="aula:clone-"+ps;
  nodes.push({id:A,type:"aula",label:"Clonagem · "+doss.platform+(doss.unityVersion?" · Unity "+doss.unityVersion:""),count:1,last:atv});
  edges.push({from:P,to:A,type:"dossie",count:1,last:atv});
  for(const sc of (doss.scenes||[]).slice(0,6)){
   const id="tema:"+ps+"/cena/"+slug(sc);
   if(!nodes.some(n=>n.id===id)){nodes.push({id,type:"tema",label:"Cena "+sc,count:1,last:atv});edges.push({from:P,to:id,type:"cena",count:1,last:atv});}
  }
  for(const asm of (doss.assemblies||[]).slice(0,2)){
   const id="evidencia:"+ps+"/asm/"+slug(asm.name);
   if(!nodes.some(n=>n.id===id)){nodes.push({id,type:"evidencia",label:asm.name.split("/").pop()+" ("+asm.identifiers+" identificadores)",count:1,last:atv});edges.push({from:P,to:id,type:"codigo",count:1,last:atv});}
  }
  for(const d of (doss.dataAssets||[]).slice(0,3)){
   const base=d.path.split("/").pop();
   const id="arquivo:"+ps+"/"+slug(base);
   if(!nodes.some(n=>n.id===id)){nodes.push({id,type:"arquivo",label:base+" ("+(d.size/1048576).toFixed(1)+" MB)",count:1,last:atv});edges.push({from:P,to:id,type:"dados",count:1,last:atv});}
  }
  const ev={id:"ev-"+atv.toString(36)+"-"+slug(ps).slice(0,20),kind:"evidence",at:atv,nodes:nodes.slice(0,20).map(n=>n.id),
   outcome:"dossiê "+doss.platform+(doss.unityVersion?" · Unity "+doss.unityVersion:"")+" · "+(doss.totals?doss.totals.files:"?")+" arquivos",source:"modo pasta"};
  const blob={schema:"rip-learning-graph/1",version:1,enabled:true,nodes,edges,events:[ev]};
  if(typeof createLearningGraph==="function"){
   try{const lg=createLearningGraph();const ok=lg.restore(blob);return ok;}catch(e){/* devolve bruto se o grafo local rejeitar */}
  }
  return blob;
 }
 function report(filesRaw,opts={}){
  const a=detect(filesRaw);
  const out={schema:"rip-clone-report/1",platform:a.platform,confidence:a.confidence,engine:a.engine,entryPoints:a.entryPoints,totalFiles:a.totalFiles,totalBytes:a.totalBytes,dataFiles:a.dataFiles,lesson:lesson(a)};
  if(opts.exeName){try{out.install=traceInstall(opts.exeName,filesRaw);}catch{out.install=null;}}
  out.generatedAt=Number.isSafeInteger(opts.now)?opts.now:Date.now();
  if(JSON.stringify(out).length>4000000)throw Error("Relatório acima do limite de tamanho");
  return out;
 }
 return {inv,detect,parseDotNetNames,traceInstall,lesson,report,deepDossier,graphFrom,classifyStrings};
}
if(typeof module!=="undefined"&&module.exports)module.exports=createCloner;else globalThis.RIPCloner=createCloner();
