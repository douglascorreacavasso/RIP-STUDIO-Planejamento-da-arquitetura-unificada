'use strict';
const {app,BrowserWindow,dialog,session}=require('electron'),fs=require('fs'),p=require('path'),assert=require('assert/strict');
const root=p.resolve(__dirname,'..'),base=process.env.RIP_TEST_ROOT;
if(!base||!p.isAbsolute(base)||!fs.statSync(base).isDirectory())throw Error('Fixture root missing');
const fixture=fs.mkdtempSync(p.join(base,'emotion-rip-ui-'));for(const k of ['userData','appData','documents','downloads','temp','sessionData','logs']){const d=p.join(fixture,k);fs.mkdirSync(d,{recursive:true});app.setPath(k,d)}
dialog.showOpenDialog=async()=>({canceled:false,filePaths:[p.join(fixture,'documents')]});
const timeout=setTimeout(()=>{console.error('FAIL watchdog');app.exit(1)},60000);
app.whenReady().then(async()=>{try{
 session.defaultSession.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*','ws://*/*','wss://*/*']},(d,cb)=>cb({cancel:true}));
 const win=new BrowserWindow({show:false,width:1440,height:900,webPreferences:{preload:p.join(root,'src','preload.cjs'),sandbox:true,contextIsolation:true,nodeIntegration:false,webSecurity:true}});
 require(p.join(root,'src','mesa-ipc.cjs'))(win);
 await win.loadFile(p.join(root,'src','interface','app.html'));
 const run=s=>win.webContents.executeJavaScript(s),wait=async(s)=>{for(let i=0;i<100;i++){if(await run(s))return;await new Promise(r=>setTimeout(r,150))}throw Error('Timeout: '+s)};
 await wait("[...document.querySelectorAll('button')].some(b=>b.textContent==='Preparar dossiê multimídia')");
 await run("[...document.querySelectorAll('button')].find(b=>b.textContent==='Preparar dossiê multimídia').click()");
 const video=fs.readFileSync(process.env.RIP_TEST_VIDEO).toString('base64');
 await run(`(async()=>{
 const vals={id:'emotion-redesign-r1',objective:'Redesenhar 35 bancadas EMOTION, validar o visor sintético e documentar limites.',language:'HTML CSS JavaScript',targetFile:'emotion35.html',criteria:'35 bancadas e análise ROI verificável',interface:'Azul marinho e ciano'};
 for(const [k,v] of Object.entries(vals)){let el=document.getElementById(k);el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))}
 const dt=new DataTransfer();
 for(const phase of [0,3]){const c=document.createElement('canvas');c.width=160;c.height=100;const ctx=c.getContext('2d');const img=ctx.createImageData(160,100);for(let y=0;y<100;y++)for(let x=0;x<160;x++){let v=(x<35||x>140)?[180,121,75,255]:[55,75,92,255];if(x>=40&&x<121&&y>=10&&y<90)v=[72,154,143,255];if(x>=50&&x<110&&y>=24&&y<54)v=[190,232,202,255];if((x>=59&&x<65||x>=89&&x<95)&&y>=30&&y<37-phase)v=[20,38,43,255];if(x>=72&&x<83&&y>=43&&y<47)v=[20,38,43,255];img.data.set(v,(y*160+x)*4)}ctx.putImageData(img,0,0);const blob=await new Promise(r=>c.toBlob(r,'image/png'));dt.items.add(new File([blob],'robo-'+phase+'.png',{type:'image/png'}))}
 dt.items.add(new File([Uint8Array.from(atob('${video}'),x=>x.charCodeAt(0))],'movimento.webm',{type:'video/webm'}));const input=document.getElementById('attachments');input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}));
 })()`);
 await wait("document.getElementById('result').textContent.includes('3 referências identificadas')");
 await run("document.getElementById('queue').click()");
 const manifest=JSON.parse(await run("document.getElementById('result').textContent"));assert.equal(manifest.attachments.length,3);assert.equal(manifest.status,'queued');fs.writeFileSync(p.join(fixture,'brief.json'),JSON.stringify(manifest,null,2));
 await run("document.getElementById('register-brief').click()");
 await wait("document.getElementById('analysis-result').textContent.includes('Projeto registrado na fila')");
 let cards=await run("Oficina.call('casos7')");let q=cards.find(x=>x.id==='intake-emotion-redesign-r1');assert(q&&!q.completo&&q.destino==='queued');fs.writeFileSync(p.join(fixture,'queued.json'),JSON.stringify(q,null,2));fs.writeFileSync(p.join(fixture,'queued.png'),(await win.webContents.capturePage()).toPNG());
 await run("document.getElementById('synthetic-confirm').checked=true;document.getElementById('run-analysis').click()");
 await wait("document.getElementById('analysis-result').textContent.includes('rip.brief-analysis.v1')");
 const analysis=JSON.parse(await run("document.getElementById('analysis-result').textContent"));assert.equal(analysis.wholeTracks,1);assert.equal(analysis.roiTracks,3);assert.equal(analysis.stableTracks,3);assert.match(analysis.decision,/hipótese/);
 cards=await run("Oficina.call('casos7')");let done=cards.find(x=>x.id==='intake-emotion-redesign-r1');assert(done&&!done.completo&&done.destino==='rip-analysis');assert.equal(done.feitos,2);
 fs.writeFileSync(p.join(fixture,'analysis.json'),JSON.stringify(analysis,null,2));fs.writeFileSync(p.join(fixture,'history-card.json'),JSON.stringify(done,null,2));fs.writeFileSync(p.join(fixture,'analysis.png'),(await win.webContents.capturePage()).toPNG());
 console.log('PASS: actual RIP home + intake UI, 3 selected refs, queued card, real RIPVision/Tracking main IPC: 1→3 tracks and analysis status; no program completion. '+fixture);clearTimeout(timeout);app.exit(0)
 }catch(e){console.error(e);clearTimeout(timeout);app.exit(1)}})

