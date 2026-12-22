"use strict";
/* RIP · gera um mod para jogo Unity (Mono) só apontando a pasta do jogo e um pedido (mod.json).
   node mod-run.js "<pasta do jogo>" "<pasta do pedido com mod.json e as imagens>" ["<pasta de saída>"]
   Saída: Plugin.cs, .csproj, COMPILAR_E_INSTALAR.bat, imagens, AULA.md, grafo.json, mapa-classes.json. */
const fs=require("node:fs"),path=require("node:path");
const Meta=require("./src/core/dotnet-meta.js")(),Mod=require("./src/core/mod-unity.js")();
const [,,jogo,pedido,saidaArg]=process.argv;
if(!jogo||!pedido){console.error("uso: node mod-run.js <pasta do jogo> <pasta do pedido> [saída]");process.exit(1);}
const dataDir=fs.readdirSync(jogo).find(n=>/_Data$/.test(n)&&fs.existsSync(path.join(jogo,n,"Managed","Assembly-CSharp.dll")));
if(!dataDir){console.error("Não achei <Jogo>_Data/Managed/Assembly-CSharp.dll: o jogo não é Unity Mono (IL2CPP não serve para este modo).");process.exit(2);}
const map=Meta.read(fs.readFileSync(path.join(jogo,dataDir,"Managed","Assembly-CSharp.dll")));
const spec=JSON.parse(fs.readFileSync(path.join(pedido,"mod.json"),"utf8"));
/* cenários que viram cômodo: o RIP acha portas, assentos, luzes, tira o teto e abre os vãos */
const pm0=path.join(pedido,"modelos"),salas={},pecas=[];
for(const i of spec.itens.filter(x=>x.visual==="sala")){const J=JSON.parse(fs.readFileSync(path.join(pm0,i.modelo+".rmodelo.json"),"utf8")),q=require("./src/core/sala3d.js").preparar(J,"sala_"+i.modelo,{teleporte:!!(i.sala&&i.sala.teleporte)});salas[i.id]=q.anatomia;pecas.push(["sala_"+i.modelo,q.modelo]);if(q.porta)pecas.push(["sala_"+i.modelo+"_porta",q.porta]);console.log("cenário "+i.nome+": "+q.anatomia.portas.length+" portas, "+q.anatomia.assentos.length+" assentos, "+q.anatomia.luzes.length+" luzes, "+q.anatomia.janelas.length+" janelas"+(q.anatomia.teto?", teto retirado":""));}
const winJogo=process.env.RIP_JOGO_WIN||path.resolve(jogo);
const r=Mod.gerar(map,spec,{salas,jogo:winJogo,dataDir,data:new Date().toISOString().slice(0,10),at:Date.now()});
const saida=saidaArg||path.join(pedido,"gerado");
fs.mkdirSync(saida,{recursive:true});
for(const [n,c] of Object.entries(r.arquivos))fs.writeFileSync(path.join(saida,n),c);
for(const f of new Set(spec.itens.flatMap(i=>["modelo3d","sala"].includes(i.visual)?[i.icone]:[i.icone,i.mundo||i.icone,i.mundoAberta].filter(Boolean)).concat((spec.monstros||[]).concat(spec.modos||[]).map(m=>m.icone))))fs.copyFileSync(path.join(pedido,f),path.join(saida,f));
/* modelos 3D convertidos pelo RIP (pedido/modelos → gerado/modelos) */
const pm=path.join(pedido,"modelos");if(fs.existsSync(pm)){fs.mkdirSync(path.join(saida,"modelos"),{recursive:true});for(const f of fs.readdirSync(pm))if(/\.(json|png|jpe?g)$/i.test(f))fs.copyFileSync(path.join(pm,f),path.join(saida,"modelos",f));}
if(pecas.length)fs.mkdirSync(path.join(saida,"modelos"),{recursive:true});for(const [n,m] of pecas)fs.writeFileSync(path.join(saida,"modelos",n+".rmodelo.json"),JSON.stringify(m));
fs.writeFileSync(path.join(saida,"grafo.json"),JSON.stringify(r.grafo,null,1));
fs.writeFileSync(path.join(saida,"mapa-classes.json"),JSON.stringify({counts:map.counts,descoberta:r.descoberta},null,1));
const d=r.descoberta;
fs.writeFileSync(path.join(saida,"AULA.md"),["# "+r.aula.titulo,"",...r.aula.passos.map(p=>"- "+p),"","## Itens",
 ...spec.itens.map(i=>"- **"+i.nome+"** (id "+i.id+") · "+i.categoria+" · preço "+i.preco+" · base "+i.base.tipo+(i.base.campo?" "+i.base.campo+"="+i.base.valor:"")+(i.visual==="modelo3d"?" · modelo 3D "+i.modelo:"")+" · "+i.descricao),"",
 ...((spec.monstros||[]).length?["## Monstros (grátis desde o início)",...spec.monstros.map(m=>"- **"+m.nome+"** (id "+m.id+") · modelo 3D "+m.modelo+(m.gigante?" · gigante: 2× tamanho, 2× vida, mesmo ataque, XP bônus inteira para cada guerreiro que bateu":"")+(m.chefe?" · chefe (vai no gerador de chefe)":"")+" · "+(m.descricao||"")),""]:[]),
 "## Como instalar","1. BepInEx 5 (x64) extraído na pasta do jogo (winhttp.dll ao lado do .exe).","2. Dê dois cliques em COMPILAR_E_INSTALAR.bat (precisa do SDK .NET). Veja compilar.log.","3. Abra o jogo. O log do mod fica em BepInEx/LogOutput.log (procure por \"RIP:\").","",
 "## Como desinstalar","Apague a pasta BepInEx/plugins/RipMod."+spec.slug+". Saves que usaram os itens novos precisam do mod para carregar."].join("\n"));
console.log("OK "+saida+" | "+map.counts.types+" classes lidas | banco "+d.registro.classe+" · ficha "+d.ficha.classe+" · desbloqueio "+(d.desbloqueio&&d.desbloqueio.classe)+" · menu "+(d.menu&&d.menu.classe)+" | grafo "+r.grafo.nodes.length+" nós");
