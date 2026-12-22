// Histórico dos clones: passos conferidos no disco, botões abrem a VERSÃO CLONADA,
// e as etapas que o RIP faz sozinho (cópia do jogo, instalar mod, conferir BepInEx).
const fs=require('fs'),p=require('path'),os=require('os'),assert=require('assert/strict'),vm=require('vm')
const casos=require('../src/casos.cjs')
const raiz=fs.mkdtempSync(p.join(os.tmpdir(),'rip-casos-'))
const mk=(f,t='x')=>{fs.mkdirSync(p.dirname(f),{recursive:true});fs.writeFileSync(f,t)}
const docs=p.join(raiz,'Docs'),gh=p.join(docs,'GitHub'),down=p.join(raiz,'Down'),ad=p.join(raiz,'AppData'),ud=p.join(raiz,'UD')
const ext=p.join(gh,'BAIXAR-VIDEOS','extensao-navegadores')
mk(p.join(gh,'CIS','espelho_site.py'));mk(p.join(gh,'CIS','documentos','HTTRACK_PARA_CIS.md'))
mk(p.join(ext,'manifest.json'),'{"version":"0.5.0"}');mk(p.join(ext,'streams.js'));mk(p.join(ext,'streams-ui.js'))
const jogo=p.join(down,'Dungeon-Tycoon-SteamRIP.com','Dungeon Tycoon')
mk(p.join(jogo,'DungeonTycoon.exe'),'exe');mk(p.join(jogo,'DungeonTycoon_Data','Managed','Assembly-CSharp.dll'),'dll')
fs.mkdirSync(p.join(gh,'RIP STUDIO — Planejamento da arquitetura unificada','.git'),{recursive:true}) // RIP falso: o teste nunca toca o repositório real
const app={getPath:k=>({documents:docs,downloads:down,appData:ad,userData:ud})[k]}
;(async()=>{
 let r=await casos.listar(app)
 const [ht,vh,dt]=r.casos
 assert.equal(r.casos.length,3)
 // o botão principal de cada caso abre a versão clonada, nunca o original
 assert.equal(ht.final.caminho,p.join(gh,'CIS'))
 assert.equal(vh.final.caminho,ext)
 assert.equal(dt.final.caminho,r.L.clone);assert.notEqual(dt.final.caminho,jogo)
 for(const c of r.casos){
  assert(!c.final.original)
  for(const s of c.passos)if(s.abrir){assert(r.pastas.has(s.abrir));assert(!c.pastas.find(f=>f.key===s.abrir&&f.original),'passo abre original: '+s.abrir)}
  assert(c.resumo.length>60,'resumo claro')
 }
 assert.match(dt.resumo,/CÓPIA do jogo/)
 assert.equal(dt.completo,false);assert(dt.feitos<dt.passos.length)
 assert(dt.passos.some(s=>s.decisao),'GitHub vira decisão sim/não')
 // etapas automáticas do RIP
 const I=casos._interno,L=r.L,log=()=>{}
 assert(L.rip.startsWith(raiz),'teste isolado do repositório real')
 await I.copiarJogo(L,log)
 assert(fs.existsSync(p.join(L.clone,'DungeonTycoon.exe')));assert(fs.existsSync(p.join(L.clone,'DungeonTycoon_Data','Managed','Assembly-CSharp.dll')))
 mk(p.join(L.mod,'Plugin.cs'),'//');mk(p.join(L.mod,'caveirona.png'),'png');mk(p.join(L.mod,'as_porta.png'),'png')
 const dll=p.join(L.mod,'bin','Release','netstandard2.1','RipMod.dungeon-tycoon-caveira-as.dll');mk(dll,'dll')
 assert.equal(I.dllMod(L),dll)
 await I.instalarMod(L,dll,log)
 for(const f of ['RipMod.dungeon-tycoon-caveira-as.dll','caveirona.png','as_porta.png'])assert(fs.existsSync(p.join(L.clone,'BepInEx','plugins','RipMod',f)),f)
 mk(L.bepZip,'zip falso')
 await assert.rejects(I.instalarBep(L,log),/não confere/)
 r=await casos.listar(app)
 const d2=r.casos[2],est=t=>d2.passos.find(s=>s.titulo===t).estado
 assert.equal(est('Cópia do jogo criada'),'ok');assert.equal(est('Mod compilado'),'ok');assert.equal(est('Mod instalado na cópia'),'ok')
 assert.equal(est('Carregador de mods (BepInEx) na cópia'),'pendente');assert.equal(est('Testado na arena'),'pendente')
 // regressão 22/12: "mod carregado" no registro NÃO basta (o jogo ficava numa tela escura)
 mk(p.join(L.clone,'BepInEx','LogOutput.log'),'RIP: mod carregado com 4 itens');r=await casos.listar(app);assert.equal(r.casos[2].passos.find(s=>s.titulo==='Testado na arena').estado,'pendente')
 // decisão "não" conta como passo resolvido
 await casos.decidir(app,'videohunter','nao')
 r=await casos.listar(app);assert.equal(r.casos[1].passos.find(s=>s.titulo==='Subir no GitHub?').estado,'ok')
 // revelar
 let aberto=null;const shell={openPath:async f=>{aberto=f;return ''},showItemInFolder:f=>aberto=f}
 await casos.revelar(shell,r.pastas.get('clone'));assert.equal(aberto,L.clone)
 assert.throws(()=>casos.revelar(shell,p.join(raiz,'nada')),/Ainda não existe/)
 // tela
 let JSDOM;try{({JSDOM}=require('jsdom'))}catch{console.log('jsdom ausente: tela não testada');return fim()}
 const dom=new JSDOM('<main id=h></main>'),w=dom.window
 const src=fs.readFileSync(p.join(__dirname,'../src/interface/mesas.js'),'utf8')
 const trecho=src.slice(src.indexOf("let casoFoco=''"),src.indexOf('async function historyPanel'))
 const chamadas=[]
 const ctx={window:{},document:w.document,navigator:{clipboard:{writeText(){}}},setTimeout,
  el:(t,x,c)=>{const e=w.document.createElement(t);if(x!==undefined)e.textContent=x;if(c)e.className=c;return e},
  b:(t,f)=>{const e=w.document.createElement('button');e.textContent=t;e.onclick=f;return e},
  glyph:()=>w.document.createElementNS('http://www.w3.org/2000/svg','svg'),
  call:async(k,d)=>{chamadas.push([k,d]);return k==='casos7'?r.casos:k==='doc'?'doc':true},historyPanel(){}}
 vm.runInNewContext(trecho+';this.casosPanel=casosPanel',ctx)
 const host=w.document.getElementById('h');await ctx.casosPanel(host)
 assert.equal(host.querySelectorAll('section.caso7').length,3)
 const soltos=[...host.querySelectorAll('section.caso7 button')].filter(x=>!x.className)
 assert.equal(soltos.length,0,'todo botão segue o estilo (link7/accent)')
 assert.equal([...host.querySelectorAll('button.accent')].filter(x=>/Continuar até terminar/.test(x.textContent)).length,3)
 const mod=host.querySelector('#caso-dungeon');assert(mod.textContent.includes(L.clone))
 ;[...mod.querySelectorAll('button.link7')].find(x=>x.textContent.includes('Abrir')).onclick()
 assert(chamadas.some(([k])=>k==='abrirCaso7'))
 assert([...mod.querySelectorAll('button')].some(x=>x.textContent==='Sim, subir'))
 fim()
 function fim(){fs.rmSync(raiz,{recursive:true,force:true});console.log('Histórico dos clones: versão clonada, passos automáticos, decisão e tela aprovados.')}
})().catch(e=>{console.error(e);process.exit(1)})
