// Histórico detalhado dos clones: confere passos no disco, pastas abríveis e a tela.
const fs=require('fs'),p=require('path'),os=require('os'),assert=require('assert/strict'),vm=require('vm')
const casos=require('../src/casos.cjs')
const raiz=fs.mkdtempSync(p.join(os.tmpdir(),'rip-casos-'))
const mk=(f,t='x')=>{fs.mkdirSync(p.dirname(f),{recursive:true});fs.writeFileSync(f,t)}
const docs=p.join(raiz,'Docs'),gh=p.join(docs,'GitHub'),down=p.join(raiz,'Down'),ad=p.join(raiz,'AppData')
const ext=p.join(gh,'BAIXAR-VIDEOS','extensao-navegadores')
mk(p.join(gh,'CIS','espelho_site.py'));mk(p.join(gh,'CIS','documentos','HTTRACK_PARA_CIS.md'))
mk(p.join(ext,'manifest.json'),'{"version":"0.5.0"}');mk(p.join(ext,'INSTALAR_BAIXAR_VIDEOS.exe'))
const velho=new Date(Date.now()-86400000);fs.utimesSync(p.join(ext,'INSTALAR_BAIXAR_VIDEOS.exe'),velho,velho)
mk(p.join(ext,'streams.js'));mk(p.join(ext,'streams-ui.js'))
const jogo=p.join(down,'Dungeon-Tycoon-SteamRIP.com','Dungeon Tycoon');fs.mkdirSync(jogo,{recursive:true})
const app={getPath:k=>({documents:docs,downloads:down,appData:ad})[k]}
;(async()=>{
 const r=await casos.listar(app)
 assert.equal(r.casos.length,3)
 const [ht,vh,dt]=r.casos
 assert.equal(ht.passos.find(s=>s.titulo.startsWith('4.')).estado,'ok')
 assert.equal(ht.passos.find(s=>s.titulo.startsWith('8.')).estado,'pendente')
 const inst=vh.passos.find(s=>s.titulo.startsWith('7.'))
 assert.equal(inst.estado,'pendente');assert.match(inst.detalhe,/ANTERIOR/)
 assert.equal(vh.final.key,'bvexe');assert.match(vh.destino,/0\.5\.0/)
 assert.equal(dt.passos.find(s=>s.titulo.startsWith('7.')).estado,'pendente')
 assert.match(dt.passos.find(s=>s.titulo.startsWith('7.')).detalhe,/AINDA NÃO EXISTE/)
 for(const c of r.casos)for(const s of c.passos)if(s.abrir)assert(r.pastas.has(s.abrir),'passo aponta para pasta registrada: '+s.abrir)
 assert.equal(r.pastas.get('jogo'),jogo)
 // revelar: só caminho existente
 let aberto=null;const shell={openPath:async f=>{aberto=f;return ''},showItemInFolder:f=>aberto=f}
 await casos.revelar(shell,r.pastas.get('jogo'));assert.equal(aberto,jogo)
 assert.throws(()=>casos.revelar(shell,p.join(raiz,'nada')),/Ainda não existe/)
 // tela: cada passo com caminho mostra "Abrir pasta" e cada pasta final tem botão
 let JSDOM;try{({JSDOM}=require('jsdom'))}catch{console.log('jsdom ausente: tela não testada');return fim()}
 const dom=new JSDOM('<main id=h></main>'),w=dom.window
 const src=fs.readFileSync(p.join(__dirname,'../src/interface/mesas.js'),'utf8')
 const trecho=src.slice(src.indexOf("let casoFoco=''"),src.indexOf('async function historyPanel'))
 const chamadas=[]
 const ctx={document:w.document,navigator:{clipboard:{writeText(){}}},setTimeout,
  el:(t,x,c)=>{const e=w.document.createElement(t);if(x!==undefined)e.textContent=x;if(c)e.className=c;return e},
  b:(t,f)=>{const e=w.document.createElement('button');e.textContent=t;e.onclick=f;return e},
  call:async(k,d)=>{chamadas.push([k,d]);return k==='casos7'?r.casos:k==='doc'?'doc':true},historyPanel(){}}
 ctx.bar=(...i)=>{const d=w.document.createElement('div');d.append(...i);return d}
 vm.runInNewContext(trecho+';this.casosPanel=casosPanel',ctx)
 const host=w.document.getElementById('h');await ctx.casosPanel(host)
 assert.equal(host.querySelectorAll('details.caso7').length,3)
 const botoes=[...host.querySelectorAll('button')].filter(x=>/Abrir/.test(x.textContent))
 assert(botoes.length>=r.pastas.size,'botões de abrir pasta: '+botoes.length)
 const mod=host.querySelector('#caso-dungeon');assert(mod.textContent.includes(jogo))
 const btJogo=[...mod.querySelectorAll('button')].find(x=>x.textContent.includes('Abrir'));btJogo.onclick()
 assert(chamadas.some(([k])=>k==='abrirCaso7'))
 assert([...host.querySelectorAll('button')].some(x=>x.textContent==='Compilar mod'))
 fim()
 function fim(){fs.rmSync(raiz,{recursive:true,force:true});console.log('Histórico dos clones: passos, pastas e botões aprovados.')}
})().catch(e=>{console.error(e);process.exit(1)})
