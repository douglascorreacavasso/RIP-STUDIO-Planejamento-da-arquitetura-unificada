const {app,BrowserWindow,dialog,session}=require('electron'),fs=require('fs'),p=require('path'),assert=require('assert/strict');
const root=p.resolve(__dirname,'..'),base=process.env.RIP_TEST_ROOT
if(!base||!p.isAbsolute(base)||!fs.statSync(base).isDirectory())throw Error('Defina RIP_TEST_ROOT a um diretório de testes dedicado')
const fixture=fs.mkdtempSync(p.join(base,'rip-receipt-ui-'));
for(const k of ['userData','appData','documents','downloads','temp','sessionData','logs']){const dir=p.join(fixture,k);fs.mkdirSync(dir,{recursive:true});app.setPath(k,dir)}
const rec=p.join(fixture,'receipt.json'),target=p.join(fixture,'documents');let count=0
fs.writeFileSync(rec,JSON.stringify({schema:'rip.project-receipt.v1',id:'cis-biblioteca-efeitos-20261223',objective:'Exemplo de recibo externo',status:'external-verified',provenance:'Fixture de teste',evidence:'Validação de exemplo'}))
const harnessFile=p.join(fixture,'harness.html');fs.writeFileSync(harnessFile,'<!doctype html><html><body><main id=h></main></body></html>')
dialog.showOpenDialog=async()=>({canceled:false,filePaths:[++count%2===1?rec:target]})
const timeout=setTimeout(()=>{console.error('FAIL watchdog');app.exit(1)},45000)
app.whenReady().then(async()=>{try{
 session.defaultSession.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*','ws://*/*','wss://*/*']},(d,cb)=>cb({cancel:true}));
 const win=new BrowserWindow({show:false,width:1440,height:900,webPreferences:{preload:p.join(root,'src','preload.cjs'),sandbox:true,contextIsolation:true,nodeIntegration:false}});
 require(p.join(root,'src','mesa-ipc.cjs'))(win)
 await win.loadFile(harnessFile);
 const run=s=>win.webContents.executeJavaScript(s),call=(key,data)=>run('Oficina.call('+JSON.stringify(key)+','+JSON.stringify(data||{})+')');
 const initial=await call('casos7');assert.equal(initial.length,3);console.log('3 legacy cases retained')
 let receipt=await call('importReceipt7');assert.equal(receipt.added,true);assert.equal(receipt.receipt.status,'external-verified');assert.equal((await call('importReceipt7')).added,false)
 const all=await call('casos7');assert.equal(all.length,4);assert.equal(all[3].id,'intake-cis-biblioteca-efeitos-20261223');assert(!all[3].completo)
 await assert.rejects(()=>call('continuarCaso7',{id:all[3].id}),/Caso desconhecido/)
 const src=fs.readFileSync(p.join(root,'src','interface','mesas.js'),'utf8');const snippet=src.slice(src.indexOf("let casoFoco=''"),src.indexOf('async function historyPanel'))
 const harness="window.el=(t,x,c)=>{const e=document.createElement(t);if(x!==undefined)e.textContent=x;if(c)e.className=c;return e};window.b=(t,f)=>{const e=el('button',t);e.onclick=f;return e};window.bar=(...children)=>{let n=el('div');n.append(...children);return n};window.glyph=()=>document.createElementNS('http://www.w3.org/2000/svg','svg');window.call=(k,d)=>Oficina.call(k,d);window.show=()=>{};window.status=()=>{};"+snippet+"\ncasosPanel(document.getElementById('h'));"
 await run(harness);assert.equal(await run("document.querySelectorAll('.caso7').length"),4)
 assert.equal(await run("document.querySelectorAll('#caso-intake-cis-biblioteca-efeitos-20261223 .go7').length"),0)
 assert.equal(await run("[...document.querySelectorAll('button')].some(b=>b.textContent==='Importar recibo de projeto')"),true)
 fs.writeFileSync(p.join(fixture,'history.png'),(await win.webContents.capturePage()).toPNG())
 fs.writeFileSync(p.join(app.getPath('userData'),'project-intake-v1.json'),'{broken')
 const bad=await call('casos7');assert.equal(bad.length,4);assert.equal(bad[3].id,'intake-invalid');assert.equal(bad[3].passos[0].estado,'falha')
 console.log('RIP IPC + renderer: 12 assertions passed (fixture; no production data).',fixture);clearTimeout(timeout);app.exit(0)
 }catch(e){console.error(e);clearTimeout(timeout);app.exit(1)}})

