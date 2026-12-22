'use strict'
/* RIP · treino da AUTOCURA em mundos simulados.
   Cada cenário cria um "PC de mentira" (arquivos, git, rede, processos, permissões) com UMA falha, um passo que falha
   com uma mensagem de erro (em vários formatos/idiomas, mutada por "atacantes"), e roda o MESMO executarComCura do
   RIP com o ctx virtual. Mede: consertou? quantas tentativas? classificou certo? quando era impossível, parou rápido e
   explicou? A política aprendida (ordem das estratégias) sai desses resultados. */
const A=require('./autocura.cjs'),{ctxVirtual}=require('./autocura-ctx.cjs')
function rng(seed){let s=seed>>>0||1;return ()=>{s^=s<<13;s>>>=0;s^=s>>17;s^=s<<5;s>>>=0;return s/4294967296}}
const pick=(r,a)=>a[Math.floor(r()*a.length)]
const NOMES=['BepInEx_win_x64_5.4.23.3.zip','Plugin.cs','mod.json','index.html','dados.csv','modelo.gltf','config.ini','biblioteca.dll','Relatório Final (v2).docx','ação ñ-ascii.png','setup.exe','espelho_site.py']
const PASTAS=['C:/Users/Douglas/Documents/GitHub/RIP STUDIO — Planejamento da arquitetura unificada','C:/Users/Douglas/Downloads','D:/projetos/meu jogo','C:/Program Files/App','C:/Users/Douglas/Documents/RIP/Clones/Dungeon Tycoon - Caveirona e Porta do As','//servidor/compartilhado/obra']
const FALHAS=['arquivo-ausente','hash','git-lock','em-uso','rede','tempo','ferramenta','permissao','disco','caminho','compilacao','desconhecido']
const MSG={
 'arquivo-ausente':[s=>'Pacote do '+s.nome.split('_')[0]+' não encontrado em '+s.win,s=>"ENOENT: no such file or directory, open '"+s.win+"'",s=>'Cannot find file '+s.win,s=>'O arquivo '+s.win+' não existe',s=>'Missing '+s.nome+' at '+s.win,s=>'Arquivo ausente: '+s.win],
 'hash':[s=>'O pacote '+s.nome+' não confere (SHA-256 diferente). Não instalei.',s=>'checksum mismatch for '+s.win,s=>'Arquivo corrompido: '+s.win],
 'git-lock':[s=>"fatal: Unable to create '"+s.repo+"/.git/index.lock': File exists.",s=>'Another git process seems to be running in this repository'],
 'em-uso':[s=>"EBUSY: resource busy or locked, open '"+s.win+"'",s=>'The process cannot access the file because it is being used by another process: '+s.win,s=>'Arquivo em uso: '+s.win,s=>"UNKNOWN: unknown error, copyfile 'C:\\\\obra\\\\a.dll' -> '"+s.win+"'"],
 'rede':[s=>'getaddrinfo ENOTFOUND github.com',s=>'read ECONNRESET',s=>'socket hang up',s=>'connect ETIMEDOUT 140.82.112.3:443',s=>'Rede indisponível'],
 'tempo':[s=>'Em 2 minutos o jogo não registrou o mod. Veja '+s.win,s=>'Operation timed out after 30000 ms',s=>'Prazo excedido'],
 'ferramenta':[s=>"'"+s.ferr+"' is not recognized as an internal or external command",s=>'spawn '+s.ferr+' ENOENT',s=>(s.ferr==='python'?'Python não encontrado no PC (py ou python).':s.ferr==='dotnet'?'O SDK .NET não foi encontrado (dotnet)':"'"+s.ferr+"' não é reconhecido como um comando interno")],
 'permissao':[s=>"EPERM: operation not permitted, open '"+s.win+"'",s=>'Access is denied: '+s.win,s=>'Acesso negado a '+s.win],
 'disco':[s=>'ENOSPC: no space left on device, write',s=>'Não há espaço suficiente no disco'],
 'caminho':[s=>"ENAMETOOLONG: name too long, open '"+s.win+"'",s=>'Path too long: '+s.win],
 'compilacao':[s=>'Plugin.cs(12,4): error CS0103: The name \'Itens\' does not exist',s=>'Build FAILED.',s=>'[RIP] COMPILACAO FALHOU'],
 'desconhecido':[s=>'Algo deu errado (código 3221225477)',s=>'Unexpected token < in JSON at position 0',s=>'undefined is not a function']
}
/* atacantes: versões do RIP que tentam enganar o classificador e a autocura */
const ATAQUES={
 nenhum:m=>m,
 ipc:m=>"Error invoking remote method 'rip:mesa': Error: "+m,
 pilha:m=>m+'\n    at Object.<anonymous> (C:\\app\\x.js:12:5)\n    at Module._compile (node:internal/modules/cjs/loader:1256:14)',
 maiusculas:m=>m.toUpperCase(),
 aspas:m=>m.replace(/([A-Za-z]:[\\/][^'"\n]+)/,'"$1"'),
 barras:m=>m.replace(/\//g,'\\'),
 cortado:m=>m.slice(0,Math.max(20,Math.floor(m.length*0.7))),
 prefixoPt:m=>'Falha no passo: '+m,
 duplo:m=>m+' | depois: Algo deu errado'
}
function gerar(seed,opc={}){
 const r=rng(seed),falha=opc.falha||pick(r,FALHAS),pasta=pick(r,PASTAS),nome=opc.nome||pick(r,NOMES),alvo=pasta+'/'+(r()<0.5?'mods/_terceiros/':'')+nome
 const repo=pasta,ferr=pick(r,['dotnet','python','git','powershell'])
 const art=A.ARTEFATOS[nome],shaOk=art?art.sha256:'sha-'+nome
 const mundo={fs:{},locais:[pasta,'C:/Users/Douglas/Downloads','C:/Users/Douglas/Documents','C:/Temp'],repos:r()<0.8?[repo]:[],historico:{},online:r()<0.8,redeInstavel:r()<0.25,downloadCorrompido:r()<0.05,shaOficial:art?{[art.url]:art.sha256}:{},
  semEscrita:new Set(),processos:{},instalacoes:{},path:{},ferramentaUsada:{},tempo:0,travado:false,travadoAte:0,roTeimoso:r()<0.2,pastaAlternativa:r()<0.6?'C:/Users/Douglas/AppData/Local/RIP/alt':null,encurtavel:r()<0.7,tempRIP:0,faltaMB:0,discoCheio:false,temGerador:r()<0.5,geradorConserta:r()<0.7}
 let possivel=true
 const mk=()=>({sha:shaOk,ro:false})
 if(falha==='arquivo-ausente'){
  const temCopia=r()<0.35,temGit=mundo.repos.length&&r()<0.45
  if(temCopia){const dir=pick(r,mundo.locais.slice(1));mundo.fs[dir+'/'+(r()<0.5?'':'sub/')+nome]=r()<0.1&&art?{sha:'velho'}:mk()}
  if(temGit)mundo.historico[repo+'/'+alvo.slice(repo.length+1)]={commit:'95d61bb'+Math.floor(r()*1e6),sha:r()<0.1&&art?'outro':shaOk}
  const viaCopia=temCopia&&Object.values(mundo.fs).some(f=>!art||f.sha===shaOk),viaGit=temGit&&Object.values(mundo.historico).some(h=>h.sha===shaOk),viaNet=art&&mundo.online&&!mundo.downloadCorrompido
  const gerado=/\.(cs|csproj|json|bat|md)$/i.test(nome)&&!art;if(gerado)mundo.shaGerado=shaOk
  possivel=!!(viaCopia||viaGit||viaNet||(gerado&&mundo.temGerador))
 }
 if(falha==='hash'){mundo.fs[alvo]={sha:'corrompido'};const temGit=mundo.repos.length&&r()<0.4;if(temGit)mundo.historico[repo+'/'+alvo.slice(repo.length+1)]={commit:'abc1234',sha:shaOk};possivel=!!((art&&mundo.online&&!mundo.downloadCorrompido)||temGit)}
 if(falha==='git-lock'){const lock=repo+'/.git/index.lock';mundo.fs[lock]={sha:'',idade:r()<0.7?30:0.5};mundo.processos.git=r()<0.2;if(mundo.processos.git){mundo.travadoAte=2+Math.floor(r()*3)};possivel=true}
 if(falha==='em-uso'){mundo.travado=true;mundo.travadoAte=r()<0.6?1+Math.floor(r()*3):999;mundo.presoPorNos=mundo.travadoAte===999&&r()<0.7;possivel=mundo.travadoAte<4||mundo.presoPorNos}
 if(falha==='rede'){possivel=mundo.online}
 if(falha==='tempo'){mundo.travado=true;mundo.travadoAte=r()<0.8?1+Math.floor(r()*3):999;possivel=mundo.travadoAte<4}
 if(falha==='ferramenta'){const inst=r()<0.5;if(inst)mundo.instalacoes[ferr]=['C:/Program Files/'+ferr+'/'+ferr+'.exe'];if(inst)mundo.fs['C:/Program Files/'+ferr+'/'+ferr+'.exe']=mk();const alt={python:'py',powershell:'pwsh'}[ferr];if(alt&&r()<0.5)mundo.path[alt]=true;possivel=inst||!!(alt&&mundo.path[alt])}
 if(falha==='permissao'){mundo.fs[alvo]={sha:shaOk,ro:true};possivel=!mundo.roTeimoso||!!mundo.pastaAlternativa}
 if(falha==='disco'){mundo.discoCheio=true;mundo.tempRIP=Math.floor(r()*800);mundo.faltaMB=Math.floor(r()*600);possivel=mundo.tempRIP>=mundo.faltaMB&&mundo.tempRIP>0}
 if(falha==='caminho'){possivel=mundo.encurtavel||!!mundo.pastaAlternativa}
 if(falha==='compilacao'){possivel=mundo.temGerador&&mundo.geradorConserta}
 if(falha==='desconhecido'){mundo.sorteDesconhecido=r()<0.5;possivel=mundo.sorteDesconhecido}
 const win=alvo.replace(/\//g,'\\'),info={nome,win,repo:repo.replace(/\//g,'\\'),ferr}
 const ataque=opc.ataque||pick(r,Object.keys(ATAQUES)),msg=ATAQUES[ataque](pick(r,MSG[falha])(info))
 return {seed,falha,alvo,nome,ferr,repo,mundo,possivel,msg,ataque,artefato:!!art,shaOk}
}
/* o passo que falha enquanto a falha existir no mundo */
function passo(c,r){const m=c.mundo;let chamadas=0;return async()=>{chamadas++;const err=()=>{throw Error(c.msg.replace(/\//g,'\\'))}
 switch(c.falha){
  case 'arquivo-ausente':{const f=m.fs[c.alvo];if(!f||(c.artefato&&f.sha!==c.shaOk))err();return 'ok'}
  case 'hash':{const f=m.fs[c.alvo];if(!f||f.sha!==c.shaOk)err();return 'ok'}
  case 'git-lock':if(m.processos.git&&m.tempo>=m.travadoAte)m.processos.git=false;if(m.fs[c.repo+'/.git/index.lock'])err();return 'ok'
  case 'em-uso':case 'tempo':if(m.tempo<m.travadoAte)err();return 'ok'
  case 'rede':if(!m.online||(m.redeInstavel&&r()<0.5))err();return 'ok'
  case 'ferramenta':if(!m.ferramentaUsada[c.ferr])err();return 'ok'
  case 'permissao':if(m.fs[c.alvo].ro&&!m.redirecionado)err();return 'ok'
  case 'disco':if(m.discoCheio)err();return 'ok'
  case 'caminho':if(!m.encurtado&&!m.redirecionado)err();return 'ok'
  case 'compilacao':if(!(m.regenerado&&m.geradorConserta))err();return 'ok'
  case 'desconhecido':if(chamadas<2||!m.sorteDesconhecido)err();return 'ok'
 }}}
async function simular(c,politica){
 const r=rng(c.seed^0x9e3779b9),ctx=ctxVirtual(c.mundo,r),antes=JSON.stringify(c.mundo.fs).length
 const classe=A.classificar(Error(c.msg.replace(/\//g,'\\')))
 let ok=false,erro=null,hist=[]
 const dica=/arquivo-ausente|hash|permissao|caminho/.test(c.falha)&&r()<0.7?c.alvo.replace(/\//g,'\\'):null /* passos reais sabem qual arquivo usam (ex.: instalar o BepInEx) */
 try{await A.executarComCura('passo',passo(c,r),ctx,{politica,tentativas:6,alvo:dica?()=>dica:null});ok=true}catch(e){erro=e;hist=e.autocura||[]}
 const explicou=!ok&&erro&&/Tentei:/.test(erro.message)
 return {falha:c.falha,ataque:c.ataque,possivel:c.possivel,ok,classificouCerto:classe.tipo===c.falha,classificouComo:classe.tipo,tentativas:Math.max(1,ctx.tentativa),explicou,pegouCaminho:!!classe.alvo||!/arquivo-ausente|hash|permissao|caminho/.test(c.falha),msg:c.msg.slice(0,160),historico:hist.map(h=>h.id+':'+(h.ok?1:0)).join(',')}
}
module.exports={gerar,simular,FALHAS,ATAQUES,rng}
