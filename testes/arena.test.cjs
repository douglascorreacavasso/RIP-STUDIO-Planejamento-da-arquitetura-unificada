'use strict'
// Arena de jogo: abre sem janela, acompanha, encerra se travar e só aprova com todas as provas
const assert=require('assert'),fs=require('fs'),os=require('os'),p=require('path'),{spawn}=require('child_process')
const A=require('../src/arena.cjs'),cura=require('../src/bancada/autocura.cjs'),M=require('../src/core/mod-unity-modelos.js'),R=require('../src/core/mod-unity-arena.js')
let n=0;const t=async(nome,f)=>{await f();n++;console.log('✔',nome)}
const jogo=corpo=>(exe,args,o)=>{assert(args.includes('-batchmode'),'sem janela');return spawn(process.execPath,['-e',"const fs=require('fs'),p=require('path'),d="+JSON.stringify(args[2])+",g=o=>fs.writeFileSync(p.join(d,'arena-relatorio.json'),JSON.stringify(o));"+corpo],{stdio:'ignore'})}
const rodar=(corpo,x={})=>{const c=fs.mkdtempSync(p.join(os.tmpdir(),'rip-arena-')),dll=p.join(c,'m.dll');fs.writeFileSync(dll,'v1');return A.rodarArena({clone:c,exe:'x',dll,spawnFn:jogo(corpo),...x}).then(j=>({j,c,dll}))}
;(async()=>{
await t('aprova quando termina com todas as provas; o selo vale só para a DLL testada',async()=>{const {j,c,dll}=await rodar("g({fim:true,etapa:'fim',provas:[{nome:'menu',ok:true,detalhe:'x'}],erros:[]})");assert(j.ok,j.motivo);assert(A.selo(c,dll).ok);fs.writeFileSync(dll,'v2');assert.equal(A.selo(c,dll),null)})
await t('tela escura (jogo parado, sem terminar) reprova e encerra o processo',async()=>{const {j}=await rodar("g({fim:false,etapa:'menu principal',provas:[],erros:[]});setInterval(()=>{},999)",{silencio:1500});assert(!j.ok);assert.match(j.motivo,/menu principal/)})
await t('jogo que morre sem relatório reprova e mostra a exceção do registro',async()=>{const {j}=await rodar("fs.writeFileSync(p.join(d,'jogo.log'),'NullReferenceException: x\\n  at RipMod.Itens.Registrar () [0x002bc]');process.exit(1)");assert(!j.ok);assert.match(j.motivo,/NullReference/)})
await t('erro vindo do mod reprova mesmo com as provas certas; erro só do jogo não',()=>{const b={fim:true,provas:[{ok:true}]};assert(!A.julgar({...b,erros:[{doMod:true,msg:'e'}]}).ok);assert(A.julgar({...b,erros:[{doMod:false,msg:'e'}]}).ok)})
await t('sincronizar não regrava arquivo igual (DLL aberta não atrapalha)',()=>{const d=fs.mkdtempSync(p.join(os.tmpdir(),'rip-sin-')),a=p.join(d,'a'),b=p.join(d,'s','b');fs.writeFileSync(a,'1');assert.equal(A.sincronizar([[a,b]]).copiados,1);assert.equal(A.sincronizar([[a,b]]).iguais,1)})
await t('o erro do Doug (UNKNOWN … copyfile) é "em uso" e fecha quem segura a DLL',async()=>{const m="UNKNOWN: unknown error, copyfile 'C:\\a b\\m.dll' -> 'C:\\c d\\m.dll'";assert.equal(cura.classificar(Error(m)).tipo,'em-uso');let preso=true;const ctx={log(){},esperar:async()=>{},fecharQuemUsa:async()=>{preso=false;return 1}};assert.equal(await cura.executarComCura('Instalar',async()=>{if(preso)throw Error(m);return 'ok'},ctx,{politica:{}}),'ok')})
await t('C# gerado: arena, saves isolados, lista tardia e sem duplicar no save',()=>{assert(M.codigo.includes('Monsters.baseContent.Add(novo)'));assert(M.codigo.includes('SaveCarregado'));assert(R.codigo.includes('class SavesIsolados'));assert(R.codigo.includes('-ripArena'))})
console.log(n+' testes da arena passaram')
})().catch(e=>{console.error('✖',e);process.exit(1)})
