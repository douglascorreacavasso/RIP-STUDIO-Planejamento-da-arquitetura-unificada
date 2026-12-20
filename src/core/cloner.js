"use strict";
function createCloner(){
 const MAX_FILES=5000,MAX_BUFFER=64*1024*1024;
 const idRe=/^[A-Za-z_][A-Za-z0-9_]{1,127}$/;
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
  else if(paths.some(p=>p.endsWith(".csproj")||p.endsWith(".sln"))){platform=".NET";confidence=0.8;engine.push("projeto C# com fonte disponível");}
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
 function report(filesRaw,opts={}){
  const a=detect(filesRaw);
  const out={schema:"rip-clone-report/1",platform:a.platform,confidence:a.confidence,engine:a.engine,entryPoints:a.entryPoints,totalFiles:a.totalFiles,totalBytes:a.totalBytes,dataFiles:a.dataFiles,lesson:lesson(a)};
  if(opts.exeName){try{out.install=traceInstall(opts.exeName,filesRaw);}catch{out.install=null;}}
  out.generatedAt=Number.isSafeInteger(opts.now)?opts.now:Date.now();
  if(JSON.stringify(out).length>4000000)throw Error("Relatório acima do limite de tamanho");
  return out;
 }
 return {inv,detect,parseDotNetNames,traceInstall,lesson,report};
}
if(typeof module!=="undefined"&&module.exports)module.exports=createCloner;else globalThis.RIPCloner=createCloner();
