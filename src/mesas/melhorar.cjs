'use strict'
const PS=require('../pastas.cjs')
/* RIP · MESA MELHORIAS — a pessoa escolhe um programa e escreve o que quer. O RIP entende, planeja, desenha a tela e a arte,
   escolhe cores, escreve o código, testa numa cópia escondida e só então grava no próprio programa (nunca clona de novo). */
const fs=require('fs'),p=require('path'),os=require('os'),V=require('./provas.cjs'),X=require('./execucao.cjs'),TX=require('./transacao.cjs'),T=require('./texto.cjs'),PD=require('./pedido.cjs'),ARTE=require('./arte.cjs'),W=require('./kit-web.cjs'),AN=require('./analogia.cjs'),AJ=require('./ajustes.cjs'),DR=require('./direcionar.cjs')
const ETAPAS=['Entender o pedido','Planejar','Desenhar a tela e a arte','Escolher as cores','Escrever o código','Testar numa cópia escondida','Gravar no programa','Testar de novo no lugar','Aprender']
const TIPO={personagem:'Personagem',objeto:'Objeto',area:'Área nova',ferramenta:'Ferramenta',...DR.NOVOS},url=b=>'data:image/png;base64,'+b.toString('base64')
const pecaNome=f=>PD.FERR[f][0]+(f==='cadastro'?' (com busca e planilha)':'')
const PASTA_WEB='rip-melhorias',PASTA_PY='rip_melhorias',dentroDe=(a,b)=>{const r=p.relative(b,a);return r===''||!r.startsWith('..')&&!p.isAbsolute(r)}
const LIMPA=s=>String(s).replace(/[^\wÀ-ÿ .,'()!-]/g,'').trim().slice(0,32)
/* a página principal: a que o Electron abre, ou o index */
function principal(P,t){if(t.forma==='electron')for(const [n,s] of P.arquivos)if(/\.c?js$/.test(n)){const m=/loadFile\(\s*(?:[\w.]+\(\s*__dirname\s*,\s*)?((?:['"][^'"]+['"]\s*,?\s*)+)/.exec(s);if(m){const f=[...m[1].matchAll(/['"]([^'"]+)['"]/g)].map(x=>x[1]).join('/').replace(/^\.\//,''),d=p.posix.normalize(p.posix.join(p.posix.dirname(n),f)),q=t.paginas.find(x=>x===d||x===f);if(q)return q}}return t.paginas[0]}
function tkinter(P,t){if(!t.pyMain)return null;const l=[...P.arquivos].filter(([n])=>V.lingua(n)==='py').map(([n,s])=>[n,[...s.matchAll(/^([ \t]*)((?:[A-Za-z_]\w*\.)*[A-Za-z_]\w*)\.mainloop\(\s*\)/gm)].at(-1)]).filter(x=>x[1]);const a=l.find(x=>x[0]===t.pyMain)||l[0];return a?{arquivo:a[0],achado:a[1]}:null}
function arteDe(i){const m=i.tipo==='personagem'?ARTE.criatura(i.nome,i.texto):ARTE.objeto(i.nome,i.texto);return {m,cor:ARTE.sHex(m.cores[0]),plano:m.plano,original:m.original}}
/* ---------- plano ---------- */
async function planejar({alvo,texto,itens},{memArq,locais}={}){
 const {P,raiz,nome}=AJ.abrirAlvo(alvo),dungeon=ehDungeon(raiz,locais),t=dungeon?{forma:'unity',rotulo:'Dungeon Tycoon (cópia com o mod do RIP)',paginas:[]}:X.tipo(P),mem=new PD.Memoria(memArq),dir=typeof texto!=='string'||!texto.trim()?{itens:[],resto:''}:dungeon?DR.planoDungeon(texto,JSON.parse(fs.readFileSync(p.join(locais.pedido,'mod.json'),'utf8')),locais.pedido):await DR.planoLista(texto,P),lista=itens?conferirItens(itens,dir.itens):[...dir.itens,...(dir.resto.trim()||!dir.itens.length?PD.interpretar(dir.resto||texto,mem):[])],paletas=ARTE.paletas(P),tk=t.forma==='python'?tkinter(P,t):null
 const vistos=new Set(),passos=[]
 for(const i of lista){
  if(DR.ESP(i.tipo)){passos.push(i);continue}
  i.nome=LIMPA(i.nome)||TIPO[i.tipo];let s=T.slug(i.nome)||'novidade',k=2;const b=s;while(vistos.has(s)||[...P.todos].some(n=>n===PASTA_WEB+'/'+s+'.js'))s=b+'-'+k++;vistos.add(s);i.slug=s
  if(i.tipo==='personagem'||i.tipo==='objeto'){const a=arteDe(i);i.previa=url(ARTE.imagem(a.m,{lado:160}));i.corpo=a.plano}
  if((i.tipo==='area'||i.tipo==='ferramenta')&&!i.ferramentas?.length&&i.tipo==='ferramenta')i.nao='Não reconheci qual ferramenta é. Escolha uma da lista.'
  if(i.nao&&i.ferramentas?.length)delete i.nao
  if(dungeon){if(i.tipo==='area'||i.tipo==='ferramenta')i.nao='O jogo não aceita telas novas pelo mod. Aqui eu acrescento personagens e objetos.';i.como=i.tipo==='personagem'?'Monstro 3D novo, entregue ao jogador desde o início':'Objeto 3D novo na loja, aba de decoração';passos.push(i);continue}
  if(i.tipo==='personagem'||i.tipo==='objeto'){const c=await AN.achar(P,i.tipo);if(c){i.lista={arquivo:c.arquivo,nome:c.nome,quantos:c.itens.length};i.como='Ficha nova na lista "'+(c.nome||p.basename(c.arquivo))+'" de '+c.arquivo+', no molde das '+c.itens.length+' que já existem'}else if(t.paginas.length||tk)i.como=i.tipo==='personagem'?'O programa não tem uma lista de personagens. Ele vai passear pela tela e responder ao clique':'O programa não tem uma lista de objetos. Ele vai ficar no canto da tela e responder ao clique'
   else i.nao='Não achei no programa uma lista de '+(i.tipo==='personagem'?'personagens':'objetos')+' nem uma tela onde colocar.'}
  else if(!i.nao){if(t.paginas.length)i.como='Entrada nova no menu de '+principal(P,t)+' que abre '+(i.ferramentas.length?i.ferramentas.map(pecaNome).join(', '):'uma área vazia');else if(tk)i.como='Entrada nova no menu da janela que abre '+i.ferramentas.map(pecaNome).join(', ');else i.nao=t.forma==='csharp'?'Telas novas em programa C# ainda não são escritas por esta mesa. A mesa Ajustes já conserta C#.':'Este programa não tem uma tela (página ou janela tkinter) onde colocar a novidade.'}
  passos.push(i)
 }
 return {alvo,raiz,nome,forma:t.forma,rotulo:t.rotulo,arquivos:P.arquivos.size,texto,itens:passos,paletas,paginas:t.paginas.slice(0,40),pagina:t.paginas.length?principal(P,t):null,ferramentas:Object.fromEntries(Object.entries(PD.FERR).map(([k,v])=>[k,v[0]])),pode:passos.some(i=>!i.nao)}
}
/* os cartões de direção voltam da tela só com a chave: o que fazer é sempre relido do texto */
function conferirItens(l,esp=[]){if(!Array.isArray(l)||!l.length||l.length>24)throw Error('Plano inválido.');return l.map(i=>{if(!TIPO[i.tipo])throw Error('Tipo desconhecido no plano.');if(DR.ESP(i.tipo)){const e=esp.find(x=>x.chave===i.chave);if(!e)throw Error('O texto mudou. Clique em Planejar de novo.');return {...e,nome:e.tipo==='correcao'?e.nome:LIMPA(i.nome)||e.nome}}const at={};for(const k of ['vida','ataque','velocidade','preco','defesa','xp'])if(i.atributos&&Number.isFinite(i.atributos[k])&&i.atributos[k]>=0)at[k]=Math.min(1e6,i.atributos[k]);for(const k of ['gigante','chefe'])if(i.atributos?.[k])at[k]=true
 return {tipo:i.tipo,nome:LIMPA(i.nome),texto:String(i.texto||i.nome).slice(0,600),atributos:at,ferramentas:(Array.isArray(i.ferramentas)?i.ferramentas:[]).filter(f=>PD.FERR[f]).slice(0,8),campos:Array.isArray(i.campos)&&i.campos.length?i.campos.slice(0,8).map(c=>LIMPA(c)).filter(Boolean):null,trocado:!!i.trocado}})}
/* ---------- escrever: devolve o projeto novo + arquivos de imagem ---------- */
async function escrever(P,t,plano,pal,log){
 const Q={...P,arquivos:new Map(P.arquivos),todos:new Set(P.todos)},bin=new Map(),provas=[],difs=[],pagina=t.paginas.includes(plano.pagina)?plano.pagina:t.paginas.length?principal(P,t):null,tk=t.forma==='python'?tkinter(P,t):null,novasPy=[]
 const texto=(n,s)=>{Q.arquivos.set(n,s);Q.todos.add(n)},figura=(n,b)=>{bin.set(n,b);Q.todos.add(n)},dir=pagina?p.posix.dirname(pagina):'.',J=(...x)=>p.posix.normalize(p.posix.join(...x)),links=[]
 for(const i of plano.itens){if(i.nao)continue
  if(i.tipo==='correcao'){provas.push(await DR.aplicarLista(Q,i,texto,log));continue}
  if(i.tipo==='personagem'||i.tipo==='objeto'){
   const a=arteDe(i),c=await AN.achar(Q,i.tipo)
   if(c){const s=Q.arquivos.get(c.arquivo),n=AN.nova(c,s,i,a);texto(c.arquivo,n.texto);log('  ✎ '+c.arquivo+': '+n.ficha.replace(/\s+/g,' ').slice(0,180)+'\n')
    if(n.imagem){const mod=n.imagem.modelo.replace(/^\.?\//,''),ex=[...Q.todos].find(x=>x===mod||x.endsWith('/'+mod)),alvo=ex?J(p.posix.dirname(ex),p.posix.basename(n.imagem.ref)):J(dir,n.imagem.ref);figura(alvo,ARTE.imagem(a.m,{lado:128}));log('  ✎ desenho em '+alvo+'\n')}
    provas.push(async R=>{const d=await AN.achar({arquivos:new Map([[c.arquivo,R.arquivos.get(c.arquivo)||'']])},i.tipo),q=d&&d.itens.length===c.itens.length+1&&d.itens.at(-1).props.some(z=>z.valor===i.nome)||d&&d.itens.length===c.itens.length+1&&d.itens.at(-1).chave===n.id;return {nome:i.nome+' entrou na lista '+(c.nome||c.arquivo)+' ('+c.itens.length+' para '+(d?d.itens.length:'?')+' fichas)',ok:!!q}});i.feito='ficha';continue}
   if(pagina){figura(J(dir,PASTA_WEB,i.slug+'.png'),ARTE.imagem(a.m,{lado:160}));texto(J(dir,PASTA_WEB,i.slug+'.js'),W.mascote({slug:i.slug,nome:i.nome,imagem:i.slug+'.png',texto:i.texto,atributos:i.atributos||{},parado:i.tipo==='objeto'}));texto(J(dir,PASTA_WEB,i.slug+'.css'),W.cores(i.slug,{...pal,nome:i.nome}));links.push(i.slug)}
   else if(tk){const f=J(p.posix.dirname(t.pyMain),PASTA_PY,i.slug+'.png');figura(f,ARTE.imagem(a.m,{lado:96}));novasPy.push({tipo:'personagem',nome:i.nome,slug:i.slug,imagem:i.slug+'.png',parado:i.tipo==='objeto',cores:pal})}
  }else if(pagina){texto(J(dir,PASTA_WEB,i.slug+'.js'),W.area({slug:i.slug,nome:i.nome,pecas:i.ferramentas,campos:i.campos,texto:i.texto}));texto(J(dir,PASTA_WEB,i.slug+'.css'),W.cores(i.slug,{...pal,nome:i.nome}));links.push(i.slug)}
  else if(tk)novasPy.push({tipo:i.tipo,nome:i.nome,slug:i.slug,pecas:i.ferramentas,campos:i.campos,cores:pal})
 }
 if(links.length){
  let h=Q.arquivos.get(pagina);const nl=/\r\n/.test(h)?'\r\n':'\n',base=J(dir,PASTA_WEB,'base.css');if(!Q.arquivos.has(base))texto(base,W.BASE)
  const css=(/rip-melhorias\/base\.css/.test(h)?[]:['base']).concat(links).map(s=>'<link rel="stylesheet" href="'+PASTA_WEB+'/'+s+'.css">').join(nl)+nl,js=links.map(s=>'<script src="'+PASTA_WEB+'/'+s+'.js"></script>').join(nl)+nl
  const poe=(re,x)=>{const m=[...h.matchAll(re)].at(-1);h=m?h.slice(0,m.index)+x+h.slice(m.index):null;return h!==null};const g=h;if(!poe(/<\/head\s*>/gi,css)){h=g;const m=/<body\b/i.exec(h);h=m?h.slice(0,m.index)+css+h.slice(m.index):css+h}
  const g2=h;if(!poe(/<\/body\s*>/gi,js))h=g2+(g2.endsWith('\n')?'':nl)+js
  texto(pagina,h);log('  ✎ '+pagina+' agora carrega '+links.length+' novidade(s)\n')
 }
 if(novasPy.length){
  const d=J(p.posix.dirname(t.pyMain),PASTA_PY),jn=d+'/novidades.json';let l=[];try{l=JSON.parse(Q.arquivos.get(jn))}catch{};l.push(...novasPy);texto(jn,JSON.stringify(l,null,1)+'\n');texto(d+'/__init__.py',fs.readFileSync(p.join(__dirname,'kit_py.py'),'utf8'))
  const s=Q.arquivos.get(tk.arquivo);if(!/rip_melhorias\.ligar\(/.test(s)){const m=tk.achado,nl=/\r\n/.test(s)?'\r\n':'\n';texto(tk.arquivo,s.slice(0,m.index)+m[1]+'import rip_melhorias  # novidades acrescentadas pelo RIP Studio'+nl+m[1]+'rip_melhorias.ligar('+m[2]+')'+nl+s.slice(m.index));log('  ✎ '+tk.arquivo+': a janela agora liga as novidades\n')}
 }
 for(const m of AJ.mudancas(P,Q))difs.push({arquivo:m.nome,novo:m.antes===null,linhas:m.depois.split('\n').length,...AJ.diferenca(m.antes,m.depois,8)})
 return {Q,bin,provas,difs,links,pagina,py:novasPy.length?t.pyMain:null}
}
/* ---------- provar numa pasta ---------- */
const chave=e=>e.arquivo+'|'+e.msg
async function provar(dir,R,E,antes,rodar,log){
 const l=[],diz=x=>{l.push(x);log('  '+(x.ok?'✔ ':'✖ ')+x.nome+'\n')},novo=await V.conferir(R),velhos=new Set(antes.codigo.map(chave)),pior=novo.erros.filter(e=>!velhos.has(chave(e)));diz({nome:'código sem erro novo'+(pior[0]?': '+pior[0].arquivo+' '+pior[0].msg:''),ok:!pior.length})
 for(const f of E.provas)diz(await f(R));let fotos=[]
 for(const [n,b] of E.bin){let ok=false;try{const x=fs.readFileSync(p.join(dir,n));ok=x.equals(b)&&x.readUInt32BE(16)>20}catch{};diz({nome:'desenho '+p.basename(n)+' gravado',ok})}
 if(rodar&&E.pagina){
  const q=await X.pagina(dir,E.pagina,{cliques:false,foto:'fim',depois:`(async()=>{const o=[],M=window.ripMelhorias||{};for(const s of ${JSON.stringify(E.links)}){if(!M[s]){o.push({nome:s+' não carregou',ok:false});continue}try{o.push(...await M[s].provar())}catch(e){o.push({nome:s+': '+e.message,ok:false})}}const a=${JSON.stringify(E.links)}.map(s=>M[s]).find(m=>m&&m.abrir);if(a){a.abrir();await new Promise(r=>setTimeout(r,250));const r=document.querySelector('.rip-mel.painel').getBoundingClientRect();o.push({nome:'painel cabe na janela',ok:r.left>=0&&r.top>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1})}return o})()`})
  if(E.links.length){if(Array.isArray(q.extra))q.extra.forEach(diz);else diz({nome:'as provas rodaram dentro da página',ok:false})}if(q.foto)fotos.push(q.foto)
  const c=await X.pagina(dir,E.pagina,{}),v=new Set(antes.execucao.map(e=>e.msg)),ruim=c.erros.filter(e=>!v.has(e.msg));diz({nome:'página sem erro novo com '+c.botoes+' cliques'+(ruim[0]?': '+ruim[0].msg:''),ok:!ruim.length})
 }
 if(rodar&&E.py){
  const y=await V.python(),casa=fs.mkdtempSync(p.join(os.tmpdir(),'rip-mesa-'));try{const r=await V.rodar(y.exe,[...y.args,'-c','import sys,json;sys.path.insert(0,sys.argv[1]);sys.dont_write_bytecode=True;import rip_melhorias as r;print("@@RIP@@"+json.dumps(r.provar()))',p.join(dir,p.dirname(E.py))],{cwd:dir,ms:40000,env:{...process.env,HOME:casa,USERPROFILE:casa,PYTHONIOENCODING:'utf-8',PYTHONDONTWRITEBYTECODE:'1'}});const k=r.saida.indexOf('@@RIP@@');if(k<0)diz({nome:'as telas novas abrem: '+(r.erros.trim().split('\n').at(-1)||'sem resposta').slice(0,200),ok:false});else JSON.parse(r.saida.slice(k+7)).forEach(diz)}finally{X.limpar(casa)}
 }
 if(rodar&&antes.py){const r=await X.python(dir,antes.pyMain),v=new Set(antes.execucao.map(e=>e.msg)),ruim=(r?.erros||[]).filter(e=>!v.has(e.msg));diz({nome:'programa Python abre e responde aos botões'+(ruim[0]?': '+ruim[0].msg:''),ok:!ruim.length})}
 return {provas:l,ok:l.every(x=>x.ok),fotos}
}
async function executar({alvo,texto,itens,paleta,pagina,rodar=true},{log=()=>{},etapa=()=>{},base,memArq,locais,continuar}={}){
 const t0=Date.now(),passo=(i,d)=>{etapa({i,nome:ETAPAS[i],detalhe:d});log('\n— '+ETAPAS[i]+'\n')}
 passo(0,'Lendo o pedido');const plano=await planejar({alvo,texto,itens},{memArq,locais});if(pagina)plano.pagina=pagina;for(const i of plano.itens)log('  '+TIPO[i.tipo]+' "'+i.nome+'"'+(i.nao?' · não dá aqui: '+i.nao:'')+'\n')
 if(!plano.pode)throw Error(plano.itens.map(i=>i.nome+': '+i.nao).join('\n'))
 passo(1,plano.itens.filter(i=>!i.nao).length+' coisa(s) para fazer');for(const i of plano.itens)if(!i.nao)log('  '+i.nome+': '+i.como+'\n')
 passo(2,'Tela e desenhos');for(const i of plano.itens)if(i.corpo)log('  '+i.nome+': corpo de '+i.corpo+'\n');else if(!i.nao&&i.ferramentas)log('  '+i.nome+': '+(i.ferramentas.length||1)+' quadro(s) num painel com título, fechar e tecla Esc\n')
 passo(3,'Paleta');const pal=plano.paletas.find(q=>q.id===paleta)||plano.paletas[0];log('  '+pal.nome+' · contraste do texto '+pal.contraste+' para 1\n')
 let r;if(plano.forma==='unity')r=await noDungeon(plano,{passo,log,base,locais,continuar});else{
  const {P,raiz}=AJ.abrirAlvo(plano.raiz),t=X.tipo(P)
  passo(4,'Escrevendo');const E=await escrever(P,t,plano,pal,log)
  passo(5,'Copiando e testando');const c0=await V.conferir(P),antes={codigo:c0.erros,execucao:[],py:rodar&&t.forma==='python'&&t.pyMain,pyMain:t.pyMain};let dir=X.copia(P),fotoAntes=null,q
  try{
   if(rodar&&E.pagina){const a=await X.pagina(dir,E.pagina,{foto:true});antes.execucao=a.erros;fotoAntes=a.foto}
   if(antes.py)antes.execucao=(await X.python(dir,t.pyMain))?.erros||[]
   X.gravar(dir,E.Q,P);for(const [n,b] of E.bin){fs.mkdirSync(p.dirname(p.join(dir,n)),{recursive:true});fs.writeFileSync(p.join(dir,n),b)}
   q=await provar(dir,E.Q,E,antes,rodar,log)
  }finally{X.limpar(dir)}
  if(!q.ok)return {nome:plano.nome,raiz,situacao:'reprovado',provas:q.provas,fotos:q.fotos,itens:plano.itens,difs:E.difs,resumo:'A novidade não passou nas provas. Não mudei nada no programa.',segundos:Math.round((Date.now()-t0)/100)/10}
  passo(6,'Gravando com cópia de segurança');const mud=[...AJ.mudancas(P,E.Q),...[...E.bin].map(([nome,b])=>({nome,antes:fs.existsSync(p.join(raiz,nome))?undefined:null,depois:b}))],rec=TX.aplicar(raiz,mud,base,{mesa:'melhorias',titulo:plano.nome,resumo:plano.itens.filter(i=>!i.nao).map(i=>TIPO[i.tipo]+' '+i.nome).join(', ')});for(const m of mud)log('  ✔ '+m.nome+'\n')
  passo(7,'Conferindo o que ficou no disco');const R=V.carregar(raiz),f=await provar(raiz,R,E,antes,false,log);if(!f.ok){TX.desfazer(base,rec.id);log('  Voltei tudo como estava.\n')}
  r={nome:plano.nome,raiz,situacao:f.ok?'feito':'reprovado',provas:[...q.provas,...f.provas.map(x=>({...x,nome:'no lugar: '+x.nome}))],fotoAntes,fotos:q.fotos,recibo:f.ok?rec.id:null,difs:E.difs,itens:plano.itens,resumo:f.ok?'Pronto: '+rec.resumo+'. As '+(q.provas.length+f.provas.length)+' provas passaram.':'As provas no lugar falharam e eu voltei tudo.'}
 }
 passo(8,'Guardando o que funcionou');if(r.recibo){const mem=new PD.Memoria(memArq),n=mem.usos.length;for(const i of plano.itens)if(!i.nao){mem.aprender(i.tipo,i.texto);if(i.trocado)mem.aprender(i.tipo,i.texto);if(i.ferramentas?.length===1)mem.aprender('f:'+i.ferramentas[0],i.texto)}TX.marcar(base,r.recibo,{aprendeu:mem.usos.slice(n)})}
 r.paleta=pal.nome;r.segundos=Math.round((Date.now()-t0)/100)/10;return r
}
/* ---------- Dungeon Tycoon: o mod que já está na cópia ganha mais monstros e objetos ---------- */
function ehDungeon(raiz,L){return !!(L&&L.clone&&(dentroDe(raiz,L.clone)||dentroDe(raiz,p.dirname(L.pedido))))}
async function pedidoNovo(spec,plano,{pasta,log=()=>{}}={}){
 const s=JSON.parse(JSON.stringify(spec)),bin=new Map(),ids=new Set([...s.itens,...(s.monstros||[])].map(x=>x.id)),prox=b=>{while(ids.has(b))b++;ids.add(b);return b},nomes=new Set([...s.itens,...(s.monstros||[])].map(x=>x.nome.toLowerCase())),mods=new Set([...s.itens,...(s.monstros||[])].map(x=>x.modelo).filter(Boolean)),tag=[];s.monstros=s.monstros||[]
 const nomeLivre=n=>{let nome=n,k=2;while(nomes.has(nome.toLowerCase()))nome=n+' '+k++;nomes.add(nome.toLowerCase());return nome}
 for(const i of plano.itens){if(i.nao)continue;if(DR.ESP(i.tipo)){log('  '+DR.NOVOS[i.tipo]+' · '+i.nome+'\n');const n=await DR.aplicarDungeon(s,i,bin,{prox,nomeLivre,pasta,log});if(n)tag.push(n);continue}const a=arteDe(i),at=i.atributos||{};let nome=i.nome,k=2;while(nomes.has(nome.toLowerCase()))nome=i.nome+' '+k++;nomes.add(nome.toLowerCase());let m=T.slug(nome).replace(/[^\w-]/g,'')||'novidade';while(mods.has(m))m+='-2';mods.add(m)
  const o=ARTE.modelo(a.m,m);bin.set('modelos/'+m+'.rmodelo.json',Buffer.from(JSON.stringify(o.json)));bin.set('modelos/'+m+'_tex0.png',o.tex);bin.set(m+'.png',ARTE.imagem(a.m,{lado:128}));const desc=(i.texto.replace(/["\\\n]/g,' ').slice(0,180)+'. Acrescentado pelo RIP.').replace(/\.\./g,'.')
  if(i.tipo==='personagem')s.monstros.push({id:prox(920001),nome,descricao:desc,modelo:m,icone:m+'.png',...(at.gigante?{gigante:true}:{}),...(at.chefe?{chefe:true}:{}),...(at.vida>=1?{vida:Math.round(at.vida)}:{}),...(at.ataque>=1?{ataque:Math.round(at.ataque)}:{})})
  else{if(s.itens.length>=20)throw Error('O mod já tem 20 objetos, que é o máximo.');s.itens.push({id:prox(910001),nome,descricao:desc,preco:Math.round(at.preco??2),icone:m+'.png',visual:'modelo3d',modelo:m,categoria:'Decoration',base:{tipo:'GridObject'},tamanho:at.gigante?[2,2]:[1,1]})}
  tag.push(nome)}
 const v=String(s.versao||'1.0.0').split('.');s.versao=v[0]+'.'+(+v[1]+1)+'.0';return {spec:s,bin,nomes:tag}
}
async function regenerar(L,log){const r=await V.rodar(process.execPath,[p.join(L.rip,'mod-run.js'),L.jogo,L.pedido,L.mod],{cwd:L.rip,ms:120000,env:{...process.env,ELECTRON_RUN_AS_NODE:'1'}});if(r.code!==0){const l=(r.erros||r.saida).trim().split('\n');throw Error('Não consegui escrever o mod: '+(l.find(x=>/^\w*Error\b.*:/.test(x))||l.filter(x=>!/^Node\.js v/.test(x)).at(-1)||'sem resposta').trim())};log('  '+r.saida.trim().split('|')[0]+'\n')}
async function noDungeon(plano,{passo,log,base,locais:L,continuar}){
 const f=p.join(L.pedido,'mod.json'),antes=fs.readFileSync(f,'utf8');passo(4,'Modelos 3D, texturas e pedido do mod');const {spec,bin,nomes}=await pedidoNovo(JSON.parse(antes),plano,{pasta:L.pedido,log})
 const volta=guardarMod(L)/* o mod aprovado fica guardado: se o novo falhar, ele volta na hora, sem jogar tudo de novo */
 const rec=TX.aplicar(L.pedido,[{nome:'mod.json',antes,depois:JSON.stringify(spec,null,1)+'\n'},...[...bin].map(([nome,b])=>({nome,antes:fs.existsSync(p.join(L.pedido,nome))?undefined:null,depois:b}))],base,{mesa:'melhorias',titulo:'Dungeon Tycoon',especial:'dungeon',resumo:nomes.join(', ')});for(const n of bin.keys())log('  ✎ '+n+'\n')
 try{
  await regenerar(L,log);passo(5,'Compilando e jogando na arena, sem abrir janela');const c=await continuar(log),x=c.passos.filter(s=>s.estado!=='ok'&&s.titulo!=='Subir no GitHub?');if(x.length)throw Error('Ficou faltando: '+x.map(s=>s.titulo).join(', '))
  const pasta=require('../arena.cjs').pastaArena(L.clone),rel=lerProvas(pasta).filter(q=>nomes.some(n=>q.nome.includes(n)||String(q.detalhe).includes(n)));if(nomes.some(n=>!rel.some(q=>q.nome.includes(n)&&q.ok)))throw Error('A arena não testou '+nomes.filter(n=>!rel.some(q=>q.nome.includes(n)&&q.ok)).join(', '))
  passo(6,'O mod novo já está na cópia do jogo');passo(7,'Provas da arena');for(const q of rel)log('  '+(q.ok?'✔ ':'✖ ')+q.nome+' · '+q.detalhe+'\n')
  const fotos=[];try{for(const n of [...bin.keys()].filter(n=>/rmodelo/.test(n)).map(n=>p.basename(n,'.rmodelo.json')))for(const g of acharFotos(pasta,n).concat(acharFotos(pasta,'sala_'+n)))fotos.push(fs.readFileSync(g).toString('base64'))}catch{}
  return {nome:'Dungeon Tycoon',raiz:L.clone,situacao:'feito',provas:rel.map(q=>({nome:q.nome+' · '+q.detalhe,ok:q.ok})),fotos:fotos.slice(0,6),recibo:rec.id,itens:plano.itens,difs:[{arquivo:'pedido/mod.json',...AJ.diferenca(antes,JSON.stringify(spec,null,1)+'\n',14)}],resumo:'Pronto: '+nomes.join(', ')+' já na cópia do jogo. A arena jogou e aprovou.'}
 }catch(e){log('\n✖ '+e.message+'\n  Voltando o mod como estava…\n');try{ const dir=p.join(base,"reprovados",rec.id); fs.mkdirSync(dir,{recursive:true}); if(fs.existsSync(L.pedido)) PS.copiar(L.pedido,p.join(dir,"pedido")); if(fs.existsSync(L.mod)) PS.copiar(L.mod,p.join(dir,"gerado")); const rel=p.join(require("../arena.cjs").pastaArena(L.clone),"arena-relatorio.json"); if(fs.existsSync(rel)) fs.copyFileSync(rel,p.join(dir,"arena-relatorio.json")); fs.writeFileSync(p.join(dir,"bloqueio.json"),JSON.stringify({id:rec.id,at:Date.now(),motivo:e.message,promocao:false},null,2)); log("  Candidato reprovado preservado para diagnóstico: "+dir+"\n"); }catch(x){log("  Não consegui preservar o candidato reprovado: "+x.message+"\n")} TX.desfazer(base,rec.id);try{volta.restaurar()}catch(x){log('  ⚠ '+x.message+'\n')}throw e}finally{volta.limpar()}
}
function guardarMod(L){const t=fs.mkdtempSync(p.join(os.tmpdir(),'rip-mod-')),ar=require('../arena.cjs').pastaArena(L.clone),l=[L.mod,p.join(L.clone,'BepInEx','plugins','RipMod'),ar];l.forEach((d,i)=>{if(fs.existsSync(d))PS.copiar(d,p.join(t,String(i)))})
 return {restaurar(){if(fs.existsSync(ar)){const r=ar+'-reprovada';PS.apagar(r);PS.copiar(ar,r)}/* relatório e fotos da reprovação ficam para consulta */
  l.forEach((d,i)=>{const o=p.join(t,String(i));if(!fs.existsSync(o))return;PS.apagar(d);PS.copiar(o,d)})},limpar(){PS.apagar(t)}}}
const lerProvas=d=>{for(const n of ['arena-relatorio.json'])try{const j=JSON.parse(fs.readFileSync(p.join(d,n),'utf8').replace(/^\uFEFF/,''));const l=j.provas||j.Provas;if(l)return l.map(q=>({nome:q.nome||q.Nome,ok:q.ok??q.Ok,detalhe:q.detalhe||q.Detalhe||''}))}catch{};return []}
const acharFotos=(d,n)=>{const o=[];for(const e of fs.readdirSync(d,{withFileTypes:true}))if(e.isDirectory())o.push(...acharFotos(p.join(d,e.name),n));else if(/\.(png|jpg)$/i.test(e.name)&&e.name.includes(n))o.push(p.join(d,e.name));return o}
async function desfazer(id,{base,memArq,locais:L,continuar,log=()=>{}}){const r=TX.desfazer(base,id);const mem=new PD.Memoria(memArq);mem.esquecer(r.aprendeu||[]);if(r.especial==='dungeon'){await regenerar(L,log);await continuar(log)}return {id:r.id,raiz:r.raiz}}
module.exports={planejar,executar,desfazer,ETAPAS,TIPO,_interno:{escrever,provar,pedidoNovo,principal,tkinter,ehDungeon}}
