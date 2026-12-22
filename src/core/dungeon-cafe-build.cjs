"use strict";
const fs=require("node:fs"),p=require("node:path"),cp=require("node:child_process"),S=require("./dungeon-plano-lab.cjs"),R=require("./dungeon-cafe-receita.cjs");
const DLLS=["Assembly-CSharp","UnityEngine","UnityEngine.CoreModule","UnityEngine.ImageConversionModule","UnityEngine.PhysicsModule","Newtonsoft.Json"];
const MODS=["BepInEx","0Harmony"];
const SOURCES=["Arena.cs","Modelos.cs","Plugin.cs"];
const select=kind=>kind==="qa9"?{m:require("./dungeon-reparo-9-receita.cjs"),key:"reparo-qa-9"}:kind==="qa8"?{m:require("./dungeon-reparo-8-receita.cjs"),key:"reparo-qa-8"}:kind==="qa7"?{m:require("./dungeon-reparo-7-receita.cjs"),key:"reparo-qa-7"}:kind==="qa6"?{m:require("./dungeon-reparo-6-receita.cjs"),key:"reparo-qa-6"}:kind==="qa5"?{m:require("./dungeon-reparo-5-receita.cjs"),key:"reparo-qa-5"}:kind==="smoke"?{m:require("./dungeon-corneta-smoke-receita.cjs"),key:"corneta-smoke-v1"}:kind==="qa4"?{m:require("./dungeon-reparo-4-receita.cjs"),key:"reparo-qa-4"}:kind==="qa3"?{m:require("./dungeon-reparo-3-receita.cjs"),key:"reparo-qa-3"}:kind==="reparo"?{m:require("./dungeon-reparo-qa-receita.cjs"),key:"reparo-qa-v1"}:kind==="corneta"?{m:require("./dungeon-corneta-receita.cjs"),key:"corneta-lab-v1"}:kind==="sala"?{m:require("./dungeon-cafe-sala-receita.cjs"),key:"cafe-sala-v1"}:kind==="monstros"?{m:require("./dungeon-monstros-receita.cjs"),key:"monstros-legados-v1"}:kind==="porta"?{m:require("./dungeon-porta-receita.cjs"),key:"porta-as-v1"}:{m:R,key:"cafe-geometria-v1"};
const plan=(root,kind)=>{const r=select(kind);return S.summary(S.plan(root,r.m.generate(root,r.key)));};
function installRef(base,folder,name,dest){
 const src=p.join(base,folder,name+".dll");
 if(fs.realpathSync(src)!==src||!fs.statSync(src).isFile())throw Error("Referencia ausente ou externa: "+name);
 const b=fs.readFileSync(src),target=p.join(dest,name+".dll");fs.writeFileSync(target,b,{flag:"wx"});
 if(S.digest(fs.readFileSync(target))!==S.digest(b))throw Error("Referencia copiada divergiu: "+name);
 return {name,sha:S.digest(b)};
}
function execute(clone,source,bancada,reviewed,kind){
 if(process.platform!=="win32")throw Error("Receita validada apenas no Windows do clone.");
 const cl=fs.realpathSync(clone),authorized=p.join(require("node:os").homedir(),"Documents","RIP","Clones","Dungeon Tycoon - Caveirona e Porta do As");
 if(cl.toLowerCase()!==authorized.toLowerCase())throw Error("Apenas a copia Dungeon autorizada, nunca o diretorio do jogo original.");
 const b=fs.realpathSync(bancada);
 const relative=p.relative(cl,b);if(!(relative===".."||relative.startsWith(".."+p.sep)||p.isAbsolute(relative)))throw Error("Bancada nao pode estar dentro do clone.");
 const s=fs.realpathSync(source),recipe=select(kind),doc=recipe.m.generate(s,recipe.key);
 const staged=S.stage(s,doc,b,reviewed),ws=p.join(b,staged.workspace);
 S.verify(ws);
 const refs=p.join(ws,"assemblies-da-copia");fs.mkdirSync(refs);
 const references=[...(kind==="corneta"||kind==="reparo"||kind==="qa3"||kind==="qa4"||kind==="smoke"||kind==="qa5"||kind==="qa6"||kind==="qa7"||kind==="qa8"||kind==="qa9"?[...DLLS,"UnityEngine.IMGUIModule"]:DLLS).map(n=>installRef(cl,p.join("DungeonTycoon_Data","Managed"),n,refs)),...MODS.map(n=>installRef(cl,p.join("BepInEx","core"),n,refs))];
 const dotnet=p.join(process.env.ProgramFiles||"C:\\Program Files","dotnet","dotnet.exe");
 if(!fs.existsSync(dotnet))throw Error("SDK .NET do Windows ausente.");
 const config=p.join(ws,"NuGet.Config");
 fs.writeFileSync(config,'<configuration><packageSources><clear /></packageSources><fallbackPackageFolders><clear /></fallbackPackageFolders></configuration>');
 const env={...process.env,DOTNET_CLI_HOME:ws,NUGET_PACKAGES:p.join(ws,"packages"),DOTNET_CLI_TELEMETRY_OPTOUT:"1",DOTNET_SKIP_FIRST_TIME_EXPERIENCE:"1",DOTNET_NOLOGO:"1"};
 const flags=["-p:ImportDirectoryBuildProps=false","-p:ImportDirectoryBuildTargets=false","-p:NuGetAudit=false"];
 function command(zone,stage,args,cwd){
  const r=cp.spawnSync(dotnet,args,{cwd,env,windowsHide:true,timeout:90000,encoding:"utf8",maxBuffer:600000});
  fs.writeFileSync(p.join(ws,zone+"-"+stage+".log"),String(r.stdout||"")+String(r.stderr||""));
  if(r.error||r.status!==0)throw Error("Falha offline: "+zone+"/"+stage+" (codigo "+r.status+"). Logs na bancada "+staged.workspace);
  const log=String(r.stdout||"")+String(r.stderr||"");
  return {stage,ok:true,warnings:new Set(log.split(/\r?\n/).filter(l=>/warning [A-Z]+[0-9]+/i.test(l)).map(l=>l.trim())).size};
 }
 function build(zone){
  const dir=p.join(ws,"build-"+zone);fs.mkdirSync(dir);
  for(const file of SOURCES){const original=p.join(s,"gerado",file),delta=p.join(ws,zone,"gerado",file),pick=fs.existsSync(delta)?delta:original;
   if(fs.realpathSync(pick)!==pick||fs.statSync(pick).size>500000)throw Error("Fonte irregular: "+file);
   fs.copyFileSync(pick,p.join(dir,file),fs.constants.COPYFILE_EXCL);
  }
  const refsXml=references.map(({name})=>'<Reference Include="'+name+'"><HintPath>../assemblies-da-copia/'+name+'.dll</HintPath><Private>false</Private></Reference>').join("");
  fs.writeFileSync(p.join(dir,"Mod.csproj"),'<Project Sdk="Microsoft.NET.Sdk"><PropertyGroup><TargetFramework>netstandard2.1</TargetFramework><AssemblyName>RipMod.dungeon-tycoon-caveira-as</AssemblyName><LangVersion>latest</LangVersion></PropertyGroup><ItemGroup>'+refsXml+'</ItemGroup></Project>');
  const steps=[command(zone,"restore",["restore","Mod.csproj","--configfile",config,...flags],dir),
   command(zone,"build",["build","Mod.csproj","-c","Release","--no-restore","-v:minimal",...flags],dir)];
  const dll=p.join(dir,"bin","Release","netstandard2.1","RipMod.dungeon-tycoon-caveira-as.dll");return {steps,sha:S.digest(fs.readFileSync(dll))};
 }
 const baseline=build("antes"),candidate=build("candidato");
 const math=p.join(ws,"provas-matematicas");fs.mkdirSync(math);
 fs.writeFileSync(p.join(math,"Provas.csproj"),'<Project Sdk="Microsoft.NET.Sdk"><PropertyGroup><TargetFramework>net10.0</TargetFramework><OutputType>Exe</OutputType></PropertyGroup></Project>');
 const pure=kind==="porta"||kind==="monstros"||kind==="sala"||kind==="corneta"||kind==="reparo"||kind==="qa3"||kind==="qa4"||kind==="smoke"||kind==="qa5"||kind==="qa6"||kind==="qa7"||kind==="qa8"||kind==="qa9"?recipe.m.LIMITES:R.LIMITES.slice(0,R.LIMITES.indexOf("public sealed class"));
 fs.writeFileSync(p.join(math,"CafeLimitesRIP.cs"),"using System;\n"+pure);
 fs.writeFileSync(p.join(math,"Program.cs"),kind==="porta"||kind==="monstros"||kind==="sala"||kind==="corneta"||kind==="reparo"||kind==="qa3"||kind==="qa4"||kind==="smoke"||kind==="qa5"||kind==="qa6"||kind==="qa7"||kind==="qa8"||kind==="qa9"?recipe.m.MATH:`
using System;
class Provas{
 static int n; static void A(bool ok){if(!ok) throw new Exception("Caso "+(n+1)); n++;}
 static void Main(){
 float k;
 A(CafeLimitesRIP.Ajustar(5f,1f,2f,3f,out k)&&5f*k>=2f&&5f*k<3f);
 A(CafeLimitesRIP.Ajustar(10f,1f,1.2f,2f,out k)&&k<1f);
 A(!CafeLimitesRIP.Ajustar(5f,0.2f,2f,3f,out k));
 A(!CafeLimitesRIP.Ajustar(5f,1f,3f,3f,out k));
 A(!CafeLimitesRIP.Ajustar(5f,1f,2.99f,3f,out k));
 A(!CafeLimitesRIP.Ajustar(float.NaN,1f,2f,3f,out k));
 A(CafeLimitesRIP.Diagnostico(6,2,0,0,false,null).StartsWith("limite da grade"));
 A(CafeLimitesRIP.Diagnostico(6,0,2,0,false,null).StartsWith("objeto de interior"));
 A(CafeLimitesRIP.Diagnostico(6,0,0,1,false,null).StartsWith("planta ocupada"));
 A(CafeLimitesRIP.Diagnostico(1,0,0,0,true,"muro nativo requerido")=="muro nativo requerido");
 Console.WriteLine(n+"/10 provas puras, sem Unity");
 }}
`);
 const mathSteps=[command("provas","restore",["restore","Provas.csproj","--configfile",config,...flags],math),
  command("provas","build",["build","Provas.csproj","--no-restore",...flags],math),
  command("provas","executar",[p.join(math,"bin","Debug","net10.0","Provas.dll")],math)];
 const runtimeDir=p.join(ws,"runtime-config");fs.mkdirSync(runtimeDir);
 const configRel="gerado/rip-monstros.json",decoded=p.join(s,configRel);
 if(fs.realpathSync(decoded)!==decoded||fs.statSync(decoded).size>100000)throw Error("Configuracao runtime divergente.");
 const runtime=p.join(runtimeDir,"rip-monstros.json");fs.copyFileSync(decoded,runtime,fs.constants.COPYFILE_EXCL);
 const result={runtimeConfig:{sha:S.digest(fs.readFileSync(runtime)),name:"rip-monstros.json"},grupo:doc.group,workspace:staged.workspace,arquivos:staged.files.map(f=>f.path),referenciasDaCopia:references,
   baseline,candidate,pureChecks:kind==="qa9"?"5/5":kind==="qa7"||kind==="qa8"||kind==="qa9"?"6/6":kind==="qa6"?"3/3":kind==="qa5"?"5/5":kind==="smoke"?"4/4":kind==="qa4"?"6/6":kind==="qa3"?"4/4":kind==="corneta"?"13/13":kind==="porta"||kind==="monstros"?"8/8":kind==="reparo"?"8/8":"10/10",mathSteps,cloneModificado:false,unityExecutado:false,sources:S.verify(ws),
   limites:kind==="corneta"?["botao disponivel apenas com -ripCornetaLab; nao executado no Unity","estoque do acampamento e dano de armadilha nativa somente","limite de alimento, spawn paralelo em plataforma e atributos x3 nao foram ativados por falta de prova semantica"]:kind==="sala"?["molde nativo 6x6 precisa existir no catalogo real", "perimetro e encaixe externo aguardam Unity; assentos e efeitos inalterados"]:kind==="monstros"?["valida dimensoes visuais planejadas de tres itens legados", "sem prova de colisor, divisao, ouro ou novos monstros em runtime"]:kind==="porta"?["prova visual e animacao nativa dependem de rodar Unity", "a fonte se abstem sem dobradica nativa medida; outras mecanicas intactas"]:["sem prova visual da porta/muro em runtime","encaixe exterior continua bloqueado pela regra Room","ainda sem paredes nativas instaladas, rota de assentos ou efeitos"]};
 fs.writeFileSync(p.join(ws,kind==="corneta"?"compilacao-corneta.json":kind==="sala"?"compilacao-sala.json":kind==="monstros"?"compilacao-monstros.json":kind==="porta"?"compilacao-porta.json":"compilacao-cafe.json"),JSON.stringify(result,null,2));return result;
}
module.exports={plan,execute};

