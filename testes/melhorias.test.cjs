'use strict'
/* Mesa Melhorias: entender o pedido, plano, código gerado, listas do programa, modelos 3D e volta atrás. */
const fs=require('fs'),os=require('os'),p=require('path'),vm=require('vm'),PD=require('../src/mesas/pedido.cjs'),AN=require('../src/mesas/analogia.cjs'),W=require('../src/mesas/kit-web.cjs'),V=require('../src/mesas/provas.cjs'),A=require('../src/mesas/arte.cjs'),M=require('../src/mesas/melhorar.cjs')
let bons=0,ruins=0;const ok=(n,c,d='')=>{c?bons++:ruins++;if(!c)console.log('✖ '+n+' '+d)}
const tmp=fs.mkdtempSync(p.join(os.tmpdir(),'rip-mel-')),esc=(n,s)=>{const f=p.join(tmp,n);fs.mkdirSync(p.dirname(f),{recursive:true});fs.writeFileSync(f,s);return f}
;(async()=>{try{
 // ---- pedido
 for(const [t,q] of Object.entries({
  'Adicione um dragão vermelho chamado Drakar com vida 300':[['personagem','Drakar']],
  'Coloque uma calculadora':[['ferramenta','Calculadora','calculadora']],
  'uma aba Clientes com cadastro de nome e telefone; um cronômetro':[['area','Clientes','cadastro'],['ferramenta','Cronômetro','cronometro']],
  'Quero uma tela Clientes com cadastro de nome, telefone e e-mail e um botão para exportar planilha':[['area','Clientes','cadastro']],
  'quero que tenha uma área para anotações e lista de compras':[['area',null,'notas,tarefas']],
  'criaturinha verde que pula':[['personagem',null]],
  'uma estátua de pedra custando 5 moedas':[['objeto','Estátua de Pedra']],
  'nova mesa de Estoque com cadastro com produto, quantidade e preço':[['area','Estoque','cadastro']],
  'crie uma página de relatórios com gráfico e busca; um guardião de cristal':[['area','Relatórios','grafico,busca'],['personagem','Guardião de Cristal']]})){
  const r=PD.interpretar(t);ok('pedido: '+t,r.length===q.length&&q.every((x,i)=>r[i].tipo===x[0]&&(!x[1]||r[i].nome===x[1])&&(!x[2]||r[i].ferramentas.join()===x[2])),JSON.stringify(r.map(i=>[i.tipo,i.nome,i.ferramentas])))}
 ok('números do pedido',(a=>a.vida===300&&a.ataque===25&&a.chefe)(PD.interpretar('um chefe ogro com vida 300 e ataque 25')[0].atributos))
 ok('campos com hífen',PD.campos('cadastro de nome, telefone e e-mail').join()==='Nome,Telefone,E-mail')
 const mem=esc('mem.json','{}'),m1=new PD.Memoria(mem);for(let i=0;i<3;i++)m1.aprender('personagem','um zorblax roxo');ok('aprende palavra nova e generaliza para parecida',PD.interpretar('um zorblaxinho',new PD.Memoria(mem))[0].tipo==='personagem')
 const m2=new PD.Memoria(mem),n0=m2.usos.length;m2.esquecer([m2.usos[0]]);ok('esquece ao desfazer',new PD.Memoria(mem).usos.length===n0-1)
 // ---- código web: cada peça é JavaScript válido e passa na própria conta
 for(const k in W.PECAS){const s=W.area({slug:'x',nome:'X',pecas:[k],campos:null,texto:'*/ teste'});let e=null;try{V.lerJS(s)}catch(x){e=x}ok('peça '+k+' é código válido',!e,e&&e.message)}
 const cx=vm.createContext({crypto:require('crypto').webcrypto,Math,Uint32Array});vm.runInContext(['CONTA','TEMPO','MEDIDAS','CONVERTE','CSV','PARES','SORTEIA','FILTRA','COMPARA','PALAVRAS'].map(k=>W.CONTAS[k]).join(';\n').replace(/const /g,'var '),cx)
 for(const [e,r] of [["CONTA('2+3*4')",14],["CONTA('15% de 80')",12],["CONTA('(2+3)×4')",20],["CONVERTE(2,'m','cm')",200],["TEMPO(65300)",'01:05.3'],["CONTA('-3+5')",2]])ok(e,vm.runInContext(e,cx)===r)
 let deu=false;try{vm.runInContext("CONTA('1/0')",cx)}catch{deu=true};ok('divisão por zero avisa',deu)
 // ---- listas do programa
 const it=(nome,atributos={},tipo='personagem')=>({nome,atributos,texto:'um '+nome,tipo}),P=(f,s)=>({arquivos:new Map([[f,s]]),todos:new Set([f])}),js="const inimigos=[\n {nome:'Slime',vida:10,img:'a/s.png'},\n {nome:'Orc',vida:40,img:'a/o.png'},\n];",c=await AN.achar(P('j.js',js),'personagem'),nv=AN.nova(c,js,it("D'Ark",{vida:7}),{cor:'#fff'})
 ok('ficha nova no molde',nv.texto.includes("{nome:'D\\'Ark',vida:7,img:'a/d-ark.png'},\n];"),nv.texto);let d=AN.doJS(nv.texto)[0];ok('lista cresceu e o código continua válido',d.itens.length===3)
 const jn='{"a":{"name":"A","hp":1},"b":{"name":"B","hp":3}}',cj=await AN.achar(P('monsters.json',jn),'personagem'),nj=AN.nova(cj,jn,it('Rei "X"'),{cor:'#fff'});ok('JSON continua JSON',Object.keys(JSON.parse(nj.texto)).length===3)
 ok('sem lista devolve nada',await AN.achar(P('x.js','const cores=[{r:1,g:2},{r:3,g:4}]'),'personagem')===null)
 // ---- arte
 const o=A.modelo(A.criatura('Lobo'),'lobo');ok('modelo 3D no formato do jogo',o.json.formato==='rip-modelo/1'&&o.json.nos.length===o.json.malhas.length+1&&o.tex.readUInt32BE(16)===64)
 ok('espada tem forma de espada',A.objeto('Espada de Fogo').plano==='espada'&&A.criatura('Lobo').plano==='quadrupede')
 for(const q of A.paletas({arquivos:new Map([['a.css','body{background:#123;color:#eee}a{color:#f80}']])}))ok('paleta '+q.id+' é legível',A.contraste(A.hex(q.texto),A.hex(q.painel))>=6.9&&A.contraste(A.hex(q.sobre),A.hex(q.destaque))>=4)
 // ---- plano e escrita em página
 esc('site/index.html','<!doctype html><html><head><title>x</title></head><body><nav><button>Um</button></nav></body></html>');const base=p.join(tmp,'base'),alvo=p.join(tmp,'site'),op={base,memArq:mem,log(){},etapa(){}}
 const pl=await M.planejar({alvo,texto:'uma aba Notas com bloco de notas; um gato'},op);ok('plano descreve tudo',pl.itens.length===2&&pl.itens.every(i=>i.como&&!i.nao)&&pl.paletas.length===3&&pl.itens[1].previa.startsWith('data:image/png'))
 const r=await M.executar({alvo,itens:pl.itens,texto:pl.texto,paleta:'oposta',rodar:false},op),h=fs.readFileSync(p.join(alvo,'index.html'),'utf8');ok('página carrega as novidades',r.situacao==='feito'&&/rip-melhorias\/notas\.js"><\/script>[\s\S]*<\/body>/.test(h)&&/rip-melhorias\/base\.css[\s\S]*<\/head>/.test(h),r.resumo);ok('usou a paleta escolhida',r.paleta==='Contraste forte')
 const r2=await M.executar({alvo,texto:'uma calculadora',rodar:false},op),h2=fs.readFileSync(p.join(alvo,'index.html'),'utf8');ok('segunda melhoria soma, não repete a base',r2.situacao==='feito'&&h2.match(/base\.css/g).length===1&&/calculadora\.js/.test(h2)&&/notas\.js/.test(h2))
 await M.desfazer(r2.recibo,op);await M.desfazer(r.recibo,op);ok('desfazer devolve a página original',!/rip-melhorias/.test(fs.readFileSync(p.join(alvo,'index.html'),'utf8'))&&!fs.existsSync(p.join(alvo,'rip-melhorias','notas.js')))
 let e1='';try{await M.executar({alvo:p.dirname(esc('nada/x.txt','oi')),texto:'uma calculadora',rodar:false},op)}catch(e){e1=e.message}ok('diz com clareza quando não dá',/não tem uma tela/.test(e1),e1)
 // ---- Python
 esc('py/main.py','import tkinter as tk\nr = tk.Tk()\nif True:\n    r.mainloop()\n');const y=await M.executar({alvo:p.join(tmp,'py'),texto:'um cronômetro; um robô',rodar:false},op),ym=fs.readFileSync(p.join(tmp,'py','main.py'),'utf8');ok('Python: liga antes do mainloop, com o recuo certo',y.situacao==='feito'&&/\n    rip_melhorias\.ligar\(r\)\n    r\.mainloop/.test(ym),ym)
 // ---- Dungeon
 const specAtual=JSON.parse(fs.readFileSync(p.join(__dirname,'../mods/dungeon-tycoon/pedido/mod.json'),'utf8')),{pedidoNovo,ehDungeon}=M._interno,q=await pedidoNovo(specAtual,{itens:[it('Kraken',{vida:500,ataque:30}),it('Fonte',{preco:9},'objeto')]});ok('Dungeon: ids e nomes sem conflito',new Set([...q.spec.itens,...q.spec.monstros].map(x=>x.id)).size===q.spec.itens.length+q.spec.monstros.length&&q.nomes[0]==='Kraken 2'&&q.spec.monstros.at(-1).vida===500&&q.spec.itens.at(-1).preco===9&&q.bin.size===6)
 // ---- direção da pessoa sobre o que já existe
 const spec=JSON.parse(fs.readFileSync(p.join(__dirname,'fixtures/dungeon-direcao-base-b0097a5.json'),'utf8'))
 const C=require('../src/mesas/correcoes.cjs'),DR=require('../src/mesas/direcionar.cjs'),A3=require('../src/mesas/anexo3d.cjs'),pasta=p.join(__dirname,'../mods/dungeon-tycoon/pedido'),pd=t=>DR.planoDungeon(t,spec,pasta).itens,ops=(l,n)=>(l.find(i=>i.nome===n)?.ops||[]).map(o=>o.op).sort().join()
 const d1=pd('O polvo era para ser umas 5 vezes maior. O personagem que é grandão, né? Manter ele daquele tamanho. Já aquele cenário inteiro, ele vira um cômodo específico. O personagem senta ali. Ele recupera 2 vezes mais vida e tem 5 vezes mais alimento que o acampamento. É um dos itens gratuitos. Notei que você fez um recorte e removeu a parede. A porta as, coloca a carta de forma que cubra os 2 lados da porta.')
 ok('correção: cada frase vai para a coisa certa',d1.find(i=>i.nome==='Kraken')?.ops[0].fator===5&&ops(d1,'Arquiteto do Espelho')==='manter'&&/comodo/.test(ops(d1,'Café isométrico'))&&/cura/.test(ops(d1,'Café isométrico'))&&/comida/.test(ops(d1,'Café isométrico'))&&ops(d1,'Porta do Ás')==='cobrir',JSON.stringify(d1.map(i=>[i.nome,i.ops])));ok('correção: a versão reprovada sai da loja',ops(d1,'Café isométrico (sem paredes)')==='reprovar')
 const d2=pd('Os monstros novos, quando mata eles se transformam em duas versões deles mesmos, só que menores. O monstro vai ficar 3 vezes maior. Faz isso por 3 vezes.');ok('correção em grupo: todos os monstros',d2.length===3&&d2.every(i=>i.ops.some(o=>o.op==='divide'&&o.vezes===3)&&i.ops.some(o=>o.op==='escala'&&o.fator===3)),JSON.stringify(d2.map(i=>i.ops)))
 const d3=pd('Acrescente um botão redondo com o desenho da corneta. Ele ativa o modo batalha. Batalha não é. Estresse. Vem um grupo de 500 heróis nos 3 níveis. Multiplica o estoque vezes 20. Os monstros são 3 vezes mais fortes e mais rápidos. As armadilhas dão 2 vezes o dano.\n\nEm vez de a corneta trazer 500, deixa com opção de 200 e 500.');ok('botão de modo com opções',d3.length===1&&d3[0].modo.nome==='Estresse'&&d3[0].modo.opcoes.join()==='200,500'&&d3[0].modo.estoque===20&&d3[0].modo.forca===3&&d3[0].modo.velocidade===3&&d3[0].modo.armadilha===2,JSON.stringify(d3))
 ok('pedido novo não vira correção',DR.planoDungeon('um polvo azul 2 vezes maior; uma fonte',spec,pasta).itens.length===0)
 const cf=await pedidoNovo(spec,{itens:d1},{pasta}),sala=cf.spec.itens.find(i=>i.visual==='sala');ok('café vira cômodo com número novo e o antigo fica guardado',sala&&sala.id!==910003&&sala.sala.cura===2&&sala.sala.comida===5&&sala.preco===0&&cf.spec.itens.filter(i=>i.oculto).length===2&&cf.spec.monstros[0].escala===5,JSON.stringify(sala))
 // Current shipped spec already has a promoted café. Preserve hidden IDs and unrelated corridors.
 const atual=DR.planoDungeon('O Café isométrico recupera 3 vezes mais vida e tem 4 vezes mais alimento.',specAtual,pasta).itens,ativo=specAtual.itens.find(i=>i.nome==='Café isométrico'&&!i.oculto&&i.visual==='sala');
 ok('mod atual: correção aponta somente para Café ativo',!!ativo&&atual.length===1&&atual[0].alvo===ativo.id&&atual[0].ops.some(x=>x.op==='cura'&&x.fator===3)&&atual[0].ops.some(x=>x.op==='comida'&&x.fator===4),JSON.stringify(atual.map(x=>[x.alvo,x.ops])));
 const atualizado=await pedidoNovo(specAtual,{itens:atual},{pasta}),cafe=atualizado.spec.itens.find(i=>i.id===ativo.id),ocultos=x=>x.itens.filter(i=>i.oculto).map(i=>i.id),naoCafe=x=>x.itens.filter(i=>!i.nome.includes('Café'));
 ok('mod atual: atualiza sala sem duplicar IDs ou reabrir versões ocultas',cafe.sala.cura===3&&cafe.sala.comida===4&&atualizado.spec.itens.length===specAtual.itens.length&&JSON.stringify(ocultos(atualizado.spec))===JSON.stringify(ocultos(specAtual))&&JSON.stringify(naoCafe(atualizado.spec))===JSON.stringify(naoCafe(specAtual))&&ativo.sala.cura===2&&ativo.sala.comida===5);
 const im=require('../src/mesas/arte.cjs').png(4,4,Buffer.from(Array.from({length:16},(_,i)=>[5,6,9,10].includes(i)?[200,30,30,255]:[250,240,220,255]).flat())),rc=A3.lerPng(A3.recortar(im));ok('fundo da imagem sai e o desenho fica recortado',rc.w===2&&rc.h===2&&rc.px[3]===255)
 esc('jogo/dados.js',"const monstros=[{nome:'Lobo',vida:50,tamanho:10},{nome:'Urso',vida:90,tamanho:20}];\n");esc('jogo/index.html','<html><head></head><body><script src="dados.js"></script></body></html>');const w=await M.executar({alvo:p.join(tmp,'jogo'),texto:'O lobo era para ser 3 vezes maior. O urso com 2 vezes mais vida.',rodar:false},op),wj=fs.readFileSync(p.join(tmp,'jogo','dados.js'),'utf8');ok('correção vale para qualquer programa com lista',w.situacao==='feito'&&/'Lobo',vida:50,tamanho:30/.test(wj)&&/'Urso',vida:180,tamanho:20/.test(wj),wj)
 {const PS=require('../src/pastas.cjs'),o=p.join(tmp,'maçã — origem'),d=p.join(tmp,'cópia — destino');fs.mkdirSync(p.join(o,'a','b'),{recursive:true});fs.writeFileSync(p.join(o,'a','b','é.txt'),'x');PS.copiar(o,d);const c=fs.readFileSync(p.join(d,'a','b','é.txt'),'utf8');PS.apagar(d);ok('copia e apaga pasta com acento e travessão no nome',c==='x'&&!fs.existsSync(d)&&fs.existsSync(o))
  const ruim=(function anda(q){return fs.readdirSync(q,{withFileTypes:true}).flatMap(e=>e.name==='vendor'?[]:e.isDirectory()?anda(p.join(q,e.name)):/\.c?js$/.test(e.name)&&/fs\.cpSync\(/.test(fs.readFileSync(p.join(q,e.name),'utf8'))?[e.name]:[])})(p.join(__dirname,'..','src'));ok('nada no RIP usa fs.cpSync, que derruba o programa no Windows'+ruim,!ruim.length)}
 ok('reconhece a cópia do Dungeon',ehDungeon('/a/clone/x',{clone:'/a/clone',pedido:'/r/pedido'})&&!ehDungeon('/a/outro',{clone:'/a/clone',pedido:'/r/pedido'}))
}catch(e){ruins++;console.log('✖ '+e.stack)}finally{fs.rmSync(tmp,{recursive:true,force:true})}
console.log((ruins?'✖ ':'✔ ')+'melhorias: '+bons+' ok, '+ruins+' falhas');process.exit(ruins?1:0)})()
