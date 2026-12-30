'use strict';
(()=>{
if(!window.Oficina)return
const call=Oficina.call,el=elem,b=button,bar=(...items)=>{let r=el('div',undefined,'mrow');r.append(...items);return r}
const desks={foto:'Por foto',replicar:'Programa existente',programar:'Do zero',logo:'Logotipo'}
const cases=[['HTTrack','CIS • espelhamento de sites','e2d1c6a3'],['Video Hunter','BAIXAR-VIDEOS • extensão','8b29f1c'],['Dungeon Tycoon','Mod • Caveirona e Porta do Ás','fb01762']]
if(!localStorage.getItem("rip-cases-reviewed")){for(const [i,[title,label,ref]] of cases.entries())if(!learningGraph.nodes.some(n=>n.id==='project:desafio'+i))learn({kind:'evidence',projectId:'desafio'+i,projectLabel:title,courseId:'estudo'+i,courseLabel:label,evidence:ref,file:label})
localStorage.setItem("rip-cases-reviewed","1")}
const top=document.querySelector('.topbar'),menu=bar(),controls=bar()
top.querySelector('.pill')?.remove();controls.className='controls'
for(const [key,title,icon] of [['min','Minimizar','─'],['max','Maximizar ou restaurar','□'],['close','Fechar','×']]){let x=b(icon,()=>call(key));x.title=title;controls.append(x)}
top.append(controls);menu.id='menurip';top.after(menu)
for(let name of ['File','Editar','View','Windows','Help'])menu.append(b(name,()=>call('menu',{name})))
Oficina.menu(v=>show(v))
const icons={melhorias:'M4 20L16 8M12 4h8v8M4 5v6M1 8h6M16 15v6M13 18h6',clone:'M9 9h12v12H9zM5 15H3V3h12v2',github:'M6 3v13m0 0a3 3 0 1 0 .01 0M18 8a3 3 0 1 0-.01 0M18 8v2q0 4-6 4t-6 3',ferramentas:'M5 3l5 5-2 2-5-5q-2 8 6 8l8 8 4-4-8-8q0-7-8-6z'}
function decorate(){
 const rail=$('nav');if(!rail)return
 const groups=[
 ['ACERVO',[['history','Histórico','M4 5V11H10 M4 11A8 8 0 1 1 5 17M12 7V12L15 14'],['queue','Fila de trabalho','M3 6H5M9 6H21M3 12H5M9 12H21M3 18H5M9 18H21']]],
 ['ANÁLISE',[['n8n','Hub n8n','M2 12Q12 -3 22 12Q12 27 2 12ZM15 12A3 3 0 1 1 9 12A3 3 0 1 1 15 12'],['perguntas','Perguntas','M3 4H21V17H10L4 21V17H3ZM7 9H17M7 13H13'],['learning-graph','Grafo','M5 5L19 9L12 20ZM3 3H7V7H3ZM17 7H21V11H17ZM10 18H14V22H10Z'],['flow','Fluxograma','M3 3H9V9H3ZM15 15H21V21H15ZM9 6H18V15'],['qa','Testes','M9 3H15M10 3V10L4 20H20L14 10V3M8 14H16'],['benchmark','Bancada de estresse','M3 20H21M6 20V12M11 20V6M16 20V9M21 4L17 8L13 5L6 11']]],
 ['AMBIENTE',[['github','GitHub',paths.github],['ferramentas','Ferramentas',icons.ferramentas],['vault','Configurações','M2 7H9M15 7H22M9 4H15V10H9ZM2 17H5M11 17H22M5 14H11V20H5Z'],['ajuda','Ajuda','M8 7A4 4 0 1 1 14 11L12 13V15M12 19V20']]]]
 rail.replaceChildren()
 for(const [name,items] of groups){
 rail.append(el('small',name))
 for(const [key,label,path] of items){
 let x=b(label,()=>show(key));x.className='railitem railextra'+(key===current?' on':'');x.dataset.view=key;x.title=label;x.setAttribute("aria-label",label)
 let svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),g=document.createElementNS(svg.namespaceURI,'path')
 svg.setAttribute('viewBox','0 0 24 24');g.setAttribute('d',path);svg.append(g);x.prepend(svg);rail.append(x)
 }}
}
const paths={home:'M3 11L12 3L21 11V21H14V14H10V21H3Z',foto:'M3 4H21V20H3ZM3 17L10 10L15 15L18 12L21 16M16 8H17',replicar:icons.clone,programar:'M7 6L2 12L7 18M17 6L22 12L17 18M14 3L10 21',logo:'M3 21L5 12L15 2L22 9L12 19ZM5 12L12 19M4 20L10 14',lessons:'M2 8L12 3L22 8L12 13ZM6 11V17Q12 22 18 17V11M22 8V15',github:'M9 21V18Q6 19 5 16M15 21V17Q15 15 14 15C22 14 21 6 19 6V3L15 4Q12 3 9 4L5 3V6C3 6 2 14 10 15Q9 16 9 18'}
function glyph(d){
 const s=document.createElementNS('http://www.w3.org/2000/svg','svg'),path=document.createElementNS(s.namespaceURI,'path')
 s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');path.setAttribute('d',d);s.append(path);return s
}
const guides={
 home:['Escolha a origem na barra superior.','Em Por foto, use uma imagem de referência. Em Programa existente, abra o código que deseja estudar.','Para começar um aplicativo novo, use Do zero. Quando houver uma pasta de projeto, você pode integrar o logotipo.'],
 foto:['Arraste a imagem do programa para a área indicada.','Clique em Analisar e confira as regiões detectadas. Desenhe as áreas que faltam e associe uma mensagem a cada clique.','Teste os cliques à direita. Escolha a linguagem e clique em Gerar .exe para criar uma pasta nova.'],
 replicar:['Abra uma pasta de fontes ou escolha um arquivo para replicar.','Selecione um arquivo na árvore. Em Melhorias, revise o diagnóstico ou aplique sugestões no editor.','Salve e confira o relatório. Reverter recupera a última gravação da sessão.'],
 programar:['Abra ou crie uma pasta vazia.','Use Criar janela C# ou crie arquivos na árvore e salve o código.','Clique em Compilar C# e escolha uma nova pasta de saída.'],
 logo:['Escolha o programa na lista ou abra a pasta dele.','Edite a imagem carregada ou use Novo do zero. Veja o resultado em tamanho reduzido.','Clique em Integrar e confira o destino. Recompile o programa para atualizar o executável.'],
 ajustes:['Escolha um programa aberto agora ou uma pasta do computador.','Clique em Ajustar. O RIP observa, testa numa cópia escondida, acha o erro e escolhe o conserto.','O conserto vai direto para o programa, com cópia de segurança. Use Desfazer se não gostar.'],
 melhorar:['Escolha o programa que vai receber a novidade, inclusive um que já foi clonado.','Escreva o que quer e clique em Planejar. Confira nomes, desenhos e cores; dá para mudar tudo antes.','Clique em Fazer. O RIP só grava se todas as provas passarem, e guarda o caminho de volta.'],
 lessons:['Pesquise um projeto no catálogo.','Abra um curso e escolha a unidade.','Responda às questões e acompanhe o progresso no grafo.']
}
function popup(title,content){
 const dlg=el('dialog',undefined,'ripdialog'),head=bar(el('h2',title),b('Fechar',()=>dlg.close()))
 dlg.append(head,content);document.body.append(dlg);dlg.onclose=()=>dlg.remove();dlg.showModal()
}
function guide(){
 const list=el('ol')
 for(let t of guides[current]||guides.home)list.append(el('li',t))
 popup('Como fazer • '+(desks[current]||$('viewname').textContent),list)
}
function asidePopup(){
 const as=document.querySelector('aside'),pane=el('section')
 const original=Array.from(as.childNodes);pane.append(...original)
 popup('RIP Companion',pane)
 pane.parentNode.addEventListener('close',()=>as.append(...original))
}
const names8={home:'Projetos',foto:'Por foto',replicar:'Clone',programar:'Do zero',logo:'Ícone',lessons:'Aula',acervo:'Biblioteca',novaobs:'Mimetismo',ajustes:'Ajustes',melhorar:'Melhorias'}
paths.novaobs='M2 12Q12 -3 22 12Q12 27 2 12ZM15 12A3 3 0 1 1 9 12A3 3 0 1 1 15 12'
paths.ajustes=icons.ferramentas
paths.melhorar='M12 3v6M12 15v6M3 12h6M15 12h6M6 6l3 3M15 15l3 3M18 6l-3 3M9 15l-3 3'
paths.acervo='M3 4H8V20H3ZM10 4H14V20H10ZM16 5L20 4L23 19L19 20Z'
const arts8={
 Tudo:'M3 8L12 3L21 8L12 13ZM3 12L12 17L21 12M3 16L12 21L21 16',
 Ferramentas:icons.ferramentas,Motores:'M8 3L16 3L21 8V16L16 21H8L3 16V8ZM16 12A4 4 0 1 1 8 12A4 4 0 1 1 16 12',
 Skills:paths.lessons,Efeitos:icons.melhorias,Técnicas:'M4 20L8 7L20 4L17 16ZM4 20L11 13M14 11A2 2 0 1 0 10 11A2 2 0 1 0 14 11',
 Receitas:paths.acervo,Extensões:icons.clone,Favoritos:'M12 2L15 9L22 10L17 15L18 22L12 19L5 22L7 15L2 10L9 9Z'}
function recipes9(){
 const host=el('section'),items=JSON.parse(localStorage.getItem('ripRecipes9')||'[]')
 function draw(){
  host.replaceChildren(el('p','Fluxos convertidos de Manual Trigger → Edit Fields. Guarde apenas valores sem segredos. Os campos ficam neste perfil.'))
  for(const r of items){
   const fields=[],panel=el('section',undefined,'mimic9'),result=el('pre')
   panel.append(el('h3',r.name))
   const project=C.project(r.project)
   for(const [i,m] of r.mapping.entries()){
    const node=project.graph.nodes.find(x=>x.id==='v'+(i+1))
    const input=el('input');input.value=String(node.value)
    if(typeof node.value==='boolean'){input.type='checkbox';input.checked=node.value}
    if(typeof node.value==='number')input.type='number'
    const row=el('label',m.field+'  ');row.append(input);panel.append(row,el('br'));fields.push(()=>{node.value=input.type==='checkbox'?input.checked:input.type==='number'?input.valueAsNumber:input.value})
   }
   function run(){
    fields.forEach(f=>f())
    const out=C.execute(project.graph).outputs
    result.textContent=JSON.stringify(Object.fromEntries(r.mapping.map(m=>[m.field,out.find(x=>x.id===m.output).value])),null,2)
   }
   panel.append(bar(b('Simular localmente',run),b('Abrir no fluxo',async ()=>{
    run();if(!(await ripConfirmar('Trocar o fluxo atual e criar um ponto de restauração em memória?')))return
    projectHistory=H.save(projectHistory,state,'Antes da receita',Date.now())
    state=C.project({...state,graph:project.graph,layout:project.layout});linkSource=null;debugSession=null;host.closest('dialog').close();show('flow')
   }),b('Remover',()=>{items.splice(items.indexOf(r),1);localStorage.setItem('ripRecipes9',JSON.stringify(items));draw()})),result)
   host.append(panel)
  }
  host.append(b('Importar via Hub',()=>{host.closest('dialog').close();show('n8n')}))
 }
 draw();popup('Receitas n8n • '+items.length,host)
}
function saveRecipe9(){
 const r=N.convert(n8nRaw)
 if(!r.supported)throw Error(r.reason)
 const input=el('input'),host=el('section')
 input.placeholder='Nome da receita'
 host.append(el('p','Apenas os campos convertidos e seus valores ficam salvos no perfil. Confira se não há dados confidenciais.'),input,b('Salvar receita',()=>{
  if(!input.value.trim()){input.focus();return}
  const items=JSON.parse(localStorage.getItem('ripRecipes9')||'[]')
  items.unshift({name:input.value.trim().slice(0,80),project:r.project,mapping:r.mapping})
  localStorage.setItem('ripRecipes9',JSON.stringify(items))
  host.closest('dialog').close();recipes9()
 }));popup('Guardar na Biblioteca',host)
}

async function labPanel9(n,source){
 const pane=el('section'),mod=el('select'),amount=el('select'),versions=el('div'),result=el('div'),out=el('p'),toolbar=bar()
 const items=await call('modules9')
 if(n){
  pane.append(el('h3',n.name+' • '+n.origin),el('p',n.file+'  ·  L'+n.line+'  ·  '+n.file.split('.').pop().toUpperCase()),el('p',n.why),el('pre',source),el('p','A referência acima é para estudo. Os testes abaixo executam apenas os módulos nativos escolhidos.'))
 }
 for(const x of items){const opt=el('option',x.title);opt.value=x.key;mod.append(opt)}
 for(const count of [100,500,2000])amount.append(el('option',String(count)))
 amount.value='500'
 const promote=b('Promover v2',()=>change('b')),reset=b('Restaurar v1',()=>change('a'))
 async function change(version){
  await call('promote9',{key:mod.value,version})
  items.find(x=>x.key===mod.value).active=version;refresh();out.textContent='Versão ativa atualizada. Os arquivos já exportados foram preservados.'
 }
 function refresh(){
  const x=items.find(x=>x.key===mod.value)
  versions.replaceChildren(el('p',x.io+'  ·  JavaScript sem dependências  ·  Ativa '+(x.active==='b'?'v2':'v1')),el('pre',x.a+'\n'+x.b))
  result.replaceChildren();promote.disabled=true;reset.disabled=x.active==='a';out.textContent=''
 }
 mod.onchange=amount.onchange=refresh;refresh()
 const duel=b('Executar A/B',async()=>{
  const key=mod.value,rounds=Number(amount.value)
  duel.disabled=true
  try{
   const r=await call('duel9',{key,count:rounds})
   if(mod.value!==key||Number(amount.value)!==rounds)return
   const table=el('table');table.style.width='100%'
   for(const row of [['Versão','Tempo (ms)','CPU (ms)','Δ heap (KiB)','Divergências'],...[r.before,r.after].map((v,i)=>['v'+(i+1),v.ms.toFixed(3),v.cpu.toFixed(2),v.heap.toFixed(1),v.errors])]){
    const tr=el('tr');for(const value of row)tr.append(el('td',String(value)));table.append(tr)
   }
   result.replaceChildren(table,el('p','Mediana de 5 lotes de '+rounds+' execuções com textos sintéticos. A variação de heap pode incluir coleta de lixo. '+(r.canPromote?'v2 mais rápida e equivalente nesta amostra.':'Sem ganho comprovado para v2.')))
   promote.disabled=!r.canPromote
   trace7('acervo',null,'Comparar '+key,r.canPromote?'v2 mais rápida':'manter v1','teste')
  }finally{duel.disabled=false}
 });duel.className='accent'
 toolbar.append(duel,promote,reset,b('Usar no projeto…',async()=>{out.textContent=await call('use9',{key:mod.value})||'Cancelado'}))
 pane.append(el('h3','Arena de módulos nativos'),bar(mod,amount,el('span','casos por lote')),versions,toolbar,result,out)
 popup('Bancada de evolução',pane)
}
function mimic9(){
 const panel=el('div',undefined,'mimic9'),info=el('p','Selecione uma pasta para explorar uma prévia HTML sem executar os scripts do projeto.')
 const open=b('Explorar prévia',async()=>{const r=await call('study7',{});if(!r)return
  if(!r.screens.length){info.textContent='Nenhuma página HTML compatível. Use a análise de imagem ou vídeo.';return}
  lessonSession=r.id;lessonFile8=r.screens[0];auto9=true;show('lessons')
 });open.className='accent'
 panel.append(el('h2','Mimetismo'),bar(b('Observar quadro',()=>show('image')),b('Analisar demonstração',()=>show('video')),b('Observar imagem',()=>show('foto')),open),info)
 W.prepend(panel)
}
let auto9=false
function walkthrough9(frame,tools,targets,focus,label,name,lines){
 let cursor=0,timer,records=[],mode='idle'
 const report=el('span'),history=b('Ver percurso',()=>{
  const panel=el('section')
  panel.append(el('p',name+'  ·  '+records.length+' ações locais. Scripts do projeto desligados.'))
  for(const r of records)panel.append(b(r.before+' → '+r.label+' → '+r.after+'  ·  L'+r.line,()=>{panel.closest('dialog').close();focus(r.i)}))
  panel.append(b('Salvar relatório',()=>download('percurso.json',JSON.stringify(records,null,2),'application/json')))
  popup('Fluxo da prévia',panel)
 })
 const status=n=>n.matches('input[type=checkbox],input[type=radio]')?(n.checked?'marcado':'desmarcado'):n.matches('summary')?(n.parentElement.open?'aberto':'fechado'):n.matches('input,textarea,select')?(n.validity.valid?'válido':'inválido'):n.getClientRects().length?'visível':'oculto'
 function record(i,before){
  const n=targets[i];if(!n||records.length>=1000)return
  records.push({i,label:label(n),before,after:status(n),line:lines[n.dataset.rip7][0]})
  report.textContent=records.length+' ações • '+new Set(records.map(x=>x.i)).size+'/'+targets.length+' elementos'
 }
 function stop(){
  clearTimeout(timer);mode='idle';run.textContent='Explorar';observe.textContent='Observar cliques'
  if(records.length)trace7('lessons',null,'Percurso da prévia',name+' • '+records.length+' ações','estudo')
 }
 const observe=b('Observar cliques',()=>{if(mode==='observe')return stop();stop();mode='observe';observe.textContent='Parar observação'})
 frame.contentDocument.addEventListener('click',e=>{
  if(mode!=='observe'||!e.isTrusted)return
  const n=e.target.closest('[data-rip7]'),i=targets.indexOf(n)
  if(i>=0){const before=status(n);setTimeout(()=>record(i,before),0)}
 },true)
 function step(){
  if(!frame.isConnected||cursor>=Math.min(1000,targets.length)){stop();cursor=0;return}
  const i=cursor++,n=targets[i],before=status(n)
  focus(i)
  if(n.matches('input[type=checkbox],input[type=radio]'))n.checked=!n.checked
  if(n.matches('summary')&&n.parentElement.matches('details'))n.parentElement.open=!n.parentElement.open
  if(n.matches('input[type=text],input[type=email],input[type=number],textarea')){
   const old=n.value;n.value='';record(i,before);n.value=n.type==='email'?'teste@example.invalid':n.type==='number'?'2':'RIP';record(i,'teste');n.value=old
  }else record(i,before)
  timer=setTimeout(step,380)
 }
 const run=b('Explorar',()=>{if(mode==='run')return stop();stop();mode='run';run.textContent='Pausar';step()})
 tools.append(observe,run,history,report)
 if(auto9){auto9=false;setTimeout(()=>{if(frame.isConnected)run.click()},250)}
}

function n8nPanel(){
 const p=el('section'),note=el('p','Conexão local em 127.0.0.1 na porta 5678. A instalação usa npm em uma pasta do perfil.')
 const actions=bar()
 for(const [key,label] of Object.entries({check:'Verificar ambiente',stop:'Parar',restart:'Reiniciar',connect:'Conectar',install:'Instalar n8n',start:'Iniciar',docs:'Documentação'})){
  const action=b(label,async()=>{action.disabled=true;note.textContent='Aguarde…';try{note.textContent=await call('n8n8',{action:key})||'Documentação aberta'}catch(e){note.textContent=e.message}finally{action.disabled=false}})
  actions.append(action)
 }
 actions.append(b('Importar JSON',()=>{p.closest('dialog').close();show('n8n')}),b('Exportar fluxo RIP',async()=>{const flow=await call('workflow9',{graph:state.graph});download('rip-n8n.json',JSON.stringify(flow,null,2),'application/json')}))
 p.append(note,actions);popup('n8n • integração local',p)
}
let query8='',target8={foto:'desktop',programar:'desktop',replicar:'desktop'}
function search8(host){
 const q=el('input',undefined,'search8');q.placeholder='Pesquisar   ⌕';q.type='search';q.value=query8;host.append(q)
 q.oninput=()=>{query8=q.value;const term=query8.toLowerCase()
 for(const x of W.querySelectorAll('.entry8,.tree button,.entry5'))x.hidden=!x.textContent.toLowerCase().includes(term)
 if(current==='acervo')W.dispatchEvent(new Event('filter8'))}
 q.onkeydown=e=>{if(e.key==='Enter'){
 const v=Object.keys(names8).find(k=>names8[k].toLowerCase()===q.value.toLowerCase())
 if(v)query8='';show(v||'acervo')
 }}
}
async function collection8(){
 let all=await call('acervo');if(current!=='acervo')return
 let filter='Tudo',token=0,selected,limit=36
 const favorites=new Set(JSON.parse(localStorage.getItem('ripFav8')||'[]'))
 const frame=el('div',undefined,'collection8'),nav=el('section'),main=el('section'),side=el('section',undefined,'side8'),cards=el('div',undefined,'cards8'),count=el('span'),line=bar(),buttons=bar()
 nav.append(el('h2','Coleções'),b('Receitas n8n',recipes9));frame.append(nav,main,side);W.append(frame)
 const index=b('Estudar pasta',async()=>{const n=await call('index8');if(n==null)return;all=await call('acervo');filter='Tudo';query8='';$('tabs').querySelector('input').value='';trace7('acervo',null,'Estudar pasta',n+' referências','inventário');render()})
 index.className='accent'
 const order=el('select');for(const opt of ['Recentes','Nome','Origem'])order.append(el('option',opt))
 order.onchange=render
 buttons.append(b('Arena A/B',()=>labPanel9()),b('n8n',n8nPanel),b('Observação',()=>show('novaobs')),index)
 line.append(el('h2','Biblioteca de recursos'),buttons);main.append(line,bar(count,order),cards)
 for(const type of Object.keys(arts8)){const x=b(type,()=>{filter=type;limit=36;render()});x.prepend(glyph(arts8[type]));x.dataset.type=type;nav.append(x)}
 async function peek(n){
  selected=n.id;const turn=++token
  for(const x of cards.children)x.classList.toggle('chosen8',x.dataset.id===n.id)
  const star=b(favorites.has(n.id)?'★':'☆',()=>{if(favorites.has(n.id))favorites.delete(n.id);else favorites.add(n.id);localStorage.setItem('ripFav8',JSON.stringify([...favorites]));render()})
  const snippet=el('pre','Lendo origem…')
  side.replaceChildren(bar(el('h2',n.name),star),el('small',n.type+'  /  ANÁLISE ESTÁTICA'),el('p',n.origin),el('code',n.file+' • L'+n.line),el('p',n.why),snippet)
  const remove=b('Remover registro',async()=>{await call('forget8',{token:n.id});all=all.filter(x=>x.id!==n.id);render()})
  try{
   const res=await call('origem8',{token:n.id});if(turn!==token)return
   snippet.textContent=res.data.map((s,i)=>(n.line+i)+'   '+s).join('\n')
   const study=b('Estudar origem',()=>{lessonSession=res.id;lessonFile8=n.file;show('lessons')});study.className='accent'
   side.append(study,b('Abrir no VS Code',()=>call('vscode7',{name:n.file,line:n.line,id:res.id})),b('Copiar trecho',()=>navigator.clipboard.writeText(res.data.join('\n'))))
  }catch{snippet.textContent='Origem indisponível. Estude a pasta novamente.'}
  if(turn===token)side.append(b('Bancada de evolução',()=>labPanel9(n,snippet.textContent)),remove)
 }
 function render(){
  for(const x of nav.querySelectorAll('button'))x.classList.toggle('chosen8',x.dataset.type===filter)
  const rows=all.filter(n=>(filter==='Tudo'||n.type===filter||filter==='Favoritos'&&favorites.has(n.id))&&[n.name,n.type,n.file,n.origin].join(' ').toLowerCase().includes(query8.toLowerCase()))
  if(order.selectedIndex)rows.sort((a,b)=>(order.selectedIndex===1?a.name.localeCompare(b.name):a.origin.localeCompare(b.origin)))
  cards.replaceChildren();count.textContent=rows.length+' referências'
  for(const n of rows.slice(0,limit)){
   const c=b('',()=>peek(n));c.dataset.id=n.id
   c.append(glyph(arts8[n.type]),el('strong',n.name),el('span',n.origin),el('small',n.type+' • L'+n.line));cards.append(c)
  }
  if(rows.length>limit)cards.append(b('Mostrar mais',()=>{limit+=36;render()}))
  if(!rows.length){token++;side.replaceChildren(el('h2','Origem'),el('p','Selecione um item para ver o código.'));cards.append(el('p','Nenhuma referência neste filtro. Use Estudar pasta para analisar um programa ou uma extensão descompactada.'));return}
  peek(rows.slice(0,limit).find(x=>x.id===selected)||rows[0])
 }
 W.addEventListener('filter8',render);dispose=()=>W.removeEventListener('filter8',render);render()
}
let lessonFile8
function tools8(v,api,row){
 const target=el('select');target.title='Alvo de desenvolvimento'
 for(const [value,title] of Object.entries({desktop:'Desktop • EXE',browser:'Navegador • MV3',mobile:'Mobile • Web',vscode:'Extensão VS Code'})){
  const opt=el('option',title);opt.value=value;target.append(opt)
 }
 target.value=target8[v]
 const exp=b('Exportar base',async()=>{
  const items=api.items().filter(n=>n.event!=='Definição').map(n=>({label:n.label,action:n.effect,kind:n.kind}))
  if(!items.length)return status('Abra um fonte com componentes ou marque uma região.')
  const dest=await call('export8',{target:target.value,items})
  if(dest){trace7(v,projects[v],'Exportação',target.value);popup('Projeto criado',bar(el('code',dest),b('Abrir pasta',()=>call('revealRoot',{root:dest}))))}
 })
 function sync(){queueMicrotask(()=>{for(const node of W.querySelectorAll('button'))if(/^(Gerar \.exe|Compilar C#)/.test(node.textContent))node.hidden=target.value!=='desktop'});target8[v]=target.value;document.body.dataset.target=target.value;exp.hidden=target.value==='desktop';exp.textContent=({vscode:'Gerar comandos',browser:'Gerar popup',mobile:'Gerar web app'})[target.value]||'Exportar base'}
 target.onchange=sync;sync();row.append(target,exp,b('Hub n8n',n8nPanel))
}
function photo8(c,preview,pair,refresh,draw,raw){
 const tools=bar(),left=el('div',undefined,'rack8'),right=el('div',undefined,'rack8'),frame=el('div',undefined,'photos8')
 let zoom=1,selection=0,grid=false,fx=''
 function redraw(){
  refresh();preview.style.filter=fx
  for(const canvas of [c,preview]){canvas.style.width=(zoom*100)+'%';canvas.style.maxWidth='none'}
 }
 function changeZoom(k){zoom=Math.max(.25,Math.min(3,k));redraw()}
 const guides=()=>{grid=!grid;frame.classList.toggle('lines8',grid)}
 tools.append(el('small','NAVEGAÇÃO'),b('−',()=>changeZoom(zoom-.25)),b('100%',()=>changeZoom(1)),b('+',()=>changeZoom(zoom+.25)),b('Grade',guides),b('Excluir área',()=>{boxes.splice(selection,1);redraw()}),el('small','COMPONENTES'))
 for(const label of ['Botão','Campo','Chave','Tabela','Menu']){
  tools.append(b(label,()=>{if(!img)return status('Importe uma imagem primeiro')
   if(boxes.length>=100)return status('Limite de 100 áreas')
   const w=Math.min(128,img.width),h=Math.min(34,img.height)
   boxes.push({kind:label==='Campo'?'TextBox':'Button',text:label,action:'Abrir '+label,rect:[Math.floor((img.width-w)/2),Math.floor((img.height-h)/2),w,h]});selection=boxes.length-1;redraw()}))
 }
 c.addEventListener('pointerdown',e=>{if(!img)return
 const x=e.offsetX*c.width/c.clientWidth,y=e.offsetY*c.height/c.clientHeight
 const k=boxes.findIndex(({rect:[l,t,w,h]})=>x>=l&&x<=l+w&&y>=t&&y<=t+h);if(k>=0)selection=k})
 left.append(el('small','PRÉVIA'))
 for(const [effect,filter] of Object.entries({'Normal':'none','Vidro':'blur(2px)','Brilho':'brightness(1.3)','Contraste':'contrast(1.3)','Cinza':'grayscale(1)','Sombra':'drop-shadow(3px 4px 5px black)','Inverter':'invert(1)'}))left.append(b(effect,()=>{fx=filter;preview.style.filter=filter}))
 right.append(el('small','AJUSTES'))
 for(const [label,dx,dy,dw,dh] of [['←',-4,0,0,0],['→',4,0,0,0],['↑',0,-4,0,0],['↓',0,4,0,0],['Largura +',0,0,4,0],['Largura −',0,0,-4,0],['Altura +',0,0,0,4],['Altura −',0,0,0,-4]]){
 right.append(b(label,()=>{const n=boxes[selection];if(!n)return status('Selecione uma área')
 const [x,y,w,h]=n.rect;n.rect=[Math.max(0,Math.min(img.width-w,x+dx)),Math.max(0,Math.min(img.height-h,y+dy)),Math.max(1,Math.min(img.width-x,w+dw)),Math.max(1,Math.min(img.height-y,h+dh))];redraw()}))}
 pair.before(tools,frame);frame.append(left,pair,right)
}

function live8(a,editor,model,host){
 const split=el('div',undefined,'split8'),stage=el('div',undefined,'live8'),visual=el('div'),heading=el('strong','Layout ao vivo')
 host.before(split);visual.append(heading,stage);split.append(visual,host)
 function render(){
  stage.replaceChildren()
  if(model.isDisposed())return
  let data
  try{data=JSON.parse(model.getLineContent(1).slice('// RIP • layout '.length))}catch{}
  if(!Array.isArray(data)||!data.every(n=>n&&/^item\d+$/.test(n.id)&&[n.x,n.y,n.w,n.h].every(Number.isFinite))){stage.textContent='Revise o layout da primeira linha.';return}
  for(const n of data.slice(0,500)){
   const item=el('div',String(n.text),'piece8')
   if(n.kind==='Button')item.classList.add('action8')
   item.title=n.id+' • Arraste para reposicionar. Clique para ir ao evento.'
   const place=()=>Object.assign(item.style,{left:n.x/7.6+'%',top:n.y/4.4+'%',width:n.w/7.6+'%',height:n.h/4.4+'%'})
   place();stage.append(item)
   item.onpointerdown=e=>{
    const x=n.x,y=n.y,startX=e.clientX,startY=e.clientY,version=model.getVersionId(),old=n.id+'.SetBounds('+[x,y,n.w,n.h].join(', ')+');'
    item.setPointerCapture(e.pointerId)
    item.onpointermove=m=>{n.x=Math.max(0,Math.min(760-n.w,Math.round((x+(m.clientX-startX)*760/stage.clientWidth)/4)*4));n.y=Math.max(0,Math.min(440-n.h,Math.round((y+(m.clientY-startY)*440/stage.clientHeight)/4)*4));place()}
    item.onpointercancel=render
    item.onpointerup=()=>{
     item.onpointermove=null
     if(version!==model.getVersionId())return render()
     if(n.x===x&&n.y===y){
      const pos=model.findMatches('void Ao_'+n.id+'(',false,false,true,null,false,1)[0]?.range
      if(pos){editor.setPosition(pos.getStartPosition());editor.revealLineInCenter(pos.startLineNumber);editor.focus()}
      return
     }
     const hits=model.findMatches(old,false,false,true,null,false,2)
     if(hits.length!==1){status('Posição alterada manualmente. Confira SetBounds.');return render()}
     editor.pushUndoStop();editor.executeEdits('layout',[{range:new RIPMonaco.Range(1,1,1,model.getLineMaxColumn(1)),text:'// RIP • layout '+JSON.stringify(data)},{range:hits[0].range,text:n.id+'.SetBounds('+[n.x,n.y,n.w,n.h].join(', ')+');'}]);editor.pushUndoStop()
     trace7(current,a,'Mover componente','ajuste de posição','Tela.cs','editor_edit')
    }
   }
  }
 }
 render();model.onDidChangeContent(render)
}
function compare8(original,edited){
 const box=el('div',undefined,'compare8'),a=original.split('\n'),z=edited.split('\n')
 for(const [t,rows] of [['Original salvo',a],['Em edição',z]]){
  const col=el('div'),pre=el('pre')
  for(let i=0;i<Math.min(2000,Math.max(a.length,z.length));i++){
   const line=el('div',(i+1)+'   '+(rows[i]||'').slice(0,600));if(a[i]!==z[i])line.className='diff8';pre.append(line)
  }
  col.append(el('h3',t),pre);box.append(col)
 }
 for(const x of box.querySelectorAll('pre'))x.onscroll=()=>{for(const y of box.querySelectorAll('pre'))if(y!==x)y.scrollTop=x.scrollTop}
 popup('Comparar por linha • até 2.000 linhas',box)
}
function previewIcons8(stamp){
 const panel=el('div',undefined,'icons8');panel.append(el('strong','Prévia de tamanhos'))
 for(const size of [16,24,32,48,64,128,256]){
  const c=el('canvas');c.width=c.height=size
  const r=bar(el('small',size+' px'),c);panel.append(r)
 }
 function update(){for(const c of panel.querySelectorAll('canvas')){const g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);g.drawImage(stamp,0,0,c.width,c.height)}}
 return {panel,update}
}

const how=b('Como funciona?',guide);how.className='guide';how.prepend(glyph('M5 4H19V20H5ZM8 9H16M8 13H16M8 17H13'));top.insertBefore(how,controls)
function tabs(v){
 const host=$('tabs');host.replaceChildren()
 for(const [key,name] of Object.entries(names8)){
 const x=b(name,()=>show(key));x.prepend(glyph(paths[key]));x.dataset.view=key
 if(key===v||key==='replicar'&&v==='melhorias'){x.className='on';x.setAttribute('aria-current','page')}
 host.append(x)
 }
 search8(host)
}
function start(){
 const pane=el('section',undefined,'hub5'),head=el('div',undefined,'hubHead'),intro=el('div')
 intro.append(el('small','RIP STUDIO    /    PAINEL'),el('h1','Seus projetos'),el('p','Abra uma pasta para continuar ou escolha uma mesa na barra superior.'))
 const btn=b('Abrir pasta',async()=>{const a=await call('open');if(a){projects.replicar=a;register(a);show('replicar')}})
 btn.className='accent';btn.prepend(glyph(icons.clone));head.append(intro,bar(btn,b('Importar do GitHub',()=>show('github'))))
 const list=el('section',undefined,'recent5'),title=bar(el('h2','Atividade recente'),b('Ver histórico',()=>show('history')))
 list.append(title)
 const entries=el('div');list.append(entries)
 const entry=(name,sub,tag,cb)=>{
 let row=b('',cb);row.className='entry5';row.append(glyph(tag==='Mod'?paths.programar:tag==='Extensão'?icons.clone:paths.foto),el('strong',name),el('span',sub),el('small',tag),el('span','›'));entries.append(row)}
 const studies=async()=>{
  let cs=null;try{cs=await call('casos7')}catch(e){}
  if(!cs)return cases.forEach(([name,sub],i)=>entry(name,sub,['Estudo','Extensão','Mod'][i],()=>show('history')))
  for(const c of cs){
   const pct=Math.round(100*c.feitos/c.passos.length),row=el('div',undefined,'caso5row')
   const main=b('',()=>{casoFoco=c.id;show('history')});main.className='entry5 caso5'
   const nome=el('div',undefined,'caso5nome');nome.append(el('strong',c.nome),el('span','→ '+c.destino+' • '+c.feitos+'/'+c.passos.length+' passos'))
   const barra=el('div',undefined,'caso5barra');const fill=el('i');fill.style.width=pct+'%';barra.append(fill)
   const prog=el('div',undefined,'caso5prog');prog.append(barra,el('span',pct+'%'))
   const gh=c.passos.find(s=>/GitHub/.test(s.titulo)),ghIco=glyph('M12 2a10 10 0 0 0-3 19.5c.5 0 .7-.2.7-.5v-1.7c-2.8.6-3.4-1.3-3.4-1.3-.4-1.2-1.1-1.5-1.1-1.5-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.4 1.1 3 .8.1-.6.4-1.1.6-1.3-2.2-.3-4.6-1.1-4.6-5 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.7 0 0 .8-.3 2.8 1a9.6 9.6 0 0 1 5 0c1.9-1.3 2.7-1 2.7-1 .6 1.4.2 2.4.1 2.7.6.7 1 1.6 1 2.7 0 3.9-2.4 4.7-4.6 5 .4.3.7.9.7 1.9V21c0 .3.2.6.7.5A10 10 0 0 0 12 2z');ghIco.classList.add('caso5gh');if(gh&&gh.estado==='ok')ghIco.classList.add('ok')
   const lang=el('small',c.linguagem||'',"caso5lang l"+String(c.linguagem||'').replace(/[^a-z]/gi,''))
   main.append(glyph(c.tag==='Mod'?paths.programar:'M3 6H10L12 8H21V19H3Z'),nome,prog,lang,ghIco,el('small',c.completo?'Concluído':c.tag,'caso5tag'))
   const pasta=b('Abrir pasta',()=>call('abrirCaso7',{key:c.final.key}));pasta.className='caso5pasta';pasta.prepend(glyph('M3 6H10L12 8H21V19H3Z'));pasta.title=c.final.rotulo+'\n'+c.final.caminho
   row.append(main,pasta);entries.append(row)
  }
 }
 call('history').then(rows=>{
 const roots=new Set()
 for(const item of rows){if(roots.has(item.root)||roots.size>=4)continue;roots.add(item.root)
 const row=el('div',undefined,'entry8'),open=b('',async()=>{const a=await call('resume',{root:item.root});if(a){projects.replicar=a;register(a);show('replicar')}})
 open.append(el('strong',item.root.split(/[\\/]/).pop()),el('small',item.op))
 open.title=item.root
 const progress=el('progress'),lang=el('span','…')
 row.append(open,progress,lang,b('Abrir pasta',()=>call('revealRoot',{root:item.root})));entries.append(row)
 call('meta8',{root:item.root}).then(x=>{if(!x)return;lang.textContent=x.lang;progress.max=3;progress.value=x.count;progress.title=x.count+'/3 verificações • pasta, fontes, executável';open.append(el('small',progress.title+(x.git?' • Git':''))) }).catch(()=>lang.textContent='—')}
 studies()
 }).catch(studies)
 const stats=LG.summary(learningGraph),strip=el('div',undefined,'quick5')
 for(let [name,desc,fn] of [['Conhecimento',stats.nodes+' nós  ·  '+stats.edges+' conexões',()=>{const host=el('section');graph(host);popup('Grafo de conhecimento',host)}],['Observação','Como registrar um programa',()=>{const d=el('section');d.append(el('p','Escolha a janela, revise o que foi observado e confira as hipóteses antes da réplica.'),b('Abrir observação',()=>{d.parentNode.close();show('novaobs')}));popup('Observação',d)}],['Assistente','Eventos e sugestões da sessão',asidePopup]]){
 let item=b('',fn);item.append(el('strong',name+'  ↗'),el('span',desc));strip.append(item)}
 pane.append(head,list,strip)
 const more=el('details',undefined,'examples5');more.append(el('summary','Exemplos e tutoriais'),...Array.from(W.children));pane.append(more)
 W.replaceChildren(pane)
}


function graph(host){
 const nodes=learningGraph.nodes,edges=learningGraph.edges
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
 const projects=nodes.filter(n=>n.type==='projeto').slice(-12)
 svg.setAttribute('viewBox','0 0 760 '+(projects.length*62+20));svg.style.width='100%'
 function part(tag,attrs,text){const e=document.createElementNS(svg.namespaceURI,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(text)e.textContent=text;svg.append(e)}
 projects.forEach((n,i)=>{
 const y=40+62*i,links=edges.filter(e=>e.from===n.id||e.to===n.id).map(e=>nodes.find(a=>a.id===(e.from===n.id?e.to:e.from))).filter(Boolean)
 let label=links.find(a=>a.type==='curso')?.label||links.length+' vínculos'
 part('path',{d:'M30 40V'+y+'H390',stroke:'#339591',fill:'none','stroke-width':2})
 for(const [x,txt] of [[58,n.label],[390,label]]){part('rect',{x,y:y-21,width:310,height:42,rx:10,fill:'#143545',stroke:'#34848b'});part('text',{x:x+13,y:y+5,fill:'#dbf8fd','font-size':14},txt.slice(0,40))}
 part('circle',{cx:30,cy:y,r:6,fill:'#50dfbd'})
 })
 host.append(svg)
}

let lessonSession=null
let doc,editor,dirty=false,dispose=()=>{},projects={},current='',prev=show
function register(a,kind='project_open'){if(!a)return;learn({kind,projectId:'mesa'+LG.hash(a.root),projectLabel:a.root.split(/[\\/]/).pop(),file:doc?.name||a.list[0]||'projeto'})}
let casoFoco=''
const icPasta='M3 6H10L12 8H21V19H3Z',icCopiar='M9 9h11v11H9zM5 15H4V4h11v1',icPlay='M7 4L19 12L7 20Z',icDoc='M6 3H14L19 8V21H6ZM14 3V8H19'
function link7(txt,d,fn,titulo){const x=b(txt,fn);x.className='link7';x.prepend(glyph(d));if(titulo)x.title=titulo;return x}
function limpo(e){return String(e&&e.message||e).replace(/^Error invoking remote method '[^']+': (Error: )?/,'')}
/* cada projeto tem o próprio registro: dá para trocar de aba e voltar sem perder nada, e rodar até 3 juntos */
const corridas={},marcados7=new Set()
const logDe=id=>document.querySelector('#caso-'+id+' .caso7log')
if(window.Oficina&&Oficina.casoLog)Oficina.casoLog((t,id)=>{const c=corridas[id]=corridas[id]||{texto:''};c.texto=(c.texto+t).slice(-200000);const o=logDe(id);if(o){o.hidden=false;o.textContent=c.texto;o.scrollTop=o.scrollHeight}})
async function trocarCaso(id){const v=document.getElementById('caso-'+id);if(!v)return;const c=(await call('casos7')).find(x=>x.id===id),w=document.getElementById('caso-'+id);if(c&&w)w.replaceWith(cardCaso(c));barra7()}
async function correr7(id,senha){
 if(corridas[id]?.rodando)return
 const r=corridas[id]={texto:'',rodando:true};trocarBotao7(id);const o=logDe(id);if(o){o.hidden=false;o.textContent=''}barra7()
 try{if(await call('continuarCaso7',{id,senha})===null)r.texto+='Cancelado.\n'}catch(e){r.texto+='\n✖ '+limpo(e)+'\n'}
 r.rodando=false;await trocarCaso(id).catch(()=>{});barra7()
}
function trocarBotao7(id){const x=document.querySelector('#caso-'+id+' .go7');if(x){const r=!!corridas[id]?.rodando;x.disabled=r;if(r)x.lastChild.textContent='Rodando…'}}
function barra7(){const x=document.querySelector('.juntos7');if(!x)return;const l=[...marcados7].filter(i=>!corridas[i]?.rodando),n=Object.values(corridas).filter(c=>c.rodando).length;x.querySelector('button').disabled=!l.length;x.querySelector('button').textContent=l.length>1?'Continuar '+l.length+' ao mesmo tempo':'Continuar o marcado';x.querySelector('span').textContent=(n?n+' rodando agora. ':'')+'Marque até 3 projetos. O RIP roda no máximo 3 trabalhos pesados juntos.'}
async function casosPanel(host){
 let cs=[];try{cs=await call('casos7')}catch(e){host.append(el('p','Não foi possível conferir os clones: '+limpo(e)));return}
 const junto=bar(b('',async()=>{const ids=[...marcados7].filter(i=>!corridas[i]?.rodando).slice(0,3);try{const senha=await call('confirmarCasos7',{ids});if(senha)for(const i of ids)correr7(i,senha)}catch(e){status(limpo(e))}}),el('span',''));junto.classList.add('juntos7');junto.firstChild.className='accent';host.append(junto)
 if(!marcados7.size)for(const c of cs)if(!c.completo)marcados7.add(c.id)
 for(const c of cs)host.append(cardCaso(c))
 barra7()
 if(casoFoco){const f=casoFoco;setTimeout(()=>document.getElementById('caso-'+f)?.scrollIntoView({block:'start'}),50)}
 casoFoco=''
 host.append(el('h2','Projetos abertos','caso7sub'))
}
function cardCaso(c){
  const card=el('section',undefined,'recent5 caso7');card.id='caso-'+c.id
  const head=el('div',undefined,'caso7head'),tit=el('div')
  tit.append(el('small',c.tag.toUpperCase()),el('h2',c.nome+'  →  '+c.destino))
  const chip=el('span',c.feitos+' de '+c.passos.length+' passos'+(c.completo?' · concluído':''),'chip7 '+(c.completo?'ok':'pendente'))
  const saida=el('pre',corridas[c.id]?.texto||'','caso7log');saida.hidden=!saida.textContent;setTimeout(()=>{saida.scrollTop=saida.scrollHeight})
  const marca=el('input'),rot=el('label',undefined,'marca7');marca.type='checkbox';marca.checked=marcados7.has(c.id);marca.onchange=()=>{marca.checked?marcados7.add(c.id):marcados7.delete(c.id);barra7()};rot.title='Incluir em Continuar ao mesmo tempo';rot.append(marca,'Rodar junto')
  const go=b(c.completo?'Conferir de novo':'Continuar até terminar',()=>correr7(c.id))
  go.className='accent go7';go.prepend(glyph(icPlay));if(corridas[c.id]?.rodando){go.disabled=true;go.lastChild.textContent='Rodando…'}
  head.append(tit,chip,rot,go)
  card.append(head,el('p',c.resumo,'caso7resumo'))
  const lista=el('div',undefined,'caso7passos')
  c.passos.forEach((s,i)=>{
   const row=el('div',undefined,'passo7 '+s.estado),num=el('span',s.estado==='ok'?'✓':s.estado==='falha'?'!':String(i+1),'num7')
   const txt=el('div');txt.append(el('strong',s.titulo),el('span',s.detalhe))
   if(s.caminho)txt.append(el('code',s.caminho))
   const acts=el('div',undefined,'acts7')
   if(s.abrir)acts.append(link7('Abrir pasta',icPasta,()=>call('abrirCaso7',{key:s.abrir})))
   if(s.caminho)acts.append(link7('Copiar',icCopiar,()=>navigator.clipboard.writeText(s.caminho)))
   if(s.decisao&&!s.decisao.pode){
    const sim=b('Sim, subir',async()=>{corridas[c.id]={texto:''};saida.hidden=false;saida.textContent='';try{const r=await call('decidirCaso7',{id:c.id,resp:'sim'});if(r&&r.ok)await trocarCaso(c.id);else if(r)saida.textContent+='\n✖ O envio falhou. Use o GitHub Desktop (botão abaixo).\n'}catch(e){saida.textContent+='\n✖ '+limpo(e)}})
    sim.className='accent'
    acts.append(sim,link7('Não','M6 6L18 18M18 6L6 18',async()=>{await call('decidirCaso7',{id:c.id,resp:'nao'});await trocarCaso(c.id)}),link7('GitHub Desktop','M6 3v13m0 0a3 3 0 1 0 .01 0M18 8a3 3 0 1 0-.01 0M18 8v2q0 4-6 4t-6 3',()=>call('githubDesktop7',{id:c.id})))
   }
   row.append(num,txt,acts);lista.append(row)
  })
  card.append(lista,saida)
  card.append(el('h3','Pastas','caso7sub'))
  const pl=el('div',undefined,'caso7pastas')
  for(const f of c.pastas){
   const row=el('div',undefined,'pasta7'+(f.original?' original':'')+(f.existe?'':' falta'))
   const ic=glyph(icPasta),t=el('div');t.append(el('strong',f.rotulo),el('code',f.caminho+(f.existe?'':'   — ainda não existe')))
   const acts=el('div',undefined,'acts7');acts.append(link7('Abrir',icPasta,()=>call('abrirCaso7',{key:f.key})),link7('Copiar',icCopiar,()=>navigator.clipboard.writeText(f.caminho)))
   row.append(ic,t,acts);pl.append(row)
  }
  card.append(pl)
  const doc=el('pre',undefined,'caso7doc');doc.hidden=true
  const rodape=el('div',undefined,'acts7');rodape.append(link7('Documento do RIP',icDoc,async()=>{doc.hidden=!doc.hidden;if(!doc.textContent)doc.textContent=await call('doc',{i:c.doc})}))
  card.append(rodape,doc)
  return card
}
async function historyPanel(host){
 host.append(el('h2','Histórico de projetos'),el('p','Estudos anteriores • selecione uma origem para consultar a documentação.'))
 await casosPanel(host)
 const entries=await call('history')
 for(let a of entries.slice(0,25))host.append(bar(el('span',new Date(a.at).toLocaleString()+' • '+a.op),el('code',a.root),b('Abrir pasta',()=>call('revealRoot',{root:a.root})),b('Copiar caminho',()=>navigator.clipboard.writeText(a.root))))
}
window.addEventListener('keydown',ev=>{if(editor&&ev.ctrlKey&&ev.key.toLowerCase()==='s'){ev.preventDefault();ev.stopImmediatePropagation();W.querySelector('.edgrid button[data-save]')?.click()}},true)
const ok=()=>!dirty||confirm('Descartar as alterações não salvas?')
window.addEventListener('beforeunload',e=>{if((dirty||photoDraft)&&!confirm('Fechar sem salvar?')){e.preventDefault();e.returnValue=false}})
/* telas ainda desenhadas com dados inventados: dizer isso na própria tela */
const EXEMPLO={novaobs:'Exemplo: a janela, a ficha e o programa Pinta abaixo são fictícios. Funcionam de verdade os quatro botões do quadro Mimetismo.',perguntas:'Exemplo: perguntas fictícias sobre o programa Pinta, só para mostrar como será. As respostas ainda não são guardadas.',ajuda:'Exemplo de tela explicada, com dados fictícios do programa Pinta.'}
const rodape0=$('status').innerHTML
show=function(v){
 if(!ok())return
 $('status').innerHTML=rodape0;rodapeDoGrafo()
 dispose();dispose=()=>{};dirty=false;doc=null;editor=null;current=v
 if(v==='acervo'){prev('home');W.replaceChildren();document.title='RIP Studio • Biblioteca';$('viewname').textContent='Biblioteca';window.RIP_VIEW=v;collection8().catch(e=>status(e.message))}
 else if(v==='ajustes'||v==='melhorar'){prev('home');W.replaceChildren();window.RIP_VIEW=v;RIPMesasView(v,W,{learn,LG,glyph,show})}
 else if(desks[v]){
 prev('home');W.replaceChildren();document.title='RIP Studio • '+desks[v];$('viewname').textContent=desks[v];window.RIP_VIEW=v
 W.append(el('h1',desks[v]));if(v==='foto')photo();else if(v==='logo')logo();else workspace(v)
 }else prev(v)
 tabs(v);decorate();W.scrollTop=0;document.body.dataset.page=v
 if(!desks[v]){const t=document.querySelector('#nav [data-view="'+v+'"]')?.title;if(t){document.title='RIP Studio • '+t;$('viewname').textContent=t}}
 if(EXEMPLO[v])W.prepend(el('p',EXEMPLO[v],'exemplo11'))
 if(v==='melhorias')document.title='RIP Studio • Programa existente • Melhorias'
 if(v==='lessons'){$('viewname').textContent='Modo aula';classRoom(lessonSession).catch(e=>status(e.message));lessonSession=null}
 if(v==='melhorias'){$('viewname').textContent='Programa existente • Melhorias';W.prepend(b('Voltar ao programa existente',()=>show('replicar')))}
 if(v==='home')start()
 if(names8[v]){$('viewname').textContent=names8[v];document.title='RIP Studio • '+names8[v]}
 if(v==='ferramentas')W.prepend(bar(b('Bancada de estresse',()=>show('benchmark')),b('n8n',n8nPanel),b('Biblioteca',()=>show('acervo')),b('Salvar projeto',()=>$('save').click()),b('Abrir projeto',()=>$('load').click())))
 if(v==='lessons')W.prepend(bar(b('Laboratório · Jogos e terminal',()=>RIPLab.open()),b('Estudar projeto',()=>W.querySelector('.class7')?.scrollIntoView()),b('Cursos anteriores',()=>{const d=W.querySelector('details:not(.tree details)');if(d){d.open=true;d.scrollIntoView()}})))

 if(['history','learning-graph'].includes(v)){let panel=el('section',undefined,'archive');if(v==='home')W.firstChild.after(panel);else W.prepend(panel);if(v==='learning-graph')graph(panel);else historyPanel(panel).catch(e=>status(e.message))}
 if(v==='novaobs')mimic9()
 if(['flow','n8n'].includes(v)){
  const actions=bar(b('Hub n8n',n8nPanel),b('Receitas n8n',recipes9))
  if(v==='n8n'&&typeof n8nRaw!=='undefined'&&n8nRaw&&N.convert(n8nRaw).supported)actions.append(b('Guardar receita',saveRecipe9))
  W.prepend(actions)
 }
 if(v==='clone')W.prepend(bar(b('Editar projeto',()=>show('programar')),b('Criar réplica',()=>show('replicar'))))
}
function trace7(v,a,action,outcome='observado',file=doc?.name,kind='evidence'){
 const origin=a?.root||v
 learn({kind,projectId:'mesa'+LG.hash(origin),projectLabel:origin.split(/[\\/]/).pop(),courseId:'task'+LG.hash(action),courseLabel:action,source:v,outcome,file,evidence:[action,outcome,file||v].join('|')})
}
function parse7(source){
 const items=[],controls=new Map()
 const rows=source.split('\n')
 for(const [i,line] of rows.entries()){
  if(line.length>18000)continue
  const cs=line.match(/(\w+)\.Text\s*=\s*("(?:\\.|[^"\\])*")\s*;/)
  if(cs){
   const n={label:cs[1],line:i+1,event:'Texto',effect:'Propriedade Text'}
   try{n.label=JSON.parse(cs[2])||cs[1]}catch{}
   controls.set(cs[1],n);items.push(n)
  }
  const ev=line.match(/(\w+)\.(Click|TextChanged|CheckedChanged)\s*\+=\s*(\w+)/)
  if(ev&&controls.has(ev[1]))Object.assign(controls.get(ev[1]),{event:ev[2],effect:ev[3],jump:i+1})
  for(const m of line.matchAll(/<(button|a|label|h[1-5]|summary|option)\b([^>]*)>([^<]{1,160})<\/\1>/gi)){
   items.push({label:m[3],line:i+1,event:m[1],effect:m[2].match(/(?:onclick|href)=["']([^"']+)/i)?.[1]||'Marcação HTML',start:m.index+m[0].indexOf('>')+1})
  }
  const fn=line.match(/^\s*(?:export\s+)?(?:public |private |static |async )*(?:function|def|void|func|fn|class)\s+([\w$]+)/)
  if(fn)items.push({label:fn[1],event:'Definição',effect:'Ver implementação',line:i+1})
  const handler=line.match(/(?:getElementById\(|\$\()\s*['"]([^'"]+)['"]\)\.(on\w+)\s*=\s*(.*)/)
  if(handler)items.push({label:handler[1],line:i+1,event:handler[2],effect:handler[3].slice(0,80)})
  if(items.length>=500)break
 }
 for(const n of controls.values())n.jump=items.find(x=>x.event==='Definição'&&x.label===n.effect)?.line||n.jump
 return items
}
function deck7(v,a,api){
 const row=bar(),drawer=el('section',undefined,'drawer7'),body=el('div',undefined,'drawerbody7')
 let active='',scale=1,request=0
 row.classList.add('desk7')
 function close(){
  exit.hidden=true;request++;active='';drawer.hidden=true;api.leave?.();body.replaceChildren()
  for(const x of row.children)x.classList.remove('accent')
 }
 drawer.hidden=true;drawer.append(body);W.prepend(row);W.append(drawer)
 const exit=b('⌄ Recolher',close);exit.hidden=true
 function showTab(mode){
  if(active===mode){close();exit.hidden=true;return}
  close();const seq=++request
  active=mode;trace7(v,a,'Mesa • '+mode)
  if(mode==='Código'&&api.code){api.code();close();exit.hidden=true;return}
  if(mode==='Visual'&&api.visual){api.visual();close();exit.hidden=true;return}
  W.scrollTop=0;drawer.hidden=false;exit.hidden=false
  for(const x of row.children)x.classList.toggle('accent',x.textContent===mode)
  const list=api.items(),header=bar(el('h2',mode),el('span',api.name())),content=el('div',undefined,'content7')
  body.append(header,content)
  if(mode==='Código'){api.edit(content);return}
  if(mode==='Sugestões'){api.suggest(content,()=>seq===request);return}
  if(!list.length){content.append(el('p',v==='foto'?'Carregue uma foto e clique em Analisar ou desenhe uma área.':'Abra um arquivo com controles ou funções reconhecíveis.'));return}
  if(mode==='Visual'){
   const stage=el('div',undefined,'htmlmock7');content.append(el('p','Controles HTML de texto simples. Selecione um rótulo para alterá-lo no código.'),stage)
   for(const n of list.filter(x=>x.start!=null)){
    stage.append(b(n.label,()=>{
     const input=el('input');input.value=n.label
     const form=bar(el('small','Linha '+n.line),input,b('Aplicar ao editor',()=>{
      const text=input.value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
      editor.executeEdits('rip',[{range:new RIPMonaco.Range(n.line,n.start+1,n.line,n.start+n.label.length+1),text}]);trace7(v,a,'Rótulo visual','alterado');exit.click();editor.revealLineInCenter(n.line)
     }))
     content.querySelector('.mrow')?.remove();content.prepend(form)
    }))
   }
   if(!stage.children.length)stage.append(el('p','Sem rótulos HTML editáveis. Para janelas C# do RIP abra Tela.cs e use Modo desenho.'))
   return
  }
  const chart=el('div',undefined,'chart7'),filter=el('input'),pct=el('strong'),num=el('span')
  function zoom(k){scale=Math.min(2,Math.max(.5,k));chart.style.zoom=scale;pct.textContent=Math.round(scale*100)+'%'}
  filter.placeholder='Filtrar componente ou ação'
  header.append(filter,b('−',()=>zoom(scale-.1)),pct,b('+',()=>zoom(scale+.1)),num);zoom(scale)
  content.classList.add('dots7');content.append(chart)
  content.onwheel=e=>{if(e.ctrlKey){e.preventDefault();zoom(scale-e.deltaY/900)}}
  function draw(){
   chart.replaceChildren()
   const found=list.filter(n=>[n.label,n.event,n.effect].join(' ').toLowerCase().includes(filter.value.toLowerCase()))
   num.textContent=found.length+' vínculos mapeados'
   for(const n of found){
    const r=el('div',undefined,'lane7')
    for(const [j,t] of [n.label,n.event,n.effect].entries()){
     const node=b('',()=>{exit.click();api.goto(n,j);trace7(v,a,'Percorrer fluxo','aberto',api.name(),'flow_edit')})
     node.append(el('small',j===0?(n.line?'LINHA '+n.line:'ÁREA '+(n.i+1)):j===1?'VÍNCULO':'DESTINO'),el('strong',String(t)))
     if(j)r.append(el('span','⟶'));r.append(node)
    }
    chart.append(r)
   }
  }
  filter.oninput=draw;draw()
 }
 for(const t of ['Visual','Código','Fluxograma','Sugestões'])row.append(b(t,()=>showTab(t)))
 tools8(v,api,row);row.append(exit)
 const cleanup=dispose
 dispose=()=>{close();cleanup()}
}
function suggest7(host,v,a,options){
 if(!options.length){host.append(el('p','Sem sugestão verificável para este conteúdo.'));return}
 const score=n=>learningGraph.events.filter(e=>e.nodes.includes('course:task'+LG.hash(n.rule))).reduce((s,e)=>s+(e.outcome==='aprovada'?1:e.outcome==='reprovada'?-1:0),0)
 options.sort((a,b)=>score(b)-score(a))
 function render(i){
  const n=options[i],card=el('div',undefined,'suggest7'),controls=bar()
  host.replaceChildren(card)
  card.append(el('small','PROPOSTA '+(i+1)+' / '+options.length),el('h2',n.rule),el('mark','➜ '+n.target),el('p',n.why),el('pre',n.before),el('strong','Versão proposta'),el('pre',n.after),controls)
  if(n.preview)card.prepend(n.preview())
  if(n.line&&editor){
   const snippet=el('pre',undefined,'source7')
   for(let k=Math.max(1,n.line-2);k<=Math.min(editor.getModel().getLineCount(),n.line+2);k++){
    snippet.append(el(k===n.line?'mark':'span',(k===n.line?'➜ ':'  ')+k+'   '+editor.getModel().getLineContent(k).slice(0,260)),el('br'))
   }
   card.prepend(snippet)
  }
  controls.append(b('Aprovar e aplicar',()=>{n.apply();trace7(v,a,n.rule,'aprovada');controls.replaceChildren(el('p','Aplicada. Confira o resultado antes de salvar ou gerar.'))}),b('Reprovar',()=>{
   trace7(v,a,n.rule,'reprovada');controls.replaceChildren(el('p','Reprovada. O conteúdo foi mantido.'))
   if(i+1<options.length)controls.append(b('Tentar de novo',()=>render(i+1)))
   else controls.append(el('span','Sem outra alternativa para este trecho.'))
  }))
 }
 render(0)
}
function sourceSuggestions7(v,a,host){
 const model=editor?.getModel();if(!model)return suggest7(host,v,a,[])
 const version=model.getVersionId(),options=[]
 const add=(line,after,rule,why)=>{
  const before=model.getLineContent(line);if(before===after||options.length>=48)return
  options.push({line,rule,why,before,after,target:doc.name+' • linha '+line,apply(){
   if(model!==editor.getModel()||model.getVersionId()!==version)throw Error('Código alterado. Reabra as sugestões.')
   editor.executeEdits('rip',[{range:new RIPMonaco.Range(line,1,line,model.getLineMaxColumn(line)),text:after}])
   editor.revealLineInCenter(line);editor.setSelection(new RIPMonaco.Range(line,1,line,after.length+1))
  }})
 }
 if(doc.name==='Tela.cs'&&model.getLineContent(1).startsWith('// RIP • layout ')){
  let items
  try{items=JSON.parse(model.getLineContent(1).slice('// RIP • layout '.length))}catch{}
  if(Array.isArray(items)&&items.length<=500&&items.every(n=>/^item\d+$/.test(n.id)&&typeof n.text==='string'&&[n.x,n.y,n.w,n.h].every(Number.isFinite))){
   for(const [idx,n] of items.entries()){
    if(n.kind!=='Button'||options.length>32)continue
    const before=n.id+'.SetBounds('+[n.x,n.y,n.w,n.h].join(', ')+');',line=model.findMatches(before,false,false,true,null,false,2)[0]?.range.startLineNumber
    if(!line)continue
    for(const [rule,why,next] of [
     ['Aumentar a área de clique','A altura de 44 px facilita a seleção do botão sem alterar o evento.',{...n,h:44}],
     ['Ajustar largura ao rótulo','O texto ganha margens laterais proporcionais sem alterar o ponto de início.',{...n,w:Math.max(92,Math.min(400,Math.ceil(n.text.length*9+40)))}],
     ['Alinhar à grade','Ajusta o canto à grade de 8 pixels.',{...n,x:Math.round(n.x/8)*8,y:Math.round(n.y/8)*8}]
    ]){
     if(rule.startsWith('Aumentar')&&n.h>=44)continue
     if(next.x+next.w>760||next.y+next.h>440||items.some(m=>m!==n&&next.x<m.x+m.w&&next.x+next.w>m.x&&next.y<m.y+m.h&&next.y+next.h>m.y))continue
     const after=n.id+'.SetBounds('+[next.x,next.y,next.w,next.h].join(', ')+');'
     if(before===after)continue
     const draft=items.slice();draft[idx]=next
     options.push({target:n.text+' • Tela.cs • L'+line,rule,why,before,after,preview(){
      const c=el('canvas');c.width=760;c.height=440;c.style.cssText='float:right;width:42%;margin-left:16px;border-radius:8px'
      const g=c.getContext('2d');g.fillStyle='#f0f5fa';g.fillRect(0,0,760,440);g.font='16px Segoe UI'
      for(const m of items){g.fillStyle=m.kind==='Button'?'#1669d5':'#e0e6ed';g.fillRect(m.x,m.y,m.w,m.h);g.fillStyle=m.kind==='Button'?'white':'black';g.fillText(m.text,m.x+8,m.y+21,m.w-14)}
      g.strokeStyle='#ed8d00';g.lineWidth=5;g.strokeRect(n.x-4,n.y-4,n.w+8,n.h+8);g.setLineDash([7,5]);g.strokeStyle='#009477';g.strokeRect(next.x,next.y,next.w,next.h);return c
     },apply(){
      if(model!==editor.getModel()||model.getVersionId()!==version)throw Error('Reabra as sugestões para o código atual.')
      const replace=(i,text)=>({range:new RIPMonaco.Range(i,1,i,model.getLineMaxColumn(i)),text})
      editor.pushUndoStop()
      editor.executeEdits('rip',[replace(1,'// RIP • layout '+JSON.stringify(draft)),replace(line,model.getLineContent(line).replace(before,after))])
      editor.pushUndoStop();a.design=null;editor.revealLineInCenter(line)
     }})
    }
   }
  }
 }

 for(let i=1;i<=Math.min(model.getLineCount(),10000)&&options.length<48;i++){
  const line=model.getLineContent(i);if(line.length>1000||!line.trim())continue
  if(/\s+$/.test(line))add(i,line.trimEnd(),'Limpar o final da linha','Remove espaços finais. Confira se o trecho pertence a uma cadeia de texto multilinha.')
  if(/^\t/.test(line))add(i,line.replace(/^\t+/g,t=>'    '.repeat(t.length)),'Recuo em espaços','Usa quatro espaços por tabulação. Confira a convenção do projeto.')
  if(/<button\b/i.test(line)&&!/\btype=/.test(line)&&/\.html?$/i.test(doc.name))add(i,line.replace(/<button\b/i,'<button type="button"'),'Evitar envio involuntário','Use em botões de ação que não devem enviar o formulário.')
  const fn=line.match(/^(\s*)(?:public |private |static |async |export )*(?:function|void|def|func|fn|class)\s+([\w$]+)/)
  if(fn&&/\.(?:cs|js|ts|cjs|mjs|py|go|rs)$/i.test(doc.name)){
   const prefix=fn[1]+(doc.name.endsWith('.py')?'# ':'// '),name=fn[2]
   if(i>1&&/^\s*(?:\/\/|#)/.test(model.getLineContent(i-1)))continue
   const what=name.startsWith('Ao_')?'Trata o evento de '+name.slice(3):name==='Main'?'Inicia a aplicação':line.includes('class ')?'Define a estrutura de '+name:'Rotina '+name
   add(i,prefix+what+'.\n'+line,'Documentar a entrada','Explica a finalidade do bloco no ponto de declaração.')
   if(i>1&&model.getLineContent(i-1).trim())add(i,'\n'+line,'Separar blocos','Uma linha em branco destaca o início desta definição sem mudar o nome.')
  }
 }
 suggest7(host,v,a,options)
}

function formCode(items,previous=''){
 const lines=['// RIP • layout '+JSON.stringify(items),'using System;','using System.Drawing;','using System.Windows.Forms;','','public class MinhaTela : Form','{','    // Os campos podem ser usados em qualquer evento desta janela.']
 for(const a of items)lines.push('    private readonly '+a.kind+' '+a.id+' = new '+a.kind+'();')
 lines.push('','    [STAThread]','    public static void Main()','    {','        Application.EnableVisualStyles();','        Application.Run(new MinhaTela());','    }','','    public MinhaTela()','    {','        Text = "Meu programa";','        ClientSize = new Size(760, 440);')
 for(const a of items){
  const id=a.id
  lines.push('','        // '+id+' • posição, tamanho e texto do componente.', '        '+id+'.SetBounds('+[a.x,a.y,a.w,a.h].join(', ')+');','        '+id+'.Text = '+JSON.stringify(a.text).replace(/[\u0085\u2028\u2029]/g,' ')+';','        '+id+'.'+(a.kind==='TextBox'?'TextChanged':'Click')+' += Ao_'+id+';','        Controls.Add('+id+');')
 }
 lines.push('    }')
 for(const a of items){
  const start='        // início '+a.id,end='        // fim '+a.id,part=previous.split(start+'\n')[1],body=part?.split('\n'+end+'\n')[0];if(part&&!part.includes('\n'+end+'\n'))throw Error('Revise o marcador de fim do evento '+a.id)
  lines.push('','    private void Ao_'+a.id+'(object sender, EventArgs e)','    {',start,body??'        // Escreva aqui o que deve acontecer com '+a.id+'.',end,'    }')
 }
 return lines.concat('}','').join('\n')
}
function designer(a,invoke){
 const modal=el('dialog',undefined,'design7'),surface=el('div',undefined,'surface7'),props=el('div',undefined,'props7'),choices=el('div',undefined,'choices7')
 let items=a.design||[],id=Math.max(a.high||0,...items.map(n=>+n.id.slice(4))),active=items[0],kind='Button'
 const types={Button:'Botão',Label:'Rótulo',TextBox:'Entrada',CheckBox:'Opção',RadioButton:'Alternativa',ComboBox:'Lista',GroupBox:'Grupo',ProgressBar:'Progresso',DateTimePicker:'Data',ListBox:'Itens',Panel:'Painel',TrackBar:'Controle'}
 for(const [k,t] of Object.entries(types))choices.append(b(t,()=>{kind=k;for(const c of choices.children)c.classList.toggle('accent',c.textContent===t)}))
 function clamp(n){n.w=Math.min(760,Math.max(28,n.w|0));n.h=Math.min(440,Math.max(18,n.h|0));n.x=Math.max(0,Math.min(760-n.w,n.x|0));n.y=Math.max(0,Math.min(440-n.h,n.y|0))}
 function draw(){
  surface.replaceChildren();props.replaceChildren()
  for(const n of items){
   const part=el('div',(n.kind==='CheckBox'?'☐ ':n.kind==='RadioButton'?'◯ ':'')+n.text,'part7 '+n.kind)
   part.classList.toggle('active7',n===active)
   function position(){Object.assign(part.style,{left:n.x+'px',top:n.y+'px',width:n.w+'px',height:n.h+'px'})}
   position();surface.append(part)
   part.onpointerdown=e=>{e.stopPropagation();active=n;const x=n.x-e.clientX,y=n.y-e.clientY;part.setPointerCapture(e.pointerId);part.onpointermove=m=>{n.x=x+m.clientX;n.y=y+m.clientY;clamp(n);position()};part.onlostpointercapture=draw}
  }
  if(!active)return
  props.append(el('strong',active.id))
  for(const [key,label] of Object.entries({text:'Texto',x:'X',y:'Y',w:'Largura',h:'Altura'})){
   const input=el('input');input.type=key==='text'?'text':'number';input.value=active[key];input.onchange=()=>{active[key]=input.value;clamp(active);draw()};props.append(el('label',label),input)
  }
  props.append(b('Excluir',()=>{items.splice(items.indexOf(active),1);active=items[0];draw()}))
 }
 surface.onpointerdown=e=>{if(e.target!==surface)return
 do{id++}while(items.some(n=>n.id==='item'+id))
 active={kind,id:'item'+id,x:e.offsetX,y:e.offsetY,w:140,h:34,text:types[kind]};clamp(active);items.push(active);draw()}
 async function generate(){
  if(!items.length)return status('Inclua um componente')
  const name='Tela.cs'
  let old
  if(!a.list.includes('Tela.cs')&&a.list.some(n=>/\.cs$/i.test(n))&&!(await ripConfirmar('Este projeto já contém C#. Tela.cs cria uma entrada Main. Confira se já existe outra antes de compilar. Continuar?')))return
  if(a.list.includes(name)){old=await invoke('read',{name});if(!old.text.startsWith('// RIP • layout ')||!(await ripConfirmar('Atualizar Tela.cs com backup? Serão mantidos os trechos entre início e fim dos eventos dos itens preservados.')))return}
  else {a.list=await invoke('new',{name});old=await invoke('read',{name})}
  const text=formCode(items,old.text.replace(/\r/g,''))
  await invoke('save',{name,before:old.before,text})
  a.last=name;a.design=items;trace7(current,a,'Desenho para C#',items.length+' controles',name,'flow_edit');modal.close();show(current)
 }
 modal.append(bar(el('h2','Desenho de janela'),el('span','Selecione uma peça e clique na tela.'),b('Voltar ao código',()=>modal.close()),b('Converter em código',generate)),bar(choices,surface,props))
 document.body.append(modal);modal.onclose=()=>{a.high=id;a.design=items;modal.remove()};modal.showModal();choices.firstChild.click();draw()
}

async function classRoom(session){
 const earlier=el('details'),shell=el('section',undefined,'class7'),nav=bar(),area=el('div',undefined,'study7'),report=el('p','Lendo projetos locais…')
 earlier.append(el('summary','Cursos e exercícios anteriores'),...Array.from(W.children));W.append(shell,earlier)
 const projects=el('select'),pages=el('select'),search=el('input'),tree=el('div',undefined,'tree'),middle=el('div'),detail=el('div',undefined,'detail7')
 search.placeholder='Buscar programa…'
 nav.append(el('h2','Aula visual'),b('Arquivos',()=>tree.classList.toggle('rx-open')),search,projects,b('Outra pasta',()=>open('').catch(fail)),pages)
 shell.append(nav,report,area);area.append(tree,middle,detail)
 let map,revision=0
 const all=await call('library7',{lesson:true})
 function options(){projects.replaceChildren(el('option','Escolha um programa…'));projects.firstChild.value='';projects.firstChild.disabled=true;projects.firstChild.selected=true;for(const s of all.filter(n=>n.toLowerCase().includes(search.value.toLowerCase())))projects.append(el('option',s))}
 options();search.oninput=options;search.onkeydown=e=>{if(e.key==='Enter'&&projects.options[1])open(projects.options[1].value).catch(fail)}
 projects.onchange=()=>open(projects.value).catch(fail);pages.onchange=()=>screen(pages.value).catch(fail)
 function fail(e){report.textContent=e.message}
 async function open(project,token){
  const rev=++revision;report.textContent='Indexando telas e símbolos…'
  const result=await call('study7',{project,session:token,lesson:true});if(rev!==revision)return;if(!result){report.textContent='Nenhum projeto aberto. Selecione uma pasta disponível.';return}
  map=result;area.hidden=false;shell.querySelector('.rx-gallery')?.remove();projects.value=project
  report.textContent=map.root+'  •  '+map.files.length+' fontes  /  '+map.screens.length+' documentos HTML  /  '+map.symbols.length+' símbolos indexados  /  '+map.skipped+' ignorados'+(map.limited?' • leitura parcial':'')
  pages.replaceChildren();tree.replaceChildren();middle.replaceChildren();detail.replaceChildren()
  const dirs=new Map([['',tree]])
  for(const file of [...map.files].sort((a,b)=>Number(b.includes('/'))-Number(a.includes('/')))){
   const parts=file.split('/'),last=parts.pop();let parent=tree,k=''
   for(const part of parts){k+='/'+part;if(!dirs.has(k)){const d=el('details');d.append(el('summary',part));parent.append(d);dirs.set(k,d)}parent=dirs.get(k)}
   const link=b(last,()=>screen(file));link.title=file;parent.append(link)
  }
  for(const file of map.screens)pages.append(el('option',file))
  if(!map.files.length){middle.textContent='Sem fontes compatíveis nesta pasta.';return}
  learn({kind:'project_open',projectId:'mesa'+LG.hash(map.root),projectLabel:map.root.split(/[\\/]/).pop(),file:map.files[0]})
  const first=lessonFile8;lessonFile8=null;await screen(map.files.includes(first)?first:map.files.includes('index.html')?'index.html':map.screens[0]||map.files[0])
 }
 async function screen(name){
  const rev=++revision,docs=await call('docs7',{id:map.id,name});if(rev!==revision)return
  pages.value=name;middle.replaceChildren();detail.replaceChildren()
  const src=docs[name],lines=Object.entries(docs).map(([file,s])=>[file,s.split(/\r?\n/)])
  for(const link of tree.querySelectorAll('button')){link.classList.toggle('accent',link.title===name);if(link.title===name){let a=link.parentElement;while(a!==tree){if(a.tagName==='DETAILS')a.open=true;a=a.parentElement}tree.scrollTop=link.offsetTop-tree.offsetTop-45}}
  function excerpt(title,file,line,snippet){
   const jump=b(file+'  ·  L'+line+'   ↗',()=>call('vscode7',{id:map.id,name:file,line}))
   jump.title='Abrir no VS Code';detail.append(el('small',title),jump,el('pre',snippet.slice(0,620)))
  }
  function locate(test){
   for(const [file,rows] of lines)for(let i=0;i<rows.length;i++){const row=rows[i];if(row.length>30000)continue
    if(test(row))return [file,i+1,row.trimEnd().endsWith(';')||row.trimEnd().endsWith('}')?row:rows.slice(i,i+3).join('\n')]}
  }
  if(!/\.html?$/i.test(name)){
   const symbols=map.symbols.filter(s=>s[0]===name),list=el('div',undefined,'tree')
   middle.append(el('h3',name),list)
   const focus=i=>{detail.replaceChildren();RIPLab.inspect({detail,info:{desc:name,tipo:'arquivo',tag:'fonte',fonte:{arquivo:name,linha:i+1,doMesmo:true},regras:[]},docs,map,name,cmd:()=>{},call})}
   const line=el('input');line.type='number';line.min=1;line.max=lines[0][1].length;line.value=1;line.title='Número da linha'
   list.append(line,b('Ir à linha',()=>focus(Math.max(0,Math.min(+line.max-1,Math.floor(+line.value)-1)))))
   for(const [,symbol] of symbols)list.append(b(symbol,()=>focus(Math.max(0,lines[0][1].findIndex(x=>x.includes(symbol))))))
   list.append(el('pre',src.slice(0,60000)));focus(0);return
  }
  if(aulaModo10==='vivo')return aulaViva10({middle,detail,map,name,docs,excerpt,voltar:()=>{aulaModo10='estatica';screen(name)}})
  const frame=el('iframe'),tools=bar(),select=el('select'),count=el('span')
  frame.setAttribute('sandbox','allow-same-origin');frame.title='Prévia estática sem execução dos scripts do projeto'
  middle.append(tools,frame,el('p','Prévia estática • clique em um elemento para estudar o código. Para ver animações e scripts funcionando, use “▶ Ao vivo”.'))
  const d=frame.contentDocument;if(!d)throw Error('Prévia indisponível')
  const tmpl=d.createElement('template'),targets=[],lineAt=[],tags='button|a|input|select|textarea|canvas|label|h[1-4]|summary'
  let line=1,last=0
  const marked=src.replace(new RegExp('<!--[\\s\\S]*?-->|<(script|style)\\b[^>]*>[\\s\\S]*?<\\/\\1\\s*>|<('+tags+')(?=[\\s>])','gi'),(raw,block,tag,index)=>{
    if(!tag)return block?.toLowerCase()==='style'?raw:''
    line+=(src.slice(last,index).match(/\n/g)||[]).length;last=index
    return raw+' data-rip7="'+(lineAt.push([line,index])-1)+'"'
  })
  tmpl.innerHTML=marked
  const fragment=tmpl.content
  for(const n of fragment.querySelectorAll('script,object,embed,iframe,link,base,meta,svg,math,template,audio,video,source,img,style')){if(n.tagName!=='STYLE')n.remove()}
  for(const n of fragment.querySelectorAll('*'))for(const attr of [...n.attributes])if(!/^(id|class|type|value|hidden|style|disabled|placeholder|title|aria-label|data-[\w-]+)$/i.test(attr.name)||/url\s*\(/i.test(attr.value)||attr.value==='password')n.removeAttribute(attr.name)
  const policy=d.createElement('meta');policy.httpEquiv='Content-Security-Policy';policy.content="default-src 'none';style-src 'unsafe-inline'";d.head.append(policy)
  const css=d.createElement('style');css.textContent=Object.entries(docs).filter(([n])=>n.endsWith('.css')).map(([,s])=>s).join('\n')+' body{margin:0} [data-rip7]{cursor:pointer!important} [data-rip7]:hover{outline:2px solid #60a5fa!important} [data-active7]{outline:3px solid #ffb22e!important;outline-offset:-3px!important}';d.head.append(css)
  d.body.append(fragment)
  for(const n of d.querySelectorAll('[data-rip7]'))if(lineAt[n.dataset.rip7]&&n.type!=='hidden')targets.push(n)
  const label=n=>(n.getAttribute('aria-label')||n.textContent.trim()||n.placeholder||n.id||n.tagName).slice(0,40)
  for(const [i,n] of targets.entries()){const opt=el('option',(i+1)+'  '+label(n));opt.value=i;select.append(opt)}
  let current=-1
  const audit=b('Testar controles',()=>{
   const panel=el('dialog'),rows=el('div')
   let visible=0,enabled=0,named=0
   for(const [i,n] of targets.entries()){
    const seen=!!n.getClientRects().length&&d.defaultView.getComputedStyle(n).visibility!=='hidden'
    const active=seen&&!n.matches(':disabled')
    const title=!!(n.textContent.trim()||n.placeholder||n.getAttribute('aria-label')||n.labels?.length)
    visible+=Number(seen);enabled+=Number(active);named+=Number(title)
    const item=b('L'+lineAt[n.dataset.rip7][0]+'  ·  '+label(n)+'  ·  '+(!seen?'oculto':active?'visível':'desativado')+(title?'':'  ·  conferir rótulo'),()=>{panel.close();focus(i)})
    item.style.cssText='display:block;width:100%;text-align:left;margin:5px 0';rows.append(item)
   }
   panel.style.cssText='width:min(600px,80vw);max-height:75vh;overflow:auto;color:#d6edf7;background:#102732;border:1px solid #449b99;border-radius:12px'
   panel.append(b('Fechar',()=>panel.close()),el('h2','Verificação da prévia'),el('p',visible+' visíveis  ·  '+enabled+' visíveis e habilitados  ·  '+named+' com texto ou rótulo entre '+targets.length+' elementos. Selecione uma linha para estudar o código. Sem executar scripts.'),rows)
   W.append(panel);panel.onclose=()=>panel.remove();panel.showModal()
  })
  tools.append(b('▶ Ao vivo (com animações)',()=>{aulaModo10='vivo';screen(name)}),audit);walkthrough9(frame,tools,targets,focus,label,name,lineAt)
  function focus(index){
   if(!targets.length){detail.textContent='Sem controles estáticos mapeados.';return}
   const n=targets[(index+targets.length)%targets.length];targets[current]?.style.removeProperty('outline');targets[current]?.removeAttribute('data-active7')
   current=targets.indexOf(n);select.value=current;count.textContent=(current+1)+' / '+targets.length
   if(n.dataset.a&&d.querySelector('#abas')&&d.getElementById('catalogo')){
    const a=n.dataset.a,full=['catalogo','manual','sim3d','imagem'].includes(a)
    for(const key of ['catalogo','manual','sim3d','imagem','esq','palco','lado']){const node=d.getElementById(key);if(node)node.hidden=key==='esq'?a!=='dobrar':['lado','palco'].includes(key)?full:a!==key}
   }
   n.setAttribute('data-active7','');n.style.setProperty('outline','3px solid #ffb22e','important');n.scrollIntoView?.({block:'nearest',inline:'nearest',container:'nearest'});middle.scrollLeft=0
   const [line,start]=lineAt[n.dataset.rip7],html=src.slice(start,start+300).split('>')[0]+'>'
   detail.replaceChildren(el('h3','➜  '+label(n)),el('p',name.split('/').join('  ›  ')+'  •  '+n.tagName.toLowerCase()))
   if(!n.getClientRects().length)detail.append(el('p','Este controle está oculto na simulação atual.'))
   excerpt('01   •   ELEMENTO',name,line,html)
   const id=n.id,tab=n.closest('#abas')&&n.dataset.a
   const event=tab?locate(r=>r.includes('#abas button')&&r.includes('onclick')):id?locate(r=>(r.includes('"'+id+'"')||r.includes("'"+id+"'"))&&/\.on(click|change|input)|addEventListener/.test(r)):null
   const inline=html.match(/\bon(?:click|change|input)=["']([^"']+)/i)
   if(event)excerpt('02   •   EVENTO ENCONTRADO',...event)
   else if(inline)excerpt('02   •   EVENTO LOCAL',name,line,inline[1])
   else detail.append(el('p','Sem evento direto identificado nos arquivos lidos.'))
   const fn=tab?'abrir':id==='btSalvar'&&event?.[2].includes('S.salvar()')?'salvar':(event?.[2].split('\n')[0].split(/onclick\s*=|onchange\s*=|oninput\s*=|addEventListener/).pop()||inline?.[1]||'').match(/(?:^|[.;{ ])([a-zA-Z_$][\w$]*)\s*\(/)?.[1]
   if(fn&&fn!=='function'){
    const def=locate(r=>r.includes('function '+fn+'(')||r.includes('function '+fn+' ('))
    if(def)excerpt('03   •   DEFINIÇÃO CANDIDATA',...def)
   }
   if(id==='btSalvar'&&event?.[2].includes('S.salvar()'))detail.append(el('p','O clique chama S.salvar(). A função grava o projeto como JSON no armazenamento local. Para alterar o tempo do aviso, troque 1500 por 3000 no setTimeout da linha '+event[1]+'.'))
   if(tab)detail.append(el('p','O clique lê data-a = “'+n.dataset.a+'” e passa esse valor a abrir. Observe as condições que ocultam ou mostram cada painel.'))
   const px=parseFloat(d.defaultView.getComputedStyle(n).fontSize)||14
   detail.scrollTop=0;const exps=experimentosEstaticos10(n,d.defaultView).map(([r,css])=>b(r,()=>{for(const [k,v] of Object.entries(css))n.style.setProperty(k,v,'important');status(r+' → '+Object.entries(css).map(([k,v])=>k+': '+v).join('; '))}))
   detail.append(el('small','EXPERIMENTE NA PRÉVIA (escolhidos para este '+n.tagName.toLowerCase()+')'),bar(...exps,b('Trocar com o próximo',()=>{const other=n.nextElementSibling;if(other?.hasAttribute('data-rip7'))n.before(other);else status('Sem vizinho direto para trocar')}),b('Restaurar',()=>screen(name))),el('p','Cada botão muda só a prévia. Para animações e scripts use “▶ Ao vivo”.'),el('code','code --goto "'+map.root+'\\'+name+':'+line+'"'))
   learn({kind:'evidence',projectId:'mesa'+LG.hash(map.root),projectLabel:map.root.split(/[\\/]/).pop(),file:name,evidence:'L'+line+' '+label(n),topic:'aula visual'})
  }
  select.onchange=()=>focus(+select.value)
  let zoom=.665
  const setZoom=k=>{zoom=Math.min(2,Math.max(.35,k));frame.style.zoom=zoom}
  tools.append(b('‹',()=>focus(current-1)),select,b('›',()=>focus(current+1)),count,b('−',()=>setZoom(zoom-.1)),b('+',()=>setZoom(zoom+.1)),b('Foco',()=>{const n=targets[current];if(n)n.style.filter=n.style.filter?'':'drop-shadow(0 0 6px orange)'}))
  d.addEventListener('click',e=>{e.preventDefault();const n=e.target.closest('[data-rip7]');if(targets.includes(n))focus(targets.indexOf(n))},true)
  focus(0)
 }
 if(session)await open('',session)
 else{
  report.textContent='Escolha um projeto de confiança para carregar a prévia. O primeiro clique explica o código e o segundo usa o controle.'
  const gallery=el('section',undefined,'rx-gallery')
  function cards(){
   gallery.replaceChildren()
   for(const item of all.filter(n=>n.toLowerCase().includes(search.value.toLowerCase()))){
    const card=b('',()=>open(item).catch(fail)),[kind,...rest]=item.split(' · ')
    card.append(el('small',kind),el('strong',rest.join(' · ')||kind),el('span','Estudar →'))
    gallery.append(card)
   }
  }
  area.after(gallery);area.hidden=true;cards();search.addEventListener('input',cards)
 }
}


function cainPanel(desk,session){
 const host=el('section',undefined,'mimic9'),head=el('h3','CAIN R19 — Laboratorio local · patch 0.2.0-alpha.10.cain.r24.1'),desc=el('p',desk==='software'?'Crie uma regra booleana com tres entradas pelos exemplos (0, 1 ou ?). A ordem das linhas e 000, 100, 010, 110, 001, 101, 011, 111.':'Explore formas geometricas originais com contraste e leitura reduzida medidos. Nada modifica seu icone atual.'),result=el('div'),form=bar(),notes=el('p');let serial=0;
 host.dataset.cainDesk=desk;host.append(head,desc,form,notes,result);
 const labels=['Entrada A','Entrada B','Entrada C'].map(x=>{const f=el('input');f.value=x;f.maxLength=45;f.setAttribute('aria-label',x);return f});
 const table=el('input');table.value='00000001';table.maxLength=8;table.setAttribute('aria-label','Oito resultados 0 1 ou ?');
 const palette=el('select');palette.setAttribute('aria-label','Paleta original');for(const p of ['oceano','terra','noite']){const op=el('option',p);op.value=p;palette.append(op)}
 const auth=el('input');auth.type='checkbox';auth.setAttribute('aria-label','Confirmar desenho original');
 if(desk==='software')form.append(...labels,table);else{const l=el('label','Somente desenho original ');l.append(auth);form.append(palette,l)}
 function invalidate(){serial++;result.replaceChildren();notes.textContent='Parametros alterados. Gere novo pedido.'}
 for(const f of desk==='software'?[...labels,table]:[palette,auth])f.addEventListener('change',invalidate);
 function render(r,requestScope,ticket){
  if(ticket!==serial||!host.isConnected||requestScope!==session())return;
  result.replaceChildren();notes.textContent=r.status+' — '+(r.reason||'')+' | CAIN: '+(r.method||r.cainStatus||'')+' | custo: '+r.used;
  if(r.status!=='validado-tecnicamente')return;
  result.append(el('p','Motor RIP: '+r.proof.rows.length+'/8 linhas; recibo '+r.receipt.slice(0,16)+'. '+r.baseline.claim));
  async function vote(accept,candidateId){
   if(ticket!==serial||requestScope!==session()||!host.isConnected)return;
   const controls=result.querySelectorAll('button');controls.forEach(x=>x.disabled=true);
   try{const f=await call('cainFeedback',{session:requestScope,desk,id:r.id,accept,candidateId});if(ticket===serial&&host.isConnected)notes.textContent=f.status+' | '+f.receipt.slice(0,16)+' | '+f.scope}
   catch(e){if(ticket===serial&&host.isConnected){notes.textContent=e.message;controls.forEach(x=>x.disabled=false)}}
  }
  if(desk==='software'){
   const source=el('pre',r.code);
   result.append(source,bar(b('Copiar codigo',()=>navigator.clipboard.writeText(r.code)),b('Aceitar regra (feedback)',()=>vote(true)),b('Reprovar regra',()=>vote(false))));
  }else for(const c of r.candidates){
   const image=el('img');image.src=c.preview;image.width=64;image.height=64;image.alt=c.title;
   const card=bar(image,el('span',c.title+' | contraste '+c.metrics.contrast+' | margem '+c.metrics.margin+' px | visibilidade 16 px: '+c.metrics.visible16+' | '+(c.selected?'validado tecnicamente':'reprovado')));
   if(c.selected)card.append(b('Aceitar ideia (feedback)',()=>vote(true,c.id)),b('Reprovar ideia',()=>vote(false,c.id)));
   result.append(card);
  }
 }
 const generate=b('Gerar ideias com CAIN',async()=>{
  const ticket=++serial,requestScope=session();result.replaceChildren();notes.textContent='CAIN/RIP validando pedido...';generate.disabled=true;
  try{const input=desk==='software'?{desk,table:table.value,labels:labels.map(x=>x.value)}:{desk,palette:palette.value,authorized:auth.checked};const r=await call('cainSuggest',{session:requestScope,input});render(r,requestScope,ticket)}
  catch(e){if(ticket===serial&&host.isConnected)notes.textContent=e.message}
  finally{if(host.isConnected)generate.disabled=false}
 });
 generate.dataset.cainGenerate='true';form.append(generate);return host;
}


function workspace(v){
 let a=projects[v],tree=el('div',undefined,'tree'),host=el('div',undefined,'edhost'),panel=el('div',undefined,'issues'),title=el('p',a?.root||'Abra uma pasta local para editar seus arquivos.'),controls=bar(),grid=el('div',undefined,'edgrid'),tools=bar(),right=el('div')
 async function pick(key,d){
 if(!ok())return
 let next=await call(key,d);if(!next)return
 if(next.profile){trace7(v,next,'Indexar origem',next.profile.files.length+' fontes • '+next.profile.screens.length+' telas • '+next.profile.symbols.length+' símbolos','inventário');const id='mesa'+LG.hash(next.root);for(const file of [...new Set([...next.profile.screens,...next.profile.files])].slice(0,40))learn({kind:'evidence',projectId:id,projectLabel:next.root.split(/[\\/]/).pop(),file,evidence:'Origem • '+file})}
 dirty=false;projects[v]=next;register(next);show(v)
 }
 controls.append(b('Abrir pasta',()=>pick('open')));controls.firstChild.className='accent'
 if(v==='replicar')controls.append(b('GitHub',()=>show('github')),b('Abrir VSIX',()=>pick('vsix9')),b('Extensão descompactada',()=>pick('replica',{extension:true})),b('Replicar arquivo',()=>pick('replica',{file:true})),b('Replicar fontes da pasta',()=>pick('replica')),b('Video Hunter → BAIXAR-VIDEOS',()=>pick('video')),b('Inspecionar alvo',()=>show('clone')),b('Melhorias',()=>show('melhorias')))
 if(!a&&v==='programar'){
 const items=[{id:'item1',kind:'Label',x:36,y:40,w:240,h:32,text:'Meu programa'},{id:'item2',kind:'Button',x:36,y:88,w:145,h:36,text:'Iniciar'}]
 call('scratch7',{source:formCode(items)}).then(r=>{if(r?.id&&current===v&&!projects[v]){projects[v]=r;show(v)}}).catch(e=>status(e.message))
 }
 W.append(controls,title)
 if(v==='programar')W.append(cainPanel('software',()=>a?.id||null))
 if(!a){
 deck7(v,null,{name:()=>desks[v],items:()=>[],edit:h=>h.append(el('p','Abra uma pasta para editar seus fontes.')),suggest:h=>h.append(el('p','Selecione um programa para analisar.'))})
 const panel=el('section',undefined,'onboard5')
 const steps=v==='replicar'?[['01','Escolha a origem','Use uma pasta para editar os fontes ou inspecione o programa pelo Clonador.'],['02','Defina o destino','Escolha uma nova pasta para guardar a réplica e o relatório.'],['03','Revise o código','Compare e aplique sugestões de melhoria com backup.']]:[['01','Prepare a pasta','Crie ou escolha um diretório para o seu programa.'],['02','Escreva o código','Crie uma janela C# ou adicione arquivos e pastas no editor.'],['03','Compile','Gere o executável WinForms em uma nova pasta de saída.']]
 for(const [n,t,desc] of steps){let part=el('div');part.append(el('small',n),el('h3',t),el('p',desc));panel.append(part)}
 W.append(panel,el('p',v==='replicar'?'Arquivo avulso • cópia exata. Pasta • fontes UTF-8 compatíveis de até 2 MB por arquivo. Escolha uma pasta nova para o resultado.':'Use Abrir pasta para escolher ou criar a raiz do projeto.'));return}
 right.style.minWidth='0';grid.append(tree,right);right.append(tools,host,panel);W.append(grid)
 const invoke=(key,d)=>call(key,{id:a.id,...d})
 controls.append(b('Estudar projeto',()=>{lessonSession=a.id;show('lessons')}))
 let draw7
 {
 const toggle=b('Modo desenho',async()=>{if(dirty)return status('Salve o código antes de desenhar')
 if(a.list.includes('Tela.cs')&&!a.design){const old=await invoke('read',{name:'Tela.cs'});if(old.text.startsWith('// RIP • layout ')){const arr=JSON.parse(old.text.split('\n')[0].slice('// RIP • layout '.length));if(!Array.isArray(arr)||arr.length>500||arr.some(x=>!/^item\d+$/.test(x.id)||!['Button','Label','TextBox','CheckBox','RadioButton','ComboBox','GroupBox','ProgressBar','DateTimePicker','ListBox','Panel','TrackBar'].includes(x.kind)||typeof x.text!=='string'||![x.x,x.y,x.w,x.h].every(Number.isFinite)))throw Error('Layout inválido');a.design=arr}}
 designer(a,invoke)});draw7=toggle;toggle.className='accent';controls.append(toggle)}
 if(v==='programar'&&!a.list.includes('Tela.cs'))controls.append(b('Criar janela C#',async()=>{if(!ok())return;a.list=await invoke('new',{name:'Programa.cs',template:true});a.last='Programa.cs';dirty=false;show(v)}))
 controls.append(b(a.list.includes('Replica.vb')?'Compilar VB • .exe':'Compilar C# • .exe',async()=>{if(dirty)return status('Salve antes de compilar');const out=await invoke('compile');if(out)report('Executável gerado • '+out+'\\Programa.exe')}))
 let model,marks=[]
 editor=RIPMonaco.editor.create(host,{theme:'vs-dark',automaticLayout:true,minimap:{enabled:true},fontSize:14,readOnly:true,model:null})
 dispose=()=>{editor.dispose();model?.dispose()}
 const report=s=>{panel.replaceChildren(el('p',s));status(s)}
 function display(name,res){
 model?.dispose();doc={name,...res};a.last=name
 trace7(v,a,'Abrir fonte','lido',name,'editor_open')
 const lang=({js:'javascript',mjs:'javascript',cjs:'javascript',ts:'typescript',py:'python',cs:'csharp',md:'markdown'})[name.split('.').pop()]||name.split('.').pop()
 model=RIPMonaco.editor.createModel(res.text,lang);editor.setModel(model);editor.updateOptions({readOnly:false});dirty=false
 if(host.parentElement.classList.contains('split8')){const split=host.parentElement;split.before(host);split.remove()}
 if(name==='Tela.cs'&&res.text.startsWith('// RIP • layout '))live8(a,editor,model,host)
 model.onDidChangeContent(()=>{if(doc?.name==='Tela.cs')a.design=null;dirty=true;panel.replaceChildren();editor.deltaDecorations(marks,[]);marks=[]})
 title.textContent=a.root+'   /   '+name
 }
 async function load(name){if(ok())display(name,await invoke('read',{name}))}
 function refresh(){
 tree.replaceChildren(el('strong','EXPLORADOR'));const dirs=new Map([['',tree]])
 for(let n of a.list){let key='',parent=tree,parts=n.split('/'),file=parts.pop()
 for(let part of parts){key+='/'+part;if(!dirs.has(key)){let sub=el('details');sub.append(el('summary',part));parent.append(sub);dirs.set(key,sub)}parent=dirs.get(key)}
 parent.append(b(file,()=>load(n)))}
 }
 refresh()
 let newName=field('',()=>{});newName.placeholder='Ex. src/Janela.cs'
 tree.prepend(newName,b('+ Novo arquivo',async()=>{if(!ok())return;let name=newName.value;a.list=await invoke('new',{name});refresh();tree.prepend(newName,create);dirty=false;await load(name)}))
 const create=tree.children[1]
 async function save(){
 if(!doc)return
 const delta=editor.getValue().split('\n').length-doc.text.split('\n').length
 let r=await invoke('save',{...doc,text:editor.getValue()});trace7(v,a,'Salvar fonte',delta+' linhas',doc.name,'editor_edit');dirty=false;await load(doc.name);register(a,'editor_edit');report('Salvo • backup '+r.dir)
 }
 async function lint(){
 if(!doc)return
 const checked=model,version=model.getVersionId(),issues=await invoke('lint',{name:doc.name,text:editor.getValue()})
 if(checked!==model||version!==model.getVersionId())return
 report(issues.length+' apontamentos • '+doc.name)
 marks=editor.deltaDecorations(marks,issues.slice(0,300).map(i=>({range:new RIPMonaco.Range(i.line,1,i.line,1),options:{isWholeLine:true,className:'hintLine',hoverMessage:{value:i.why+(i.after!=null?'\n\n    '+i.after:'')}}})))
 for(let i of issues.slice(0,100)){
 const row=bar(b('L'+i.line,()=>editor.revealLineInCenter(i.line)),el('span',i.why))
 if(i.after!=null)row.append(el('code',i.after),b('Aplicar',()=>{editor.executeEdits('rip',[{range:new RIPMonaco.Range(i.line,1,i.line,model.getLineMaxColumn(i.line)),text:i.after}]);return lint()}))
 panel.append(row)}
 }
 async function batch(){
 if(dirty)return report('Salve o arquivo primeiro.')
 let r=await invoke('plan');report(r.total+' apontamentos • '+r.names.length+' arquivos com ajuste automático')
 if(r.names.length)panel.append(b('Aplicar em lote',()=>apply('apply')))
 panel.append(el('pre',r.issues.map(i=>i.name+':'+(i.line||'-')+'  '+i.why).join('\n')))
 }
 async function apply(key){
 if(dirty)return report('Salve o arquivo primeiro.')
 let r=await invoke(key);if(!r)return
 if(doc)await load(doc.name);report('Relatório e backup • '+r.dir);register(a,'editor_edit')
 }
 tools.append(b('Salvar',save),b('Comparar',()=>{if(doc)compare8(doc.text,editor.getValue())}),b('Autoindentar',()=>editor.getAction('editor.action.reindentlines')?.run()),b('GitHub',()=>show('github')));if(v==='replicar')tools.append(b('Analisar código',lint),b('Melhorar projeto',batch));tools.append(b('Reverter',()=>apply('undo')))
 tools.firstChild.dataset.save="1";editor.addCommand(RIPMonaco.KeyMod.CtrlCmd|RIPMonaco.KeyCode.KeyS,save)
 deck7(v,a,{
 name:()=>doc?.name||'Selecione um arquivo',
 items:()=>parse7(editor.getValue()||''),
 code:()=>editor.focus(),
 get visual(){return doc?.name==='Tela.cs'||(!doc&&v==='programar')?()=>draw7.click():null},
 goto(n,j){const line=j===2&&n.jump?n.jump:n.line;editor.setPosition({lineNumber:line,column:1});editor.revealLineInCenter(line);editor.focus()},
 suggest:h=>sourceSuggestions7(v,a,h)
 })
 if(a.last||a.list[0])load(a.last||a.list[0]).catch(e=>status(e.message))
}

const stamp=el('canvas');stamp.width=stamp.height=256
const ctx=stamp.getContext('2d')
ctx.fillStyle='#0c3042';ctx.fillRect(0,0,256,256);ctx.fillStyle='#40dbbf';ctx.font='bold 104px Segoe UI';ctx.font='bold 88px Segoe UI';ctx.fillText('RIP',53,158)
function logo(){
 const multi=previewIcons8(stamp)
 const color=field('#36d7c7',()=>{},'color'),size=field('10',()=>{},'range'),mode=el('select'),text=field('RIP',()=>{}),preview=el('canvas')
 preview.width=preview.height=64
 for(let name of ['Pincel','Linha','Retângulo','Círculo','Elipse','Triângulo','Estrela','Hexágono','Losango','Pentágono','Texto','Borracha'])mode.append(el('option',name))
 let down=false,from,stack=[];let initial=ctx.getImageData(0,0,256,256)
 function save(){trace7('logo',null,'Ferramenta • '+mode.value,'uso','ícone','editor_edit');redo.length=0;stack.push(ctx.getImageData(0,0,256,256));if(stack.length>40)stack.shift()}
 function refresh(){multi.update();const p=preview.getContext('2d');p.clearRect(0,0,64,64);p.drawImage(stamp,0,0,64,64);try{localStorage.setItem('rip-logo',stamp.toDataURL())}catch{}}
 function point(e){return [e.offsetX*256/stamp.clientWidth,e.offsetY*256/stamp.clientHeight]}
 const redo=[]
 function step(a,z){if(a.length){z.push(ctx.getImageData(0,0,256,256));ctx.putImageData(a.pop(),0,0);refresh()}}
 const key=e=>{if(!e.ctrlKey||e.target.closest('input,textarea')||!['z','y'].includes(e.key.toLowerCase()))return;e.stopImmediatePropagation();e.preventDefault();if(e.key.toLowerCase()==='z')step(stack,redo);else step(redo,stack)}
 window.addEventListener('keydown',key,true)
 const palette=bar()
 for(const c of ['#ffffff','#9daec4','#10182b','#0454ab','#1582ff','#26cafe','#38edcf','#26af6c','#89de38','#ffdf46','#ff8c31','#ef3862','#fc51ce','#8559fa']){
 const sw=b('',()=>color.value=c);sw.title=c;sw.setAttribute('aria-label',c);sw.style.cssText='background:'+c+';height:22px;width:22px;padding:0';palette.append(sw)}
 const layer=()=>{const c=el('canvas');c.width=c.height=256;c.getContext('2d').drawImage(stamp,0,0);return c}
 function transform(deg,x,y,fx='none',dx=0,dy=0){
  save();const src=layer();ctx.clearRect(0,0,256,256);ctx.save();ctx.translate(128+dx,128+dy);ctx.rotate(deg*Math.PI/180);ctx.scale(x,y);ctx.filter=fx;ctx.drawImage(src,-128,-128);ctx.restore();refresh()
 }
 const fill=el('input');fill.type='checkbox'
 function beautify(){
  const dialog=el('dialog'),row=bar(),src=layer(),raw=ctx.getImageData(0,0,256,256).data
  let l=256,t=256,r=-1,bot=-1
  for(let i=0;i<65536;i++){const j=i*4;if(raw[j+3]<32||Math.abs(raw[j]-raw[0])+Math.abs(raw[j+1]-raw[1])+Math.abs(raw[j+2]-raw[2])+Math.abs(raw[j+3]-raw[3])<42)continue
   const x=i%256,y=i>>8;l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);bot=Math.max(bot,y)}
  const variants=['Equilíbrio','Vibrante','Suave']
  const score=k=>learningGraph.nodes.find(n=>n.label==='Estilo • '+k)?.count||0
  for(const title of variants.sort((a,b)=>score(b)-score(a))){
   const c=layer(),g=c.getContext('2d'),card=el('div');g.clearRect(0,0,256,256)
   const fit=title==='Equilíbrio'?198:title==='Vibrante'?220:180
   const s=fit/Math.max(1,r-l+1,bot-t+1)
   if(raw[3]>240){g.fillStyle='rgb('+[...raw.slice(0,3)].join(',')+')';g.fillRect(0,0,256,256)}
   g.filter=title==='Vibrante'?'saturate(1.45) contrast(1.15)':title==='Suave'?'saturate(.75) brightness(1.17)':'contrast(1.06)'
   if(r<0){g.fillStyle=color.value;g.font='bold 96px Segoe UI';g.textAlign='center';g.fillText(text.value.slice(0,3)||'R',128,160,fit)}
   else g.drawImage(src,128-(l+r+1)*s/2,128-(t+bot+1)*s/2,256*s,256*s)
   card.append(c,b(title+'  ·  '+score(title)+' usos',()=>{save();ctx.clearRect(0,0,256,256);ctx.drawImage(c,0,0);refresh();learn({kind:'evidence',projectId:'logo7',projectLabel:'Design de logotipos',courseId:'logo'+LG.hash(title),courseLabel:'Estilo • '+title,evidence:'Variação escolhida'});dialog.close()}));row.append(card)
  }
  dialog.append(el('h2','Embelezar'),el('p','Escolha o enquadramento e a paleta. Desfazer recupera o desenho anterior.'),row,b('Manter original',()=>dialog.close()));document.body.append(dialog);dialog.onclose=()=>dialog.remove();dialog.showModal()
 }
 const effects=bar(b('Embelezar',beautify),b('↶ Ctrl Z',()=>step(stack,redo)),b('↷ Ctrl Y',()=>step(redo,stack)),b('Girar 90°',()=>transform(90,1,1)),b('Espelhar',()=>transform(0,-1,1)),b('Inverter',()=>transform(0,1,-1)),b('Ampliar',()=>transform(0,1.12,1.12)),b('Reduzir',()=>transform(0,.88,.88)),b('Grade',()=>stamp.parentElement.classList.toggle('grid7')))
 effects.firstChild.className='accent'
 for(const [title,x,y] of [['←',-4,0],['→',4,0],['↑',0,-4],['↓',0,4]])effects.append(b(title,()=>transform(0,1,1,'none',x,y)))
 effects.append(b('Gradiente',()=>{save();const gradient=ctx.createLinearGradient(0,0,256,256);gradient.addColorStop(0,color.value);gradient.addColorStop(1,'#5563ff');ctx.save();ctx.globalCompositeOperation='source-in';ctx.fillStyle=gradient;ctx.fillRect(0,0,256,256);ctx.restore();refresh()}))
 for(const [name,fx] of Object.entries({'Cinza':'grayscale(1)','Contraste':'contrast(1.3)','Brilho':'brightness(1.2)','Sombra':'drop-shadow(4px 5px 4px #0009)','Tom':'hue-rotate(45deg)','Suavizar':'blur(1px)','Transparência':'opacity(.75)'}))effects.append(b(name,()=>transform(0,1,1,fx)))

 stamp.onpointerdown=e=>{save();down=true;from=point(e);stamp.setPointerCapture(e.pointerId);ctx.beginPath();ctx.moveTo(...from);draw(e)}
 function draw(e){
 if(!down)return
 const [x,y]=point(e),[u,v]=from
 ctx.strokeStyle=ctx.fillStyle=color.value;ctx.lineWidth=+size.value||1;ctx.lineCap='round'
 if(mode.value==='Pincel'||mode.value==='Borracha'){
 ctx.globalCompositeOperation=mode.value==='Borracha'?'destination-out':'source-over';ctx.lineTo(x,y);ctx.stroke();ctx.globalCompositeOperation='source-over';return}
 ctx.putImageData(stack.at(-1),0,0);ctx.beginPath()
 if(mode.value==='Texto'){ctx.font='bold '+Math.max(10,+size.value)+'px Segoe UI';ctx.fillText(text.value,x,y);return}
 if(mode.value==='Retângulo')ctx.rect(u,v,x-u,y-v)
 if(mode.value==='Círculo')ctx.arc(u,v,Math.hypot(x-u,y-v),0,Math.PI*2)
 if(mode.value==='Elipse')ctx.ellipse(u,v,Math.abs(x-u),Math.abs(y-v),0,0,Math.PI*2)
 const sides={'Triângulo':3,'Estrela':10,'Hexágono':6,'Losango':4,'Pentágono':5}[mode.value]
 if(sides){for(let i=0;i<sides;i++){let angle=i*2*Math.PI/sides,r=Math.hypot(x-u,y-v)*(sides===10&&i%2 ? .46:1);ctx.lineTo(u+r*Math.sin(angle),v-r*Math.cos(angle))}ctx.closePath()}
 if(fill.checked)ctx.fill()
 if(mode.value==='Linha'){ctx.moveTo(u,v);ctx.lineTo(x,y)}
 ctx.stroke()
 }
 stamp.onpointermove=draw
 stamp.onpointerup=stamp.onpointercancel=()=>{down=false;refresh()}
 const chooser=el('select'),hint=el('p','Selecione um projeto ou desenhe um logotipo independente.'),line=bar(),bind=b('Integrar',async()=>{
 const token=selectedProject?.id;if(!token)return
 const r=await call('integrateLogo',{id:token,img:stamp.toDataURL()})
 if(r){initial=ctx.getImageData(0,0,256,256);hint.textContent='Integrado • '+r.files.join(' e ')+' • backup em '+r.backup;status('Logotipo salvo no projeto. Recompile o executável para usar o ícone.')}
 })
 let selectedProject=null,revision=0
 dispose=()=>{window.removeEventListener('keydown',key,true);revision++;stamp.onpointerdown=stamp.onpointermove=stamp.onpointerup=stamp.onpointercancel=null}
 bind.disabled=true;bind.className='accent'
 async function sync(root){
 const rows=await call('destinations');if(current!=='logo')return
 chooser.replaceChildren(new Option('Sem projeto • desenho livre',''))
 for(const r of rows){const opt=new Option(r.root.split(/[\\/]/).pop()+'   —   '+r.root,r.key);chooser.add(opt);if(r.root===root)chooser.value=r.key}
 if(!root&&rows.length===1)chooser.value=rows[0].key
 if(chooser.value)await selectProject()
 }
 async function selectProject(){
 const token=++revision;bind.disabled=true;selectedProject=null;stack=[];redo.length=0
 if(!chooser.value){hint.textContent='Desenho livre. Escolha uma pasta para integrar.';return}
 const target=await call('selectLogo',{key:chooser.value})
 if(token!==revision||current!=='logo')return
 let image
 if(target.url){
 image=new Image();image.src=target.url
 try{await image.decode()}catch{hint.textContent='Não foi possível ler o ícone deste projeto.';return}
 }
 if(token!==revision||current!=='logo')return
 ctx.clearRect(0,0,256,256)
 if(image){const k=256/Math.max(image.width,image.height),w=k*image.width,h=k*image.height;ctx.drawImage(image,(256-w)/2,(256-h)/2,w,h)}
 selectedProject=target;initial=ctx.getImageData(0,0,256,256);bind.disabled=false;chooser.title=target.root
 hint.textContent=(target.name?'Imagem carregada • '+target.name:'Sem imagem reconhecida • crie o logotipo')+'   —   '+target.root
 refresh()
 }
 chooser.onchange=()=>selectProject().catch(e=>hint.textContent=e.message)
 line.classList.add('logoproject');line.append(el('label','Programa'),chooser,b('Abrir pasta',async()=>{const a=await call('open');if(a)await sync(a.root)}),b('Novo do zero',()=>{save();ctx.clearRect(0,0,256,256);refresh()}),bind)
 W.append(line,hint,cainPanel('logo',()=>selectedProject?.id||null));sync().catch(e=>hint.textContent=e.message)


 stamp.className='stamp'
 W.append(el('p','Ícone do programa • 256 × 256 px • prévia em 64 px'),bar(mode,color,size,text,fill,el('span','Preencher')),effects,palette,bar(stamp,preview,multi.panel),bar(b('Restaurar original',()=>{save();ctx.putImageData(initial,0,0);refresh()}),b('Fundo',()=>{save();ctx.fillStyle=color.value;ctx.fillRect(0,0,256,256);refresh()}),b('Salvar PNG',()=>call('logo',{img:stamp.toDataURL()})),b('Usar na foto',()=>show('foto'))))
 refresh()
}
if(localStorage.getItem('rip-logo')){let image=new Image();image.onload=()=>{ctx.clearRect(0,0,256,256);ctx.drawImage(image,0,0)};image.src=localStorage.getItem('rip-logo')}

let photoDraft=null,img,boxes=[],lang='C#',notes=''
function photo(){
 const preview=el('canvas'),pair=el('div',undefined,'pair'),c=el('canvas'),g=c.getContext('2d'),flow=el('section'),code=el('pre'),info=el('p',notes),select=el('select')
 for(let n of ['C#','VB'])select.append(el('option',n))
 select.value=lang;select.onchange=async ()=>{if(photoDraft&&!(await ripConfirmar('Descartar o rascunho para trocar de linguagem?'))){select.value=lang;return}photoDraft=null;lang=select.value;update()}
 function payload(){return {lang,boxes}}
 let photoEditor,photoModel,base='',ticket=0
 async function update(){
  const turn=++ticket
  const generated=await call('code',payload());if(turn!==ticket)return
  base=generated;code.textContent=generated
  if(photoDraft&&photoDraft.base!==base)info.textContent='A imagem mudou. Confira a versão do código antes de compilar.'
 }
 function reviewPhoto(host){
  const options=[]
  for(const [i,o] of boxes.entries()){
   const [x,y,w,h]=o.rect
   function preview(){
    const mark=el('canvas');mark.width=img.width;mark.height=img.height;const p=mark.getContext('2d');p.drawImage(img,0,0)
    p.strokeStyle='#ffac35';p.lineWidth=Math.max(3,img.width/250);p.strokeRect(x,y,w,h);return mark
   }
   function add(rule,why,after){options.push({rule,why,target:'Área '+(i+1)+' • '+o.text,before:o.rect.join(', '),after:after.join(', '),preview,apply(){o.rect=after;refresh()}})}
   if(w<44||h<44)add('Ampliar alvo de clique','Tenta atingir 44 px sem ultrapassar a imagem. Confira se a nova área não invade outra.',[x,y,Math.min(img.width-x,Math.max(44,w)),Math.min(img.height-y,Math.max(44,h))])
   if(w>12&&h>12)add('Dar margem ao clique','Reduz a faixa ativa nas bordas para diminuir cliques acidentais.',[x+2,y+2,w-4,h-4])
   const after=[Math.min(img.width-w,Math.round(x/4)*4),Math.min(img.height-h,Math.round(y/4)*4),w,h]
   if(after.join()!=o.rect.join())add('Alinhar à grade','Aproxima o canto da grade de quatro pixels.',after)
   options.push({rule:'Identificar a ação',why:'A mensagem passa a mostrar qual controle foi acionado.',target:'Área '+(i+1),before:o.action,after:'Selecionado • '+o.text,preview,apply(){o.action=('Selecionado • '+o.text).slice(0,160);refresh()}})
  }
  suggest7(host,'foto',null,options)
 }
 deck7('foto',null,{
  name:()=>lang==='VB'?'Replica.vb':'Replica.cs',
  items:()=>boxes.map((o,i)=>({i,kind:o.kind,label:o.text,event:'Clique',effect:o.action})),
  visual:()=>pair.scrollIntoView({block:'nearest'}),
  goto(n,j){const row=flow.children[n.i+1];row?.querySelectorAll('input')[j===2?1:0]?.focus();row?.scrollIntoView({block:'nearest'});draw();g.strokeStyle='#ffb22e';g.lineWidth=4;g.strokeRect(...boxes[n.i].rect)},
  suggest:reviewPhoto,
  edit(host){
   const pane=el('div',undefined,'photoEditor7')
   const warning=el('p','Edições mantidas nesta sessão. Gerar .exe usa o código editado. Salve uma cópia antes de trocar de foto.')
   host.append(bar(b('Baixar fonte',()=>download(lang==='VB'?'Replica.vb':'Replica.cs',photoModel.getValue(),'text/plain')),b('Usar código da imagem',async ()=>{if(photoDraft&&!(await ripConfirmar('Descartar edições deste código?')))return;photoModel.setValue(base);photoDraft=null;warning.textContent='Código sincronizado.'})),warning,pane)
   photoModel=RIPMonaco.editor.createModel(photoDraft?.text??base,lang==='VB'?'vb':'csharp')
   photoEditor=RIPMonaco.editor.create(pane,{theme:'vs-dark',automaticLayout:true,model:photoModel})
   if(photoDraft&&photoDraft.base!==base)warning.textContent='Rascunho anterior à última alteração visual. Revise as mudanças ou use o código da imagem.'
   photoModel.onDidChangeContent(()=>{photoDraft={base,text:photoModel.getValue()}})
  },
  leave(){if(photoEditor){trace7('foto',null,'Editor de foto',photoDraft?'editado':'lido',lang,'editor_edit');photoEditor.dispose();photoModel.dispose();photoEditor=photoModel=null}}
 })

 function draw(){
 if(!img)return
 preview.width=img.width;preview.height=img.height;preview.getContext('2d').drawImage(img,0,0)
 c.width=img.width;c.height=img.height;g.drawImage(img,0,0);g.strokeStyle='#02ebbf';g.lineWidth=2;g.font='bold 16px sans-serif'
 boxes.forEach(({rect},i)=>{g.strokeRect(...rect);g.fillStyle='#065361';g.fillRect(rect[0],rect[1],29,20);g.fillStyle='white';g.fillText(i+1,rect[0]+3,rect[1]+16)})
 }
 function refresh(){
 draw();flow.replaceChildren(el('h2','Fluxo de interação • clique → mensagem'))
 boxes.forEach((o,i)=>{
 let text=field(o.text,()=>{}),action=field(o.action,()=>{})
 text.onchange=action.onchange=()=>trace7('foto',null,'Editar interação','alterada','região '+(i+1),'flow_edit');text.oninput=action.oninput=()=>{o.text=text.value;o.action=action.value;update()}
 flow.append(bar(el('strong',String(i+1)),text,el('span','→'),action,b('Remover',()=>{boxes.splice(i,1);refresh()})))
 });update()
 }
 function point(e){return [Math.round(e.offsetX*c.width/c.clientWidth),Math.round(e.offsetY*c.height/c.clientHeight)]}
 let a
 c.onpointerdown=e=>{a=point(e);c.setPointerCapture(e.pointerId)}
 c.onpointerup=e=>{if(!a||!img)return;const [x,y]=point(e),[u,v]=a;a=null;if(Math.abs(x-u)<=5&&Math.abs(y-v)<=5){
 const index=boxes.findIndex(({rect:[l,t,w,h]})=>x>=l&&x<=l+w&&y>=t&&y<=t+h)
 if(index>=0){const row=flow.children[index+1];row.querySelector('input').focus();draw();g.strokeStyle='#ffb22e';g.lineWidth=4;g.strokeRect(...boxes[index].rect)}
 return}if(Math.abs(x-u)>5&&Math.abs(y-v)>5){boxes.push({rect:[Math.min(x,u),Math.min(y,v),Math.abs(x-u),Math.abs(y-v)],text:'Clique',action:'Ação'});refresh()}}
 async function load(file){
 if(!file||file.size>20000000||!/^image\/(png|jpeg|webp)$/.test(file.type))throw Error('Use PNG, JPEG ou WebP até 20 MB')
 const pic=await createImageBitmap(file)
 if(Math.max(pic.width,pic.height)>4096||Math.min(pic.width,pic.height)<24)throw Error('Use imagem de 24 a 4096 px')
 if(photoDraft&&!(await ripConfirmar('Trocar a foto e descartar o rascunho de código?')))return
 photoDraft=null;trace7('foto',null,'Imagem aberta',pic.width+' × '+pic.height,'imagem')
 img=pic;boxes=[];info.textContent=notes='';refresh()
 }
 const drop=el('div','Solte a imagem aqui ou escolha o arquivo. Arraste sobre a imagem para criar áreas clicáveis.','dropzone')
 drop.ondragover=e=>e.preventDefault();drop.ondrop=e=>{e.preventDefault();load(e.dataTransfer.files[0]).catch(e=>status(e.message))}
 function raw(){if(!img)throw Error('Selecione uma foto');const tmp=el('canvas');tmp.width=img.width;tmp.height=img.height;tmp.getContext('2d').drawImage(img,0,0);return tmp.toDataURL()}
 async function scan(){
 if(boxes.length&&!(await ripConfirmar('Substituir as áreas pela nova análise?')))return
 info.textContent='Analisando…'
 try{const r=await call('scan',{img:raw()});boxes=r.boxes.map((rect,i)=>({rect,text:'Área '+(i+1),action:'Clique '+(i+1)}))
 trace7('foto',null,'Análise de regiões',boxes.length+' regiões','imagem');info.textContent=notes=boxes.length+' regiões detectadas. Clique para editar.'
 refresh()}catch(e){info.textContent=e.message}
 }
 async function build(){await update();if(photoDraft&&photoDraft.base!==base)throw Error('A imagem mudou. Abra Código para revisar o rascunho.');let result=await call('build',{...payload(),edited:photoDraft?.text,img:raw(),logo:stamp.toDataURL()});if(result){photoDraft=null;projects.replicar=result;register(result);status(result.root+'\\Replica.exe');show('replicar')}}
 preview.className='preview'
 preview.onclick=e=>{let x=e.offsetX*preview.width/preview.clientWidth,y=e.offsetY*preview.height/preview.clientHeight
 let item=boxes.find(({rect:[u,v,w,h]})=>x>=u&&x<=u+w&&y>=v&&y<=v+h)
 if(item)info.textContent=item.text+' → '+item.action}
 for(const [name,canvas] of [['Original • desenhe as áreas',c],['Programa • teste os cliques',preview]]){let panel=el('section');panel.append(el('h3',name),canvas);pair.append(panel)}
 W.append(drop,bar(fileInput('Escolher imagem','image/png,image/jpeg,image/webp',files=>load(files[0])),b('Analisar',scan),select,b('Ícone',()=>show('logo')),b('Gerar .exe',build)),info,pair,flow,code)
 photo8(c,preview,pair,refresh,draw,raw);code.hidden=true;c.className='reference';if(img)refresh();else update()
}
const startPage=location.hash.slice(1)
show(startPage==='guia'?'home':startPage||'home')
if(startPage==='guia')guide()

/* ===================== AULA AO VIVO (alpha 10) =====================
   O site roda de verdade (scripts, CSS, animações). Você usa normalmente, congela, aponta a animação
   e o RIP mostra: de onde vem (@keyframes, regra, JS que dispara), a linha no arquivo e como editar ao vivo. */
let aulaModo10='vivo',ouvinteAula10=null
function aulaViva10({middle,detail,map,name,docs,excerpt,voltar}){
 const src=docs[name]
 const linhasDe=f=>(docs[f]||'').split(/\r?\n/)
 // acha um texto num arquivo e devolve [arquivo, linha, trecho]; em arquivo minificado recorta em volta da coluna
 function achar(arquivo,teste,col){
  const fs=arquivo?[arquivo]:Object.keys(docs)
  for(const f of fs){const rows=linhasDe(f);for(let i=0;i<rows.length;i++){const r=rows[i];const pos=typeof teste==='string'?r.indexOf(teste):r.search(teste);if(pos<0)continue
   const c=col!=null?col:pos;const trecho=r.length>400?(c>160?'…':'')+r.slice(Math.max(0,c-160),c+360)+'…':rows.slice(i,i+4).join('\n');return [f,i+1,trecho]}}
  return null
 }
 function trechoEm(arquivo,linha,col){const rows=linhasDe(arquivo);const r=rows[linha-1];if(r==null)return null;const t=r.length>400?(col>160?'…':'')+r.slice(Math.max(0,col-160),col+360)+'…':rows.slice(Math.max(0,linha-2),linha+3).join('\n');return [arquivo,linha,t]}
 const tools=bar(),tools2=bar(),frame=el('iframe'),guia=el('p','1 · Use o site normalmente (clique em Iniciar etc.).   2 · Quando a animação aparecer, ⏸ Congelar.   3 · Apontar e clique nela — ou clique numa linha de “O que aconteceu”.','guia10')
 const linhaTempo=el('div',undefined,'tempo10'),contagem=el('span','')
 frame.className='vivo10';frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-forms allow-modals allow-pointer-lock');frame.allow='autoplay; fullscreen';frame.title='Prévia ao vivo: o site roda como no navegador'
 let modo='explorar',pausado=false,cliques=[],ultimoClique=0,ultimoInfo=null,eventos=[]
 const cmd=m=>frame.contentWindow&&frame.contentWindow.postMessage(Object.assign({rip:'aula'},m),'*')
 const bUsar=b('🖱 Usar o site',()=>setModo('usar')),bApontar=b('🎯 Apontar elemento',()=>setModo('apontar'))
 const explore=b('Explorar código',()=>setModo('explorar')),track=el('div','Primeiro clique seleciona e explica. Clique de novo no mesmo item para usar.','rx-note')
 function setModo(m){modo=m;explore.classList.toggle('accent',m==='explorar');track.hidden=m!=='explorar';guia.hidden=m==='explorar';bUsar.classList.toggle('accent',m==='usar');bApontar.classList.toggle('accent',m==='apontar');cmd({cmd:'modo',modo:m})}
 const bPausa=b('⏸ Congelar',()=>{pausado=!pausado;cmd({cmd:pausado?'pausar':'tocar'});bPausa.textContent=pausado?'▶ Continuar':'⏸ Congelar'})
 const vel=el('select');for(const v of [0.1,0.25,0.5,1,2])vel.append(Object.assign(el('option',v===1?'Velocidade normal':'Velocidade ×'+v),{value:v}));vel.value=1;vel.onchange=()=>cmd({cmd:'velocidade',vel:+vel.value})
 const passo=b('+1 quadro',()=>{if(!pausado){pausado=true;cmd({cmd:'pausar'});bPausa.textContent='▶ Continuar'}cmd({cmd:'passo',ms:50})});passo.title='Avança 50 ms com tudo congelado'
 const repetir=b('↻ Repetir em câmera lenta',()=>{const c=cliques.slice();carregar(()=>{vel.value=0.25;cmd({cmd:'velocidade',vel:0.25});cmd({cmd:'repetir',cliques:c})})});repetir.title='Recarrega o site e refaz os seus cliques a 25% da velocidade'
 tools.append(explore,bUsar,bApontar,bPausa,passo,vel)
 tools2.append(repetir,b('Recarregar',()=>carregar()),b('Desfazer edições',()=>cmd({cmd:'desfazer'})),b('Prévia estática',voltar),contagem)
 const more=el('details');more.append(el('summary','Animações, reprodução e prévia estática'),tools2)
 for(const item of [bPausa,passo,vel])tools2.prepend(item)
 tools.append(b('Miniatura',()=>frame.classList.toggle('rx-mini')),b('Texto maior',()=>detail.classList.toggle('rx-large')))
 detail.append(el('small','MENTOR  /  CÓDIGO-FONTE'),el('h3','Selecione algo na prévia'),el('p','Escolha uma borda, imagem, campo ou botão. Aqui aparecem as linhas, os eventos e os estilos encontrados.'))
 middle.append(tools,more,guia,track,frame,el('small','O QUE ACONTECEU (clique numa linha para ver o código e o elemento)'),linhaTempo)
 let aoCarregar=null
 function carregar(depois){eventos=[];linhaTempo.replaceChildren();cliques=[];aoCarregar=depois||null;pausado=false;bPausa.textContent='⏸ Congelar';frame.src=frame.dataset.base+name.split('/').map(encodeURIComponent).join('/')+'?rip='+Date.now()}
 function mostrarEvento(ev){
  const ult=linhaTempo.lastElementChild
  if(ult&&ult.dataset.texto===ev.texto){const n=+ult.dataset.n+1;ult.dataset.n=n;ult.querySelector('em').textContent=' ×'+n;return}
  const icone={clique:'🖱',classe:'🏷',['js-classe']:'⚙',animacao:'🎞',transicao:'〰',laco:'🔁',timer:'⏱',['estilo-js']:'🔁',atributo:'·',erro:'⚠',repeticao:'↻'}[ev.tipo]||'·'
  const it=b('',()=>{if(ev.alvo!=null){setModo('apontar');cmd({cmd:'realcar',alvo:ev.alvo});cmd({cmd:'info',alvo:ev.alvo})}if(ev.origem)mostrarOrigem(ev)})
  it.className='ev10 t-'+ev.tipo;it.dataset.texto=ev.texto;it.dataset.n=1
  it.append(el('span',(ev.t/1000).toFixed(2)+'s','t10'),el('span',icone+'  '+ev.texto),el('em',''))
  if(['atributo'].includes(ev.tipo))it.classList.add('fraco10')
  linhaTempo.append(it);if(linhaTempo.children.length>500)linhaTempo.firstChild.remove();linhaTempo.scrollTop=linhaTempo.scrollHeight
 }
 function mostrarOrigem(ev){
  const o=ev.origem,t=trechoEm(o.arquivo,o.linha,o.coluna)
  detail.replaceChildren(el('h3','⚙  '+ev.texto),el('p','Esta linha do JavaScript rodou durante a animação.'))
  if(t)excerpt('JAVASCRIPT  •  função '+o.funcao,...t);else detail.append(el('p',o.arquivo+' L'+o.linha+' (arquivo fora dos lidos pela aula)'))
  if(ev.classe){const r=[...Object.keys(docs)].filter(f=>/\.css$/i.test(f)).map(f=>achar(f,new RegExp('\\.'+ev.classe.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?![\\w-])'))).filter(Boolean)
   if(r.length){detail.append(el('small','O QUE A CLASSE .'+ev.classe+' FAZ NO CSS'));for(const x of r.slice(0,3))excerpt('REGRA',...x)}}
 }
 function cartaoAnimacao(a,info){
  const box=el('div',undefined,'anim10')
  const dur=typeof a.duracao==='number'?(a.duracao/1000)+'s':a.duracao
  box.append(el('strong',(a.tipo==='CSSTransition'?'Transição de ':a.tipo==='CSSAnimation'?'Animação CSS “':'Animação JS “')+a.nome+(a.tipo==='CSSTransition'?'':'”')),
   el('p',[a.onde!=='este'?'em '+a.alvoDesc+' ('+a.onde+')':'neste elemento'+(a.pseudo?' '+a.pseudo:''),'duração '+dur,'atraso '+((a.atraso||0)/1000)+'s','repete '+(a.repeticoes===Infinity?'sem parar':a.repeticoes+'×'),'curva '+a.curva,a.direcao!=='normal'?'direção '+a.direcao:'',a.estado==='paused'?'congelada':a.estado==='finished'?'terminou':'tocando'].filter(Boolean).join('  ·  ')))
  // linha do tempo da animação: arrastar = ver cada quadro
  const regua=el('input');regua.type='range';regua.min=0;regua.max=1000;regua.value=Math.round((a.progresso||0)*1000);regua.title='Arraste para ver cada quadro desta animação'
  regua.oninput=()=>{pausado=true;bPausa.textContent='▶ Continuar';cmd({cmd:'quadro',alvo:a.alvo,fracao:regua.value/1000})}
  box.append(bar(el('span','Quadro'),regua,b('↺ Tocar de novo',()=>cmd({cmd:'reiniciar',alvo:a.alvo}))))
  if(a.quadros&&a.quadros.length){const t=el('table',undefined,'kf10');for(const q of a.quadros){const tr=el('tr');tr.append(el('td',Math.round((q.offset??0)*100)+'%'),el('td',Object.entries(q).filter(([k])=>!['offset','easing'].includes(k)).map(([k,v])=>k+': '+v).join('; ')+(q.easing&&q.easing!=='linear'?'  (curva '+q.easing+')':'')));t.append(tr)}box.append(t)}
  return box
 }
 function editor(a,info){
  const box=el('div',undefined,'edit10'),css={}
  const campo=(rot,prop,val,tipo='text')=>{const i=el('input');i.type=tipo;i.value=val;i.oninput=()=>{css[prop]=i.value};const l=el('label',rot);l.append(i);return l}
  const curva=el('select');for(const c of ['ease','linear','ease-in','ease-out','ease-in-out','cubic-bezier(.34,1.56,.64,1)','steps(6)'])curva.append(el('option',c));if(![...curva.options].some(o=>o.value===a.curva))curva.prepend(el('option',a.curva));curva.value=a.curva;curva.onchange=()=>{css['animation-timing-function']=curva.value}
  const pre=a.tipo==='CSSTransition'?'transition':'animation'
  box.append(el('strong','Editar “'+a.nome+'”'+(a.onde!=='este'?' em '+a.alvoDesc:'')),campo('Duração (s)',pre+'-duration',(a.duracao||0)/1000,'number'),campo('Atraso (s)',pre+'-delay',(a.atraso||0)/1000,'number'))
  if(pre==='animation'){box.append(campo('Repetições',pre+'-iteration-count',a.repeticoes===Infinity?'infinite':a.repeticoes));const l=el('label','Curva');l.append(curva);box.append(l)}
  const aplicar=b('Aplicar na prévia',()=>{const c={};for(const [k,v] of Object.entries(css))c[k]=/duration|delay/.test(k)?(v+'s'):v;cmd({cmd:'estilo',alvo:a.alvo,css:c,reiniciar:true});mostrarCSS(c,a,info)})
  box.append(aplicar)
  const kf=info.keyframes[a.nome]
  if(kf&&kf[0]){const ta=el('textarea');ta.value=kf[0].texto.replace(/\{ /,'{\n  ').replace(/\} /g,'}\n  ').replace(/; /g,';\n    ');ta.rows=8;ta.spellcheck=false
   box.append(el('small','EDITAR OS QUADROS (@keyframes) — muda só na prévia'),ta,bar(b('Aplicar quadros',()=>cmd({cmd:'keyframes',alvo:a.alvo,nome:a.nome,texto:ta.value.replace(/\s+/g,' ')})),b('Copiar',()=>navigator.clipboard?.writeText(ta.value))))}
  return box
 }
 function mostrarCSS(c,a,info){
  const regra=info.regras.filter(r=>r.anima).pop()
  const txt=(regra?regra.seletor:info.caminho)+' {\n'+Object.entries(c).map(([k,v])=>'  '+k+': '+v+';').join('\n')+'\n}'
  detail.append(el('small','PARA MANTER NO SEU CSS'),el('pre',txt))
  if(regra){const onde=achar(regra.folha.startsWith('(')?name:regra.folha,regra.seletor.split(',')[0].trim());if(onde)excerpt('ONDE MUDAR (regra original)',...onde)}
 }
 function renderInfo(info){
  ultimoInfo=info;detail.replaceChildren();detail.scrollTop=0
  if(modo==='explorar'){
   track.textContent='Selecionado · '+info.desc+'   →   clique novamente para usar'
   RIPLab.inspect({detail,info,docs,map,name,cmd,call})
  }
  detail.append(el('h3','➜  '+info.desc),el('p',info.caminho+'  •  '+info.tipo+(info.texto?'  •  “'+info.texto.slice(0,40)+'”':'')))
  if(info.camadas&&info.camadas.length>1){const c=bar(el('span','Camadas aqui:'));for(const k of info.camadas.slice(0,8)){const x=b(k.desc+(k.anim?' 🎞':''),()=>{cmd({cmd:'realcar',alvo:k.id});cmd({cmd:'info',alvo:k.id})});if(k.id===info.id)x.classList.add('accent');c.append(x)}detail.append(c)}
  // 01 elemento
  if(info.fonte){const f=info.fonte.arquivo||name,l=info.fonte.linha,rows=linhasDe(f),r=rows[l-1]||''
   const tag=info.idAttr?r.indexOf('id="'+info.idAttr+'"'):-1
   excerpt('01   •   ELEMENTO'+(info.fonte.doMesmo?'':' (criado por JS dentro deste trecho)'),f,l,r.length>400?r.slice(Math.max(0,tag-120),tag+260):rows.slice(l-1,l+3).join('\n'))}
  else detail.append(el('small','01   •   ELEMENTO'),el('p','Criado pelo JavaScript na hora (não está escrito no HTML). Veja abaixo quem cria/anima.'))
  // 02 animações
  detail.append(el('small','02   •   ANIMAÇÕES'))
  if(!info.animacoes.length)detail.append(el('p',info.lacos.length?'Sem animação CSS aqui — o movimento vem do JavaScript (veja 03).':'Nenhuma animação neste elemento agora. Dica: use o site até a animação aparecer, ⏸ Congelar, e aponte de novo — ou escolha outra camada acima.'))
  for(const a of info.animacoes){detail.append(cartaoAnimacao(a,info))
   const kf=info.keyframes[a.nome];if(kf){const onde=achar(null,'@keyframes '+a.nome);if(onde)excerpt('ONDE ESTÃO OS QUADROS  •  @keyframes '+a.nome,...onde)}}
  const regras=info.regras.filter(r=>r.anima)
  if(regras.length){detail.append(el('small','REGRAS CSS QUE LIGAM O MOVIMENTO NESTE ELEMENTO'));for(const r of regras.slice(-4)){const onde=achar(r.folha.startsWith('(')?name:r.folha,r.seletor.split(',')[0].trim());if(onde)excerpt(r.seletor.slice(0,70),...onde);else detail.append(el('pre',r.texto))}}
  // 03 o que dispara
  detail.append(el('small','03   •   O QUE DISPARA'))
  const classes=new Set();for(const r of regras)for(const m of r.seletor.matchAll(/\.([\w-]+)/g))if(!info.classes.includes(m[1])||true)classes.add(m[1])
  const disparos=eventos.filter(e=>e.tipo==='js-classe'&&classes.has(e.classe))
  const visto=new Set()
  for(const d of disparos){if(visto.has(d.texto))continue;visto.add(d.texto);const t=trechoEm(d.origem.arquivo,d.origem.linha,d.origem.coluna);detail.append(el('p','A classe .'+d.classe+' (usada na regra acima) é colocada pelo JS:'));if(t)excerpt('JS  •  '+d.origem.funcao,...t)}
  const clique=[...eventos].reverse().find(e=>e.tipo==='clique')
  if(disparos.length&&clique)detail.append(el('p','Sequência: você clicou em '+clique.alvoDesc+' → o JS trocou as classes → o CSS começou a animação.'))
  for(const l of info.lacos){const t=trechoEm(l.arquivo,l.linha,l.coluna);detail.append(el('p','Movimento por JavaScript (requestAnimationFrame) — '+l.quadros+' quadros pedidos:'));if(t)excerpt('LAÇO DE ANIMAÇÃO  •  '+l.funcao,...t)}
  if(!disparos.length&&!info.lacos.length)detail.append(el('p',regras.length?'A regra vale desde o carregamento (sem gatilho de JS visto). Para animações que só começam no clique, recarregue, use o site e aponte de novo.':'Nenhum gatilho visto ainda.'))
  // 04 editar
  const editavel=info.animacoes.filter(a=>a.tipo!=='Animation')
  if(editavel.length){detail.append(el('small','04   •   EDITAR AO VIVO'));for(const a of editavel.slice(0,2))detail.append(editor(a,info))}
  // 05 experimentos que fazem sentido para este elemento
  if(info.experimentos.length){detail.append(el('small','05   •   EXPERIMENTE NA PRÉVIA (escolhidos para este '+info.tipo+')'))
   const grupos={};for(const x of info.experimentos)(grupos[x.grupo]=grupos[x.grupo]||[]).push(x)
   for(const [g,xs] of Object.entries(grupos)){const r=bar(el('span',g));for(const x of xs){const bt=b(x.rotulo,()=>{cmd({cmd:'estilo',alvo:info.id,css:x.css,reiniciar:g==='animação'});detail.querySelector('.porque10').textContent='Na prévia: '+x.porque+'.  Para manter, copie: '+Object.entries(x.css).map(([k,v])=>k+': '+v).join('; ')});bt.title=x.porque;r.append(bt)}detail.append(r)}
   detail.append(el('p','Cada botão muda só a prévia. “Desfazer edições” volta ao original.','porque10'))}
  learn({kind:'evidence',projectId:'mesa'+LG.hash(map.root),projectLabel:map.root.split(/[\\/]/).pop(),file:name,evidence:info.desc+' · '+info.animacoes.map(a=>a.nome).join(', '),topic:'aula ao vivo'})
 }
 if(ouvinteAula10)removeEventListener('message',ouvinteAula10)
 ouvinteAula10=ev=>{if(ev.source!==frame.contentWindow)return;const m=ev.data;if(!m||m.rip!=='aula')return
  if(m.tipo==='passoReal'){track.textContent=String(m.texto).slice(0,260);track.animate([{background:'#385969'},{background:'#203743'}],650)}
  else if(m.tipo==='pronto'){track.textContent='Página aberta · '+String(m.url).split('?')[0]+'   /   1º clique explica · 2º clique usa';setModo(modo);if(aoCarregar){const f=aoCarregar;aoCarregar=null;setTimeout(f,150)}}
  else if(m.tipo==='evento'){const e=m.evento;eventos.push(e);if(e.tipo==='clique'&&modo==='usar'){const agora=Date.now();cliques.push({seletor:e.seletor,dt:cliques.length?agora-ultimoClique:600});ultimoClique=agora}
   mostrarEvento(e);const n=eventos.filter(x=>x.tipo==='animacao').length;contagem.textContent=n?n+' animações vistas':''}
  else if(m.tipo==='selecionado')renderInfo(m.info)
  else if(m.tipo==='erro')status(m.texto)}
 addEventListener('message',ouvinteAula10)
 return call('aulaviva7',{id:map.id}).then(base=>{frame.dataset.base=base;carregar();setModo('explorar')})
}
/* experimentos da prévia estática também variam conforme o elemento (antes era sempre “+2 px”) */
function experimentosEstaticos10(n,w){
 const c=w.getComputedStyle(n),px=v=>parseFloat(v)||0,t=n.tagName.toLowerCase(),out=[]
 const add=(r,css)=>out.push([r,css])
 const ehBotao=/^(button|a|summary|label)$/.test(t)||c.cursor==='pointer',ehCampo=/^(input|select|textarea)$/.test(t)
 if(n.textContent.trim()&&!ehCampo){const f=px(c.fontSize);add('Texto '+f+' → '+Math.round(f*1.25)+' px',{'font-size':Math.round(f*1.25)+'px'});add(c.fontWeight>=600?'Peso normal':'Negrito',{'font-weight':c.fontWeight>=600?'400':'700'})}
 if(ehBotao){add(px(c.borderRadius)>10?'Cantos retos':'Cantos redondos',{'border-radius':px(c.borderRadius)>10?'2px':'999px'});add('Mais espaço interno',{padding:(px(c.paddingTop)+6)+'px '+(px(c.paddingLeft)+12)+'px'});add('Brilho',{'box-shadow':'0 0 16px '+c.color})}
 if(ehCampo){add('Campo mais alto',{'min-height':(px(c.height)+10)+'px'});add('Borda destacada',{border:'2px solid #ffb22e'})}
 if(/flex|grid/.test(c.display)){add('Mais espaço entre itens',{gap:(px(c.gap)+14)+'px'});if(/flex/.test(c.display))add(c.flexDirection.startsWith('row')?'Empilhar':'Lado a lado',{'flex-direction':c.flexDirection.startsWith('row')?'column':'row'})}
 if(t==='canvas'||t==='h1'||t==='h2')add('Girar 5°',{transform:'rotate(5deg)'})
 add('Esconder',{visibility:'hidden'})
 return out
}
})();
