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
if(input==="visao"){
 /* node ext-run.js visao <original> <minha> <armazenamento-da-original> [--saida p] [--hls-local p]
    abre as telas reais das duas num Chromium, aperta os botões e compara o que aparece e o que muda (precisa de puppeteer-core) */
 const {spawnSync}=require("node:child_process");
 const r=spawnSync(process.execPath,[path.join(__dirname,"src","visao","comparar-extensoes.mjs"),...process.argv.slice(3)],{stdio:"inherit",env:{...process.env,ELECTRON_RUN_AS_NODE:"1"}});
 process.exit(r.status==null?1:r.status);
}
if(input==="arena"){
 /* node ext-run.js arena <pasta-da-minha-extensao> <pasta Local Extension Settings\<id-da-original>> [trecho-do-host] [--saida p] */
 const args=process.argv.slice(3),i=args.indexOf("--saida"),out=i>=0?args.splice(i,2)[1]:path.join(__dirname,"rip-arena");
 const [minha,storage,host]=args;if(!minha||!storage){console.error("uso: node ext-run.js arena <minha> <storage-da-original> [host]");process.exit(1);}
 const A=require("./src/arena-extensao.cjs"),gab=A.lerGabarito(storage,host);
 if(!gab.itens.length){console.error("A original não tem capturas gravadas"+(host?" de "+host:"")+" no perfil.");process.exit(2);}
 // ações que a original oferece em cada item (lidas das mensagens de idioma dela) viram exigência da arena
 let acoes=[];try{const dirOrig=path.join(path.dirname(path.dirname(storage)),"Extensions",path.basename(storage));const ver=fs.readdirSync(dirOrig).sort().pop();const loc=["pt_BR","pt","en"].map(l=>path.join(dirOrig,ver,"_locales",l,"messages.json")).find(f=>fs.existsSync(f));if(loc)acoes=Object.entries(JSON.parse(fs.readFileSync(loc,"utf8"))).filter(([k])=>/^action_/.test(k)).map(([,v])=>String(v.message||""));}catch{}
 A.arena({pastaMinha:minha,gabarito:gab,acoes}).then(r=>{
  const md=["# Arena RIP — "+path.basename(path.resolve(minha)),"","Gabarito (gravado pela extensão original no navegador): **"+gab.titulo+"** · CDN "+gab.cdn+" · "+gab.itens.length+" qualidades","",
   "| qualidade | frame | tipo | duração | tamanho original |","|---|---|---|---|---|",...gab.itens.map(x=>"| "+(x.height||"?")+"p | "+x.frameId+" | "+x.type+" | "+(x.duration?Math.round(x.duration)+" s":"—")+" | "+(x.filesize?(x.filesize/1048576).toFixed(1)+" MB":"—")+" |"),"",
   "## Resultado: "+(r.aprovado?"APROVADO":"REPROVADO"),"",...r.passos.map(p=>"- "+(p.ok?"✔":"✖")+" "+p.nome+(p.detalhe?" — "+p.detalhe:""))].join("\n");
  fs.writeFileSync(out+".md",md);fs.writeFileSync(out+".json",JSON.stringify({gabarito:gab,resultado:{aprovado:r.aprovado,passos:r.passos,ms:r.ms}},null,1));
  console.log((r.aprovado?"APROVADO":"REPROVADO")+" | "+out+".md");for(const p of r.passos)console.log((p.ok?"  ok  ":"  FALHA ")+p.nome+(p.detalhe?" — "+p.detalhe:""));process.exit(r.aprovado?0:3);
 }).catch(e=>{console.error(e);process.exit(4);});
 return;
}
if(input==="mimetismo"){
 /* node ext-run.js mimetismo <pasta-alvo> <ext1> [ext2 ...] [--saida prefixo] */
 const args=process.argv.slice(3),i=args.indexOf("--saida"),out=i>=0?args.splice(i,2)[1]:path.join(__dirname,"rip-mimetismo");
 const [alvo,...exts]=args;if(!alvo||!exts.length){console.error("uso: node ext-run.js mimetismo <alvo> <ext...> [--saida p]");process.exit(1);}
 const M=require("./src/core/mimetismo-vscode.js")();
 const lista=(root)=>{const fl=[];(function w(r,d){if(d>7)return;for(const e of fs.readdirSync(path.join(root,r),{withFileTypes:true})){const rel=r?r+"/"+e.name:e.name;if(e.isDirectory()){if(!/^(node_modules|\.git|vendor|dist-electron)$/.test(e.name))w(rel,d+1);}else if(e.isFile())fl.push({path:rel,size:fs.statSync(path.join(root,rel)).size});}})("",0);return fl;};
 const ler=root=>rel=>{const p=path.join(root,rel);return fs.statSync(p).size<12e6?fs.readFileSync(p,"utf8"):"";};
 const dossies=exts.map(d=>M.dossie({pkg:JSON.parse(fs.readFileSync(path.join(d,"package.json"),"utf8")),files:lista(d),read:ler(d)}));
 let alvoTexto="";for(const f of lista(alvo))if(/\.(js|mjs|cjs|py|html)$/i.test(f.path)&&f.size<4e6)alvoTexto+="\n"+fs.readFileSync(path.join(alvo,f.path),"utf8");
 const base=path.basename(path.resolve(alvo)),nomeAlvo=/^(programa|src|web|app)$/i.test(base)?path.basename(path.dirname(path.resolve(alvo))):base;
 const r=M.comparar(dossies,alvoTexto),g=M.grafo(r,nomeAlvo);
 fs.writeFileSync(out+".json",JSON.stringify({resultado:r,dossies},null,1));fs.writeFileSync(out+"-grafo.json",JSON.stringify(g,null,1));
 fs.writeFileSync(out+".md",["# Mimetismo RIP — "+path.basename(path.resolve(alvo)),"","Extensões estudadas: "+r.extensoes.join(", "),"","**"+r.resumo+"**","","| funcionalidade | quem tem | alvo tem? |","|---|---|---|",...r.matriz.map(l=>"| "+l.funcionalidade+" | "+l.extensoes.join(", ")+" | "+(l.alvoTem?"sim":"**não**")+" |"),"","## Por extensão",...dossies.map(d=>"- **"+d.nome+"** v"+d.versao+" — "+d.arquivosLidos+" arquivos lidos ("+(d.bytesLidos/1048576).toFixed(1)+" MB) · comandos: "+(d.comandos.join(", ")||"—")+" · funcionalidades: "+d.funcionalidades.join(", ")+" · bibliotecas: "+(d.bibliotecas||[]).join(", ")),"","Grafo: "+g.nodes.length+" nós · "+g.edges.length+" arestas"].join("\n"));
 console.log("OK "+out+".md | "+r.resumo.slice(0,160));process.exit(0);
}
if(input==="comparar"){
 const [a,b,out]=[pick,outArg,process.argv[5]];if(!a||!b){console.error("uso: node ext-run.js comparar <pasta-original> <pasta-minha> [saída]");process.exit(1);}
 const c=S.BX.compararMotores(S.dossierFromDir(a),S.dossierFromDir(b)),p=out||path.join(__dirname,"rip-comparacao");
 fs.writeFileSync(p+".json",JSON.stringify(c,null,1));
 fs.writeFileSync(p+".md",["# Comparação de motores — RIP","","- Original: "+c.original,"- Minha: "+c.meu,"","**"+c.resumo+"**","","| peso | aspecto | original | minha | efeito | correção |","|---|---|---|---|---|---|",...c.lacunas.map(l=>"| "+l.peso+" | "+l.aspecto+" | "+l.original+" | "+l.meu+" | "+l.efeito+" | "+l.correcao+(l.regra?" (regra do projeto)":"")+" |"),"","## Iguais nos pontos medidos",...c.iguais.map(x=>"- "+x),"","## Aula",...c.aula.map(x=>"- "+x)].join("\n"));
 const t=Date.now(),sl=x=>String(x).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/(^-|-$)/g,"").slice(0,40);
 const A="projeto:ext-"+sl(c.original.split(" v")[0]),B="projeto:ext-"+sl(c.meu.split(" v")[0]),nodes=[{id:A,type:"projeto",label:"Extensão · "+c.original,count:1,last:t},{id:B,type:"projeto",label:"Extensão · "+c.meu,count:1,last:t}],edges=[{from:A,to:B,type:"comparado-com",count:1,last:t}];
 for(const l of c.lacunas){const id="tema:comparacao/"+sl(l.aspecto);nodes.push({id,type:"tema",label:l.aspecto+" — "+l.correcao.slice(0,60),count:1,last:t});edges.push({from:A,to:id,type:"tem",count:1,last:t},{from:B,to:id,type:l.regra?"regra-do-projeto":"faltava",count:1,last:t});}
 fs.writeFileSync(p+"-grafo.json",JSON.stringify({schema:"rip-learning-graph/1",version:1,enabled:true,nodes,edges,events:[{id:"ev-cmp-"+t.toString(36),kind:"evidence",at:t,nodes:[A,B],outcome:c.resumo.slice(0,170),source:"rip:comparacao"}]},null,1));
 console.log("OK "+p+".md | "+c.resumo);process.exit(0);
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
