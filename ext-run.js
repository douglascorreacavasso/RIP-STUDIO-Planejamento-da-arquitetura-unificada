"use strict";
/* Runner do modo navegador/plugin do RIP.
   node ext-run.js "<atalho .lnk | .exe do navegador>"                → lista perfis e extensões
   node ext-run.js "<atalho>" <id-ou-nome-da-extensão> [prefixo-saída] → dossiê + aula + grafo da extensão
   node ext-run.js "<pasta da extensão>" - [prefixo-saída]            → dossiê direto de uma pasta */
const fs=require("node:fs"),path=require("node:path");
const S=require("./src/browser-scan.cjs");
const [,,input,pick,outArg]=process.argv;
if(!input){console.error("uso: node ext-run.js <atalho|exe|pasta> [extensão|-] [saída]");process.exit(1);}
function write(d,prefix){
 const g=S.BX.graphFrom(d,Date.now());
 fs.writeFileSync(prefix+".json",JSON.stringify(d,null,1));
 fs.writeFileSync(prefix+"-grafo.json",JSON.stringify(g,null,1));
 const md=["# Dossiê RIP — "+d.nome+" v"+d.versao,"","- Origem: "+d.origem+" · Manifest V"+d.manifestVersion,"- Licença: "+d.licenca,"- Arquivos: "+d.arquivos.total+" ("+(d.arquivos.bytes/1048576).toFixed(1)+" MB) · código lido: "+(d.arquivos.codigoLido/1048576).toFixed(1)+" MB","",
  "## Permissões",...d.permissoes.map(p=>"- `"+p.perm+"`"+(p.nota?" — "+p.nota:"")),d.todosOsSites?"- acesso a **todos os sites**":"","",
  "## Motor",...d.motor.map(x=>"- "+x),"","## Módulos",...d.modulos.map(m=>"- `"+m.arquivo+"` ("+(m.bytes/1024).toFixed(0)+" KB) — "+m.papel+(m.apis.length?" · APIs: "+m.apis.join(", "):"")+(m.libs.length?" · libs: "+m.libs.join(", "):"")),"",
  "## Mídia suportada",...d.midia.map(x=>"- "+x),"","## Sites com tratamento específico",Object.entries(d.sites).map(([k,v])=>k+" ("+v+")").join(", ")||"nenhum","",
  "## O que sai do computador",...(d.telemetria.length?d.telemetria.map(x=>"- "+x):["- nada identificado"]),"",
  "## Aula — "+d.aula.titulo,...d.aula.passos.map(x=>"- "+x),"","## Receita de reprodução (código próprio)","| peça | como | o original tem |","|---|---|---|",...d.receita.map(r=>"| "+r.peca+" | "+r.como+" | "+(r.presente?"sim":"não")+" |"),"",
  "## Grafo de aprendizado","- "+g.nodes.length+" nós · "+g.edges.length+" arestas (rip-learning-graph/1)"];
 fs.writeFileSync(prefix+".md",md.join("\n"));
 console.log("OK "+prefix+".md | "+d.nome+" | motor: "+d.motor.length+" peças | grafo "+g.nodes.length+" nós");
}
if(fs.existsSync(input)&&fs.statSync(input).isDirectory()){write(S.dossierFromDir(input),outArg||path.join(__dirname,"rip-extensao"));process.exit(0);}
const scan=S.scanBrowser(input);
console.log("Navegador: "+scan.browser.name+" · "+scan.exe);
if(!pick){
 console.log("Você deseja usar o NAVEGADOR ou um PLUGIN? Extensões encontradas:");
 for(const p of scan.profiles){console.log("== perfil "+p.name);for(const x of p.extensions)console.log("  "+x.id+" | "+x.name+" | v"+x.version+" | "+x.locationLabel+(x.enabled?"":" | desativada"));}
 process.exit(0);
}
const all=scan.profiles.flatMap(p=>p.extensions);
const ext=all.find(x=>x.id===pick)||all.find(x=>x.name.toLowerCase().includes(String(pick).toLowerCase()));
if(!ext||!ext.dir){console.error("Extensão não encontrada: "+pick);process.exit(2);}
write(S.dossierFromDir(ext.dir),outArg||path.join(__dirname,"rip-extensao"));
