'use strict'
/* RIP · ponte das mesas Ajustes e Melhorias. A tela só conhece chaves; os caminhos ficam deste lado. */
const {ipcMain,app,dialog,shell}=require('electron'),fs=require('fs'),p=require('path'),crypto=require('crypto')
const {perguntar}=require('./dialogo-ipc.cjs'),casos=require('./casos.cjs'),fila=require('./mesas/fila.cjs'),AJ=require('./mesas/ajustes.cjs'),ME=require('./mesas/melhorar.cjs'),TX=require('./mesas/transacao.cjs'),O=require('./mesas/observar.cjs')
module.exports=win=>{
 const casa=p.join(app.getPath('userData'),'mesas'),base=p.join(casa,'backup'),redeArq=p.join(casa,'rede.json'),memArq=p.join(casa,'pedidos.json'),conhecidos=new Map()
 const guardar=(alvo,x={})=>{const key=crypto.createHash('sha256').update(alvo.toLowerCase()).digest('hex').slice(0,20);conhecidos.set(key,{...conhecidos.get(key),alvo,...x});return key}
 const pega=k=>{const x=conhecidos.get(String(k));if(!x)throw Error('Escolha o programa de novo.');return x}
 const envia=m=>{if(!win.isDestroyed())win.webContents.send('rip:mesas-ev',m)}
 const pastas=d=>{try{return fs.readdirSync(d,{withFileTypes:true}).filter(e=>e.isDirectory()&&!/^[._]|^node_modules$/.test(e.name)).map(e=>p.join(d,e.name))}catch{return []}}
 const historicoRip=()=>{try{return [...new Set(JSON.parse(fs.readFileSync(p.join(app.getPath('userData'),'oficina.json'),'utf8')).map(x=>x.root))].filter(r=>typeof r==='string'&&p.isAbsolute(r)&&fs.existsSync(r)).slice(0,30)}catch{return []}}
 const ouvintes=t=>({log:x=>envia({t,tipo:'log',texto:String(x)}),etapa:x=>envia({t,tipo:'etapa',...x})})
 const continuarDungeon=log=>casos.continuar(app,'dungeon',log)
 const chaveDe=raiz=>{const L=casos.locais(app);return ME._interno.ehDungeon(raiz,L)?'caso:dungeon':'pasta:'+raiz.toLowerCase()}
 const lerPedidos=async t=>{const l=[];for(const x of String(t||'').split(/\r?\n/)){const f=x.trim().replace(/^"|"$/g,'');if(!/^([a-z]:\\|\/).+\.(txt|md)$/i.test(f)){l.push(x);continue}
  let e;try{e=await fs.promises.stat(f)}catch{throw Error('Não achei o arquivo do pedido: '+f)}if(e.size>60000)throw Error('O pedido em '+p.basename(f)+' é grande demais (máximo de 60 mil letras).');l.push((await fs.promises.readFile(f,'utf8')).replace(/^\uFEFF/,'').trim())}
  return l.join('\n')}
 const K={
  programas(){
   const L=casos.locais(app),l=[],vistos=new Set(),por=(f,fonte)=>{const c=f.toLowerCase();if(vistos.has(c))return;vistos.add(c);l.push({key:guardar(f),nome:p.basename(f),caminho:f,fonte})}
   for(const f of pastas(p.join(L.docs,'RIP','Clones')))por(f,'Clonado');for(const f of historicoRip())por(f,'Recente');for(const f of pastas(L.gh))por(f,'GitHub');return l},
  async abertos(){const l=await O.abertos();return l.map(x=>{const pode=!!x.pasta&&!/^[a-z]:\\windows/i.test(x.pasta)&&!/WindowsApps/i.test(x.pasta);return {key:pode?guardar(x.alvo,{pid:x.pid,titulo:x.titulo}):null,nome:x.titulo,processo:x.nome,caminho:x.alvo||'',responde:x.responde!==false,mb:x.mb,porque:pode?'':x.navegador?'É um navegador: escolha a pasta do site.':'Programa do Windows, sem código para ajustar.'}})},
  async escolher(d){const r=await dialog.showOpenDialog(win,{title:d.arquivo?'Escolha o arquivo do programa':'Escolha a pasta do programa',properties:[d.arquivo?'openFile':'openDirectory'],filters:d.arquivo?[{name:'Programas',extensions:['html','htm','py','pyw','js','cjs','mjs','cs','json','exe']},{name:'Todos',extensions:['*']}]:undefined}),f=r.filePaths[0];return f?{key:guardar(f),nome:p.basename(f),caminho:f,fonte:'Escolhido'}:null},
  async ajustar(d){
   const x=pega(d.key),L=casos.locais(app),raiz=fs.statSync(x.alvo).isDirectory()?x.alvo:p.dirname(x.alvo),dg=ME._interno.ehDungeon(raiz,L),pid=d.aberto?x.pid:null
   if((await perguntar(win,{type:'question',buttons:['Cancelar','Ajustar'],defaultId:1,cancelId:0,message:'Ajustar '+p.basename(raiz)+'?',detail:x.alvo+'\n\n'+(dg?'É a cópia do Dungeon Tycoon: o RIP confere os passos do mod, conserta o que faltar e testa na arena, sem abrir janela.':[d.rodar?'O RIP vai rodar o programa numa cópia temporária e escondida, sem internet, para ver os erros.':'O RIP vai só ler o código, sem rodar.',d.aplicar?'Se achar o conserto, grava direto no programa e guarda uma cópia do que mudou. Dá para desfazer.':'Vai mostrar o conserto sem gravar.',pid?'Também vai ler os textos da janela aberta. Não clica nem fecha nada nela.':''].filter(Boolean).join('\n'))})).response!==1)return null
   const o=ouvintes(d.t);return fila.entrar(chaveDe(raiz),async()=>{
    if(dg){const passo=i=>o.etapa({i,nome:AJ.ETAPAS[i]});passo(0);const antes=(await casos.listar(app)).casos.find(c=>c.id==='dungeon'),falta=antes.passos.filter(s=>s.estado!=='ok'&&!/GitHub/.test(s.titulo));passo(1);falta.forEach(s=>o.log('  ✖ '+s.titulo+': '+s.detalhe+'\n'));passo(4);const c=await continuarDungeon(o.log),resta=c.passos.filter(s=>s.estado!=='ok'&&!/GitHub/.test(s.titulo));passo(6)
     return {nome:'Dungeon Tycoon',raiz,situacao:!falta.length?'sem-erro':resta.length?'parcial':'consertado',lingua:'C# (mod Unity)',antes:falta.map(s=>({arquivo:s.titulo,linha:0,msg:s.detalhe})),depois:resta.map(s=>({arquivo:s.titulo,linha:0,msg:s.detalhe})),feitos:falta.filter(s=>!resta.some(r=>r.titulo===s.titulo)).map(s=>({arquivo:s.titulo,linha:0,erro:s.detalhe,nota:'refeito pelo RIP e conferido'})),difs:[],suspeitas:[],avisos:[],obs:{telas:[],registros:[]},resumo:!falta.length?'Todos os passos do mod conferem e a arena aprovou.':resta.length?'Ainda falta: '+resta.map(s=>s.titulo).join(', '):'Consertado: '+falta.map(s=>s.titulo).join(', ')+'.',segundos:0}}
    return AJ.ajustar({alvo:x.alvo,pid,titulo:x.titulo,rodar:!!d.rodar,aplicar:!!d.aplicar},{...o,base,redeArq,win})
   },{nome:p.basename(raiz),aviso:n=>envia({t:d.t,tipo:'fila',n})})},
  /* arquivos para a mesa Melhorias: o caminho entra no próprio texto, no fim do bloco que fala dele */
  async anexar(){const r=await dialog.showOpenDialog(win,{title:'Anexar modelo 3D, imagem ou pedido em texto',properties:['openFile','multiSelections'],filters:[{name:'Modelos 3D, imagens, .zip e texto',extensions:['zip','blend','glb','gltf','fbx','obj','png','txt','md']}]});return r.filePaths},
  /* uma linha que é só o caminho de um .txt ou .md vira o texto dele: o pedido pode vir pronto num arquivo */
  async planejar(d){const texto=await lerPedidos(d.texto),r=await ME.planejar({alvo:pega(d.key).alvo,texto,itens:d.itens},{memArq,locais:casos.locais(app)});return texto===String(d.texto||'')?r:{...r,textoLido:texto}},
  async melhorar(d){
   const x=pega(d.key),L=casos.locais(app),raiz=fs.statSync(x.alvo).isDirectory()?x.alvo:p.dirname(x.alvo),dg=ME._interno.ehDungeon(raiz,L)
   if((await perguntar(win,{type:'question',buttons:['Cancelar','Fazer'],defaultId:1,cancelId:0,message:((d.itens||[]).some(i=>i.tipo==='correcao')?'Corrigir e acrescentar em ':'Acrescentar em ')+p.basename(raiz)+'?',detail:(d.itens||[]).map(i=>'• '+(i.tipo==='correcao'?'Corrigir ':'')+String(i.nome).slice(0,40)).join('\n')+'\n\n'+(dg?'O RIP escreve o mod, compila, instala na cópia do jogo e testa na arena sem abrir janela. O jogo original não é tocado. Leva de dois a quinze minutos, conforme o tamanho do pedido.':'O RIP testa numa cópia temporária e escondida. Só grava no programa se todas as provas passarem. Dá para desfazer. Nenhum clone novo é criado.')})).response!==1)return null
   return fila.entrar(chaveDe(raiz),()=>ME.executar({alvo:x.alvo,texto:d.texto,itens:d.itens,paleta:d.paleta,pagina:d.pagina,rodar:true},{...ouvintes(d.t),base,memArq,locais:L,continuar:continuarDungeon}),{nome:p.basename(raiz),aviso:n=>envia({t:d.t,tipo:'fila',n})})},
  historico(d){return TX.historico(base,d.mesa==='ajustes'?'ajustes':'melhorias')},
  async desfazer(d){
   const r=TX.historico(base).find(x=>x.id===d.id);if(!r)throw Error('Registro não encontrado.')
   if((await perguntar(win,{type:'question',buttons:['Cancelar','Desfazer'],defaultId:1,cancelId:0,message:'Desfazer em '+r.titulo+'?',detail:r.resumo+'\n\nOs '+r.n+' arquivo(s) voltam a ser como eram antes.'+(r.especial==='dungeon'?' O mod é compilado e testado de novo.':'')})).response!==1)return null
   return fila.entrar(chaveDe(r.raiz),()=>d.mesa==='ajustes'?AJ.desfazer(r.id,{base,redeArq}):ME.desfazer(r.id,{base,memArq,locais:casos.locais(app),continuar:continuarDungeon,log:ouvintes(d.t).log}),{nome:r.titulo})},
  async abrirPasta(d){const f=d.id?TX.historico(base).find(x=>x.id===d.id)?.raiz:(a=>fs.statSync(a).isDirectory()?a:p.dirname(a))(pega(d.key).alvo);if(!f)throw Error('Registro não encontrado.');const e=await shell.openPath(f);if(e)throw Error(e);return true},
  fila:()=>fila.estado()
 }
 ipcMain.handle('rip:mesas',async(e,k,d={})=>{if(e.sender!==win.webContents||e.senderFrame!==win.webContents.mainFrame||!e.senderFrame.url.startsWith('file:'))throw Error('Origem inválida');if(!Object.hasOwn(K,k))throw Error('Ação desconhecida');return K[k](d&&typeof d==='object'?d:{})})
}
