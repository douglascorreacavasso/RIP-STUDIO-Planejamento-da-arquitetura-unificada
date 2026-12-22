'use strict'
// Autocura + bancada de estresse: o RIP precisa se consertar sozinho dos erros comuns
const assert=require('assert'),fs=require('fs'),os=require('os'),p=require('path'),{execFileSync}=require('child_process')
const A=require('../src/bancada/autocura.cjs'),{ctxReal}=require('../src/bancada/autocura-ctx.cjs')
let ok=0;const t=async(n,f)=>{await f();ok++;console.log('✔',n)}
;(async()=>{
await t('classifica o erro real do BepInEx (via IPC) e extrai o caminho com espaços e travessão',()=>{
 const s=A.classificar(Error("Error invoking remote method 'rip:mesa': Error: Pacote do BepInEx não encontrado em C:\\Users\\Douglas\\Documents\\GitHub\\RIP STUDIO — Planejamento da arquitetura unificada\\mods\\_terceiros\\BepInEx_win_x64_5.4.23.3.zip"))
 assert.equal(s.tipo,'arquivo-ausente');assert.equal(s.base,'BepInEx_win_x64_5.4.23.3.zip');assert.ok(s.artefato)})
await t('classifica mensagens cortadas, em inglês e em maiúsculas',()=>{
 for(const [m,tipo] of [["fatal: Unable to create 'D:\\p q/.git/in",'git-lock'],['Não há espaço suficient','disco'],['ENOSPC: no space left on device','disco'],['O SDK .NET não foi encontrado (dotnet)','ferramenta'],["'dotnet' não é reconhecido como um comando interno",'ferramenta'],['Em 2 minutos o jogo não registrou o mod','tempo'],['O PACOTE X.ZIP NÃO CONFERE (SHA-256 DIFERENTE)','hash'],['EBUSY: resource busy or locked','em-uso'],['EACCES: permission denied','permissao']])assert.equal(A.classificar(Error(m)).tipo,tipo,m)})
await t('extrai caminhos UNC, entre aspas e com sufixo',()=>{
 assert.equal(A.extrairCaminho('O ARQUIVO \\\\SERVIDOR\\OBRA\\DADOS.CSV NÃO EXISTE'),'\\\\SERVIDOR\\OBRA\\DADOS.CSV')
 assert.equal(A.extrairCaminho("ENOENT: no such file or directory, open 'D:\\p q\\c.json'"),'D:\\p q\\c.json')})
await t('arquivo sumido: acha uma cópia sozinho e o passo dá certo',async()=>{
 const T=fs.mkdtempSync(p.join(os.tmpdir(),'rip-cura-')),alvo=p.join(T,'proj','pacote-teste.zip'),copia=p.join(T,'baixados','pacote-teste.zip')
 fs.mkdirSync(p.dirname(copia),{recursive:true});fs.writeFileSync(copia,'conteudo');const log=[]
 const r=await A.executarComCura('Instalar pacote',async()=>{if(!fs.existsSync(alvo))throw Error('Pacote não encontrado em '+alvo);return 'ok'},ctxReal({log:x=>log.push(x),raizes:[T]}),{politica:{}})
 assert.equal(r,'ok');assert.ok(log.join('').includes('procurar-locais → ok'))})
await t('quando não dá para consertar, explica o que tentou (não fica tentando para sempre)',async()=>{
 const T=fs.mkdtempSync(p.join(os.tmpdir(),'rip-cura-'))
 await assert.rejects(A.executarComCura('Passo',async()=>{throw Error('Pacote não encontrado em '+p.join(T,'nada.bin'))},ctxReal({raizes:[T]}),{politica:{},tentativas:3}),/Tentei: /)})
await t('bancada: 600 cenários com atacantes, conserta ≥90% dos possíveis e explica os impossíveis',()=>{
 const T=fs.mkdtempSync(p.join(os.tmpdir(),'rip-banc-'))
 execFileSync(process.execPath,[p.join(__dirname,'..','src','bancada','bancada.cjs'),'autocura','--cenarios','600','--ciclos','1','--saida',T,'--politica',p.join(T,'pol.json'),'--nucleos','2'],{stdio:'ignore',timeout:120000})
 const r=JSON.parse(fs.readFileSync(p.join(T,'relatorio.json'),'utf8')),c=r.ciclosDetalhe[0]
 assert.ok(c.consertouPossiveis>=0.9,'consertou '+c.consertouPossiveis);assert.ok((c.explicouImpossiveis??1)>=0.99)})
await t('fuzz pega laço infinito sem travar a bancada',()=>{
 const T=fs.mkdtempSync(p.join(os.tmpdir(),'rip-fz-'));fs.writeFileSync(p.join(T,'ruim.cjs'),"exports.f=a=>{if(typeof a==='string'&&a.length>200)for(;;){};return a.x.y}")
 execFileSync(process.execPath,[p.join(__dirname,'..','src','bancada','bancada.cjs'),'fuzz',p.join(T,'ruim.cjs'),'f','--aridade','1','--cenarios','300','--ciclos','1','--saida',p.join(T,'s'),'--nucleos','2'],{stdio:'ignore',timeout:150000})
 const r=JSON.parse(fs.readFileSync(p.join(T,'s','relatorio.json'),'utf8'));assert.ok(r.grupos.some(g=>/quebrou por dentro/.test(g.tipo)))})
console.log(ok+' testes de autocura/bancada passaram')
})().catch(e=>{console.error('✖',e.message);process.exit(1)})
