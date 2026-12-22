'use strict'
/* RIP · AUTOCURA — quando um passo falha, o RIP entende o erro, tenta consertar sozinho e repete o passo.
   1. classificar(erro)  → assinatura {tipo, alvo, ...} (arquivo ausente, hash, em uso, lock do git, rede, tempo,
      ferramenta ausente, permissão, disco cheio, caminho inválido, compilação, desconhecido);
   2. ESTRATEGIAS[tipo]  → consertos possíveis (procurar o arquivo em outros lugares, restaurar do histórico do git,
      baixar da fonte oficial conferindo SHA-256, esperar e repetir, tirar lock velho, achar a ferramenta instalada…);
   3. a ORDEM das estratégias é aprendida: em cenários simulados (autocura-treino.cjs, dezenas de milhares) e em cada
      uso real; vale o que mais funcionou para aquele tipo de erro naquelas condições;
   4. se nada funcionar, o erro volta explicando o que foi tentado e qual é o passo manual.
   As estratégias só falam com o mundo pelo "ctx" (arquivos, rede, git, processos): o MESMO código roda no PC (ctx real)
   e no simulador (ctx virtual), por isso o treino testa o código de verdade. */
const path=require('path')

/* artefatos que o RIP sabe buscar na fonte oficial (com SHA-256 conferido) */
const ARTEFATOS={
 'BepInEx_win_x64_5.4.23.3.zip':{url:'https://github.com/BepInEx/BepInEx/releases/download/v5.4.23.3/BepInEx_win_x64_5.4.23.3.zip',sha256:'41a089e5b1b1f0713b331346baf6677b1184c69eabebf51101097954e854c749',git:'mods/_terceiros/BepInEx_win_x64_5.4.23.3.zip'}
}
const TIPOS=[
 ['git-lock',/index\.lock|\.lock'?:? file exists|unable to create '|unable to create .*\.git|another git process|outro processo do git/i],
 ['hash',/sha-?256|checksum|hash (diferente|inválid)|não confere|corrompid/i],
 ['disco',/enospc|disk (is )?full|sem espaço|not enough space|no space left|espa[cç]o (sufic|em disco|livre)|disco cheio/i],
 ['caminho',/enametoolong|path too long|caminho (muito longo|inválido)|illegal characters|caractere inválido/i],
 ['permissao',/eperm|eacces|acesso negado|access (is )?denied|permission denied|operation not permitted|somente leitura|read-only/i],
 ['em-uso',/ebusy|unknown: unknown error, (copyfile|open|unlink|rename)|being used by another|em uso|sharing violation|resource busy|arquivo bloqueado/i],
 ['ferramenta',/is not recognized|não é reconhecido|command not found|spawn \S+ enoent|não encontrad[oa] no pc|sdk .net|dotnet.*(não|not) (encontrado|found)|python não encontrado/i],
 ['rede',/enotfound|eai_again|econnreset|econnrefused|etimedout|socket hang up|getaddrinfo|network|rede indisponível|http 5\d\d|status 5\d\d/i],
 ['tempo',/tempo esgotado|timed? ?out|prazo excedido|não registrou|em \d+ minutos|demorou demais/i],
 ['compilacao',/error cs\d{4}|build failed|compila[cç][aã]o fal|erro de compila|compila[cç][aã]o/i],
 ['arquivo-ausente',/não encontrad|not found|enoent|no such file|cannot find|não existe|ausente|missing|^\W*(o arquivo|the file|arquivo|file) ['"]?[a-z]:\\/i]
]
function extrairCaminho(m){
 m=String(m).split('\n')[0].replace(/["]/g,"'").replace(/''/g,"'")
 const q=/((?:[A-Za-z]:\\|\\\\)[^'\n|]+?)(?:'|\s*\||\s*$)/.exec(m)||/(?:em|in|at|:)\s+["']?((?:[A-Za-z]:\\|\/|\\\\)[^"'\n]+?)["']?\s*$/m.exec(m)||/["']((?:[A-Za-z]:\\|\/)[^"']+)["']/.exec(m)||/((?:[A-Za-z]:\\|\/)[^\s"']+\.[A-Za-z0-9]{1,6})/.exec(m)
 return q?q[1].trim().replace(/^'+|'+$/g,'').replace(/[.,;)]+$/,'').replace(/\s*\|.*$/,'').replace(/(?!^)\\+/g,'\\').replace(/\/+/g,'/').replace(/\s+(n[ãa]o existe|n[ãa]o (foi )?encontrad\w*|not found|does not exist|is missing|est[áa] (em uso|bloqueado))\s*\.?$/i,''):null
}
function classificar(erro,extra={}){
 const msg=String(erro&&(erro.message||erro)||'')
 const tipo=(TIPOS.find(([,re])=>re.test(msg))||['desconhecido'])[0]
 const alvo=extra.alvo||extrairCaminho(msg)
 const base=alvo?alvo.split(/[\\/]/).pop():null
 const ferramenta=tipo==='ferramenta'?((/spawn (\S+) enoent/i.exec(msg)||/'?(\w[\w.-]*)'? (?:is not recognized|não é reconhecido)/i.exec(msg)||/(dotnet|python|py|git|powershell|node|npm)/i.exec(msg)||[])[1]||'').toLowerCase():null
 return {tipo,msg:msg.slice(0,400),alvo,base,ext:base&&base.includes('.')?base.split('.').pop().toLowerCase():'',artefato:!!(base&&ARTEFATOS[base]),ferramenta}
}

/* ---------------- estratégias ---------------- */
const E={}
E['procurar-locais']={tipos:['arquivo-ausente','hash'],custo:2,async executar(s,ctx){
 if(!s.alvo||!s.base)return {ok:false,nota:'sem caminho no erro'}
 if(s.tipo==='hash'&&!ARTEFATOS[s.base])return {ok:false,nota:'sem SHA oficial para conferir uma cópia'}
 for(const dir of ctx.locais(s)){const achado=await ctx.procurar(dir,s.base,3);if(achado&&String(achado).toLowerCase()!==String(s.alvo).toLowerCase().replace(/\\/g,'/')&&achado!==s.alvo){
  const art=ARTEFATOS[s.base];if(art&&await ctx.sha256(achado)!==art.sha256)continue
  await ctx.copiar(achado,s.alvo);return {ok:true,nota:'achei uma cópia em '+achado+' e copiei para '+s.alvo}}}
 return {ok:false,nota:'nenhuma cópia nos locais conhecidos'}}}
E['restaurar-git']={tipos:['arquivo-ausente','hash'],custo:2,async executar(s,ctx){
 if(!s.alvo)return {ok:false,nota:'sem caminho'}
 const repo=await ctx.repoDe(s.alvo);if(!repo)return {ok:false,nota:'fora de repositório git'}
 const P=/^[A-Za-z]:|\\/.test(s.alvo)?path.win32:path.posix,rel=P.relative(repo,s.alvo).split(/[\\/]/).join('/')
 const commit=await ctx.git(repo,['log','--all','-n','1','--format=%H','--',rel]);if(!commit)return {ok:false,nota:'arquivo nunca esteve no git'}
 const ok=await ctx.gitShow(repo,commit,rel,s.alvo);if(!ok)return {ok:false,nota:'git show falhou'}
 const art=ARTEFATOS[s.base];if(art&&await ctx.sha256(s.alvo)!==art.sha256){await ctx.apagar(s.alvo);return {ok:false,nota:'versão do git com SHA diferente'}}
 return {ok:true,nota:'restaurado do histórico do git (commit '+commit.slice(0,7)+')'}}}
E['baixar-oficial']={tipos:['arquivo-ausente','hash'],custo:3,async executar(s,ctx){
 const art=s.base&&ARTEFATOS[s.base];if(!art)return {ok:false,nota:'artefato sem fonte oficial cadastrada'}
 if(!await ctx.online())return {ok:false,nota:'sem internet'}
 const tmp=s.alvo+'.baixando';let ok=false;for(let k=0;k<3&&!ok;k++){ok=await ctx.baixar(art.url,tmp);if(!ok)await ctx.esperar(1000*(k+1))}if(!ok)return {ok:false,nota:'download falhou 3 vezes'}
 if(await ctx.sha256(tmp)!==art.sha256){await ctx.apagar(tmp);return {ok:false,nota:'download com SHA-256 diferente (descartado)'}}
 await ctx.mover(tmp,s.alvo);return {ok:true,nota:'baixado da fonte oficial e SHA-256 conferido'}}}
E['esperar-repetir']={tipos:['em-uso','rede','tempo','git-lock','desconhecido'],custo:1,repetidora:true,async executar(s,ctx){await ctx.esperar(ctx.tentativa*1500);return {ok:true,repetir:true,nota:'esperei '+(ctx.tentativa*1.5)+' s para repetir'}}}
E['fechar-quem-usa']={tipos:['em-uso'],custo:0.5,async executar(s,ctx){if(!ctx.fecharQuemUsa)return {ok:false,nota:'não sei quem está usando o arquivo'};const n=await ctx.fecharQuemUsa(s);return n>0?{ok:true,nota:'fechei '+n+' processo(s) do teste que seguravam o arquivo'}:{ok:false,nota:'nenhum processo do RIP está usando o arquivo'}}}
E['tirar-lock-velho']={tipos:['git-lock'],custo:1,async executar(s,ctx){
 const lock=s.alvo&&/\.lock$/.test(s.alvo)?s.alvo:(await ctx.acharLocks(s)).shift();if(!lock)return {ok:false,nota:'lock não encontrado'}
 if(await ctx.processoAtivo('git'))return {ok:false,nota:'há um git rodando; não mexo no lock'}
 if(await ctx.idadeMin(lock)<2)return {ok:false,nota:'lock recente; pode ser de outro git'}
 await ctx.mover(lock,lock+'.velho-'+Date.now());return {ok:true,nota:'lock velho renomeado ('+path.basename(lock)+')'}}}
E['achar-ferramenta']={tipos:['ferramenta'],custo:2,async executar(s,ctx){
 const nome=s.ferramenta||'';const cand=ctx.instalacoes(nome);for(const c of cand)if(await ctx.existe(c)){ctx.usarFerramenta(nome,c);return {ok:true,nota:'achei '+nome+' em '+c}}
 const alt={python:['py'],py:['python'],dotnet:[],powershell:['pwsh'],pwsh:['powershell']}[nome]||[]
 for(const a of alt)if(await ctx.naPath(a)){ctx.usarFerramenta(nome,a);return {ok:true,nota:'usando '+a+' no lugar de '+nome}}
 return {ok:false,nota:nome+' não está instalado neste PC',manual:'Instale '+nome+' e clique em Continuar de novo.'}}}
E['tirar-somente-leitura']={tipos:['permissao'],custo:1,async executar(s,ctx){if(!s.alvo||!await ctx.existe(s.alvo))return {ok:false,nota:'sem arquivo'};const ok=await ctx.tirarSomenteLeitura(s.alvo);return {ok,nota:ok?'tirei o "somente leitura" de '+s.alvo:'não consegui mudar o atributo'}}}
E['pasta-do-usuario']={tipos:['permissao','caminho'],custo:3,async executar(s,ctx){const novo=await ctx.redirecionar(s);return novo?{ok:true,nota:'usei uma pasta com permissão: '+novo}:{ok:false,nota:'sem pasta alternativa para este passo'}}}
E['caminho-curto']={tipos:['caminho'],custo:2,async executar(s,ctx){const ok=await ctx.caminhoCurto(s);return {ok,nota:ok?'usei um caminho curto temporário':'não deu para encurtar'}}}
E['limpar-temporarios']={tipos:['disco'],custo:2,async executar(s,ctx){const mb=await ctx.limparTemporariosRIP();return {ok:mb>0,nota:mb>0?'liberei '+mb+' MB de temporários do próprio RIP':'nada para limpar',manual:mb>0?null:'Libere espaço em disco e clique em Continuar.'}}}
E['regenerar']={tipos:['compilacao','arquivo-ausente'],custo:4,async executar(s,ctx){const ok=await ctx.regenerar(s);return {ok,nota:ok?'gerei de novo os arquivos do passo':'este passo não tem gerador'}}}
const ESTRATEGIAS=E

/* ---------------- política aprendida ---------------- */
function caracteristicas(s,ctx){return [s.tipo,s.artefato?'art':'semart',s.ext||'-']}
function chave(s,ctx,id){return caracteristicas(s,ctx).join('|')+'|'+id}
function pontuar(pol,s,ctx,id){
 // média bayesiana do sucesso (com recuo para o tipo puro quando o contexto é novo) dividida pelo custo
 const k=chave(s,ctx,id),k2=s.tipo+'|'+id,a=pol[k]||pol[k2]||{s:0,n:0},p=(a.s+1)/(a.n+2)
 return p/Math.sqrt(ESTRATEGIAS[id].custo)
}
function ordenar(s,ctx,pol={}){return Object.keys(ESTRATEGIAS).filter(id=>ESTRATEGIAS[id].tipos.includes(s.tipo)).sort((x,y)=>pontuar(pol,s,ctx,y)-pontuar(pol,s,ctx,x))}
function registrar(pol,s,ctx,id,ok){for(const k of [chave(s,ctx,id),s.tipo+'|'+id]){const a=pol[k]||(pol[k]={s:0,n:0});a.n++;if(ok)a.s++}}

/* ---------------- executar um passo com cura ---------------- */
async function executarComCura(nome,fn,ctx,opc={}){
 const max=opc.tentativas||6,pol=opc.politica||{},log=ctx.log||(()=>{}),historico=[]
 for(let t=1;;t++){
  try{const r=await fn();if(t>1)log('✔ '+nome+' deu certo depois da autocura.\n');return r}
  catch(e){
   if(e&&e.semCura)throw e
   const s=classificar(e,opc.alvo?{alvo:opc.alvo(e)}:{});ctx.tentativa=t
   log('⚠ '+nome+' falhou ('+s.tipo+'): '+s.msg+'\n')
   if(t>=max){const err=Error(nome+' falhou mesmo depois da autocura. Tentei: '+(historico.map(h=>h.id+' ('+h.nota+')').join('; ')||'nada aplicável')+'. Erro: '+s.msg+(historico.find(h=>h.manual)?' → '+historico.find(h=>h.manual).manual:''));err.autocura=historico;throw err}
   let resolvido=false
   const ordem=ordenar(s,ctx,pol),usadas=id=>historico.filter(h=>h.id===id).length
   ordem.sort((x,y)=>(ESTRATEGIAS[x].repetidora&&usadas(x)?1:0)-(ESTRATEGIAS[y].repetidora&&usadas(y)?1:0))
   for(const id of ordem){
    if(historico.some(h=>h.id===id&&h.ok&&!ESTRATEGIAS[id].tipos.includes('desconhecido')&&id!=='esperar-repetir'))continue
    let r;try{r=await ESTRATEGIAS[id].executar(s,ctx)}catch(x){r={ok:false,nota:'a estratégia falhou: '+x.message}}
    registrar(pol,s,ctx,id,!!r.ok);historico.push({id,ok:!!r.ok,nota:r.nota,manual:r.manual,tipo:s.tipo})
    log('  ↻ autocura: '+id+' → '+(r.ok?'ok':'não')+' · '+r.nota+'\n')
    if(r.ok){resolvido=true;break}
   }
   if(!resolvido&&!['rede','tempo','em-uso','desconhecido'].includes(s.tipo)&&t>=2){const err=Error(nome+' falhou e nenhuma autocura serviu. Tentei: '+historico.map(h=>h.id+' ('+h.nota+')').join('; ')+'. Erro: '+s.msg+(historico.find(h=>h.manual)?' → '+historico.find(h=>h.manual).manual:''));err.autocura=historico;throw err}
  }
 }
}
module.exports={ARTEFATOS,TIPOS,classificar,ESTRATEGIAS,ordenar,registrar,pontuar,executarComCura,extrairCaminho}
