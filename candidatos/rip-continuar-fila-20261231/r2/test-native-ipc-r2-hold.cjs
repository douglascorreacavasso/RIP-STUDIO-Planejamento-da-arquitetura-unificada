'use strict'
const fs=require('fs'),p=require('path'),Module=require('module'),url=require('node:url'),crypto=require('crypto');
const stage=process.env.RIP_CONT_STAGE,original=process.env.RIP_TEST_PROFILE,copy=p.join(stage,'ipc-profile-with-hold-fixture');fs.mkdirSync(copy);fs.mkdirSync(p.join(copy,'project-dialogue-v1'));
for(const f of ['oficina.json','objetivos-rip-v1.json','operacoes-rip-v1.json','project-source-links-v1.json','project-review-associations-v1.json']){if(fs.existsSync(p.join(original,f)))fs.copyFileSync(p.join(original,f),p.join(copy,f))}
for(const f of fs.readdirSync(p.join(original,'project-dialogue-v1')).filter(x=>x.endsWith('.json')))fs.copyFileSync(p.join(original,'project-dialogue-v1',f),p.join(copy,'project-dialogue-v1',f));
const api=require(p.join(stage,'rip-project-dialogue-view.js'));const handlers=new Map(),senderFrame={url:''},sender={mainFrame:senderFrame,send:()=>{throw Error('unexpected UI')}},win={webContents:sender,isDestroyed:()=>false};
const base=p.join(process.env.LOCALAPPDATA,'Programs','RIP Studio Alpha10 Piloto','resources','app','src');senderFrame.url=url.pathToFileURL(p.join(base,'interface','app.html')).href;
const realLoad=Module._load,app={getPath:n=>({userData:copy,documents:p.join(process.env.USERPROFILE,'Documents'),appData:process.env.APPDATA,downloads:p.join(process.env.USERPROFILE,'Downloads')}[n])};
const electron={ipcMain:{handle:(k,fn)=>handlers.set(k,fn),on:()=>{}},app,dialog:{showOpenDialog:()=>{throw Error('no dialog')}},shell:{},Menu:{}};
Module._load=function(req,parent,main){return req==='electron'?electron:realLoad.call(this,req,parent,main)};
const admission=require(p.join(base,'admissao-bim.cjs'));const admissions=admission.events(original);admission.merged=(_,history)=>[...admissions,...history];const cases=require(p.join(base,'casos.cjs'));cases.listar=async()=>({casos:['httrack','videohunter','dungeon'].map(id=>({id,nome:id,tag:'Estudo',destino:'Histórico',passos:[],pastas:[],final:{existe:false},completo:true,feitos:0})),pastas:new Map()});
const snap=dir=>Object.fromEntries(fs.readdirSync(p.join(dir,'project-dialogue-v1')).map(n=>[n,crypto.createHash('sha256').update(fs.readFileSync(p.join(dir,'project-dialogue-v1',n))).digest('hex')]));
(async()=>{require(p.join(base,'mesa-ipc.cjs'))(win);if(!handlers.has('rip:project-dialogue'))throw Error('HANDLER NOT REGISTERED');
 const ev={sender,senderFrame};const list=await handlers.get('rip:mesa')(ev,'casos7',{});const before=snap(copy);
 for(const row of list.filter(x=>!x.canonicalProjectId||x.id===x.canonicalProjectId)){try{const r=await handlers.get('rip:project-dialogue')(ev,'state',{id:row.id});console.log('STATE OK',row.nome,'phase',r.conversation.pending?.phase||'none','review',row.objectiveProgress?.reviewHolds||0,'complete',row.marco?'historical':false,'selected',r.conversation.selectedId||'none')}
 catch(e){console.log('STATE ERROR',row.nome,e.message)}}
 let plans=0,turns=0;const ctrl=api.create({dialogue:async(m,d)=>{if(m==='turn')turns++;return handlers.get('rip:project-dialogue')(ev,m,d)},mesas:async()=>{plans++;throw Error('No plan authorized for these production states')},legacy:async()=>{throw Error('No historical action authorized')}});
 for(const row of list.filter(x=>!x.canonicalProjectId||x.id===x.canonicalProjectId)){
  const hint=api.hint(row),result=await ctrl.resume(row);console.log('CONTINUE',row.nome,'before',hint.state,hint.action,'result',result.state,'message',result.message.slice(0,200));if(result.state==='error'||result.state==='available')throw Error('State continuation failure for '+row.nome)
 }
 if(plans||turns)throw Error('Unexpected dispatch '+plans+'/'+turns);
 const hold=list.find(x=>x.reviewOnly);if(!hold)throw Error('Native security hold missing');const blocked=await ctrl.resume(hold);if(blocked.state!=='blocked'||plans||turns)throw Error('Hold dispatched');const clean=list.find(x=>x.objectiveProgress?.reviewHolds>0);if(!clean||!api.hint(clean).message.includes('revisão de segurança'))throw Error('Clean source hold hint missing');console.log('Security hold and linked independent source both classified; 0 dispatch');const after=snap(copy);if(JSON.stringify(before)!==JSON.stringify(after))throw Error('profile mutation');
 console.log('Native IPC registration plus all canonical row states queried; copied profile not modified.');
})().catch(e=>{console.error(e);process.exitCode=1})
