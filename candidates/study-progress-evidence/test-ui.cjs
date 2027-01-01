'use strict';const fs=require('fs'),assert=require('node:assert/strict'),{chromium}=require('playwright'),{applyStudyProgress}=require('./study-progress.cjs');
const titles=['Pasta acessível','Código-fonte','Objetivo registrado','Inventário','Matriz de integração','Testes em simulação'];
function base(id,nome){return {id,nome,local:true,tag:'Estudo',destino:'Estudo funcional',objetivo:'fixture objective',pct:null,marco:null,completo:true,feitos:6,linguagem:'Python',root:'fixture',final:{rotulo:'Projeto',caminho:'fixture',existe:true},passos:titles.map((titulo,i)=>({titulo,estado:'ok',detalhe:i===5?'7/7 aprovados no relatório salvo.':'Registro localizado'})),objectiveProgress:{error:false,pending:0,phase:null,proved:0,reviewHolds:0}}}
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
 const page=await browser.newPage({viewport:{width:1160,height:640}});
 const rows=[base('usb','Estudo USB · fixture'),base('robot','Estudo mecânico · fixture'),base('pending','Projeto com objetivo aberto · fixture'),base('missing','Estudo sem relatório · fixture')];
 rows[0].externalUsbCapability={capability:'mesa3d.independent_usb.completed_job',completed:true,evidenceVerified:true,scope:'capability_only'};
 rows[2].objectiveProgress.pending=1;rows[2].objectiveProgress.phase='Em esclarecimento';
 rows[3].passos[5].estado='pendente';rows[3].passos[5].detalhe='Relatório ausente ou inválido.';rows[3].feitos=5;rows[3].completo=false;
 const source=applyStudyProgress(fs.readFileSync(__dirname+'/public-renderer-fixture.js','utf8'));
 const start=source.slice(0,source.indexOf('async function casosPanel')); // actual installed start renderer
 await page.setContent('<!doctype html><html><head><meta charset=utf-8><style>body{margin:24px;background:#131d23;color:#e7f5f5;font-family:Arial,sans-serif}button{font:inherit;background:#182c3a;color:#e7f5f5;border:1px solid #36525d;border-radius:8px}button svg{width:18px;height:18px} .caso5row{margin-bottom:8px}.caso5{width:100%;display:grid;align-items:center;grid-template-columns:38px minmax(300px,1fr) 158px 54px 32px 150px;gap:10px;padding:12px;text-align:left}.caso5nome{display:flex;flex-direction:column;gap:4px}.caso5barra{height:8px;background:#32404b;border-radius:8px;overflow:hidden}.caso5barra i{display:block;height:100%;background:#8df5b5}.caso5prog{overflow:hidden}.caso5prog span{font-size:13px}</style></head><body><h3>Fixture sintética — correção da barra de estudo</h3><main id=W></main></body></html>');
 // Self-contained synthetic visual fixture (not installed RIP screenshot).
 await page.evaluate(({source,rows})=>{
 const W=document.getElementById('W'),paths={programar:''},icons={clone:''},LG={summary:()=>({nodes:0,edges:0})},learningGraph={};let casoFoco,operationFocus,projects={};
 const el=(t,v,c)=>{let n=document.createElement(t);if(v!==undefined)n.textContent=v;if(c)n.className=c;return n};
 const b=(label,fn)=>{let n=el('button',label);n.onclick=fn;return n};
 const bar=(...children)=>{const n=el('div');n.append(...children);return n};
 const glyph=()=>document.createElementNS('http://www.w3.org/2000/svg','svg');
 const call=async()=>rows,show=()=>{},register=()=>{},opLegend=()=>el('span','Legenda'),opTrail=()=>el('div'),filterMesa=()=>{},asidePopup=()=>{};
 const continueProjectControl=()=>({wrap:el('div'),next:b('Continuar'),feedback:el('span')});
 eval(source+'\nstart();');
 },{source:start,rows});
 await page.locator('.caso5row').nth(3).waitFor();
 const cards=await page.locator('.caso5row').evaluateAll(nodes=>nodes.map(n=>({text:n.querySelector('.caso5prog span').textContent,width:n.querySelector('.caso5barra i').style.width,tag:n.querySelector('.caso5tag').textContent,usb:!!n.querySelector('.rip-external-usb-capability'),aria:n.querySelector('.caso5barra').getAttribute('aria-valuenow')})));
 assert.deepEqual(cards.map(x=>[x.text,x.width,x.aria]),[['100% · Estudo','100%','100'],['100% · Estudo','100%','100'],['Preparação','0%',null],['Preparação','0%',null]]);
 assert.equal(cards[0].usb,true);assert.equal(cards[1].usb,false);assert.equal(cards[0].tag,'Estudo concluído');assert.equal(cards[2].tag,'Estudo');
 await page.screenshot({path:__dirname+'/study-progress-fixture.png',fullPage:true});
 console.log('4 real-renderer DOM rows PASS',JSON.stringify(cards));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
