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
 const rail=$('nav');if(!rail||current==='perguntas')return
 const groups=[
 ['PROJETOS',[['history','Histórico','M4 5V11H10 M4 11A8 8 0 1 1 5 17M12 7V12L15 14']]],
 ['CRIAR PROGRAMA',[['foto','Por foto','M3 4H21V20H3ZM3 17L10 10L15 15L18 12L21 16M16 8H17'],['replicar','Programa existente',icons.clone],['programar','Do zero','M7 6L2 12L7 18M17 6L22 12L17 18M14 3L10 21'],['logo','Logotipo','M3 21L5 12L15 2L22 9L12 19ZM5 12L12 19M4 20L10 14']]],
 ['INVESTIGAR',[['novaobs','Observação','M2 12Q12 -3 22 12Q12 27 2 12ZM15 12A3 3 0 1 1 9 12A3 3 0 1 1 15 12'],['flow','Automação',icons.melhorias],['learning-graph','Grafo','M5 5L19 9L12 20ZM3 3H7V7H3ZM17 7H21V11H17ZM10 18H14V22H10Z']]],
 ['AMBIENTE',[['queue','Fila','M3 6H5M9 6H21M3 12H5M9 12H21M3 18H5M9 18H21'],['github','GitHub',icons.github],['ferramentas','Ferramentas',icons.ferramentas],['vault','Configurações','M2 7H9M15 7H22M9 4H15V10H9ZM2 17H5M11 17H22M5 14H11V20H5Z'],['ajuda','Ajuda','M8 7A4 4 0 1 1 14 11L12 13V15M12 19V20']]]]
 rail.replaceChildren()
 for(const [name,items] of groups){
 rail.append(el('small',name))
 for(const [key,label,path] of items){
 let x=b(label,()=>show(key));x.className='railitem railextra'+(key===current?' on':'');x.dataset.view=key
 let svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),g=document.createElementNS(svg.namespaceURI,'path')
 svg.setAttribute('viewBox','0 0 24 24');g.setAttribute('d',path);svg.append(g);x.prepend(svg);rail.append(x)
 }}
}
function start(){
 const group=el('section',undefined,'starts')
 for(const [key,desc] of [['foto','Imagem → tela interativa'],['replicar','Inspecionar e editar fontes'],['programar','Criar pastas e escrever código']]){
 let card=b('',()=>show(key));card.append(el('strong',desks[key]),el('span',desc));group.append(card)}
 W.prepend(group)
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

let doc,editor,dirty=false,dispose=()=>{},projects={},current='',prev=show
function register(a,kind='project_open'){if(!a)return;learn({kind,projectId:'mesa'+LG.hash(a.root),projectLabel:a.root.split(/[\\/]/).pop(),file:doc?.name||a.list[0]||'projeto'})}
async function historyPanel(host){
 host.append(el('h2','Histórico de projetos'),el('p','Estudos anteriores • selecione uma origem para consultar a documentação.'))
 const details=el('pre')
 for(const [i,[title,label,ref]] of cases.entries())host.append(bar(b(title,async()=>{details.textContent=await call('doc',{i});report.showModal()}),el('span','→  '+label),el('small',ref)))
 const report=el("dialog");report.append(b("Fechar",()=>report.close()),details);host.append(report)
 const entries=await call('history')
 for(let a of entries.slice(0,25))host.append(bar(el('span',new Date(a.at).toLocaleString()+' • '+a.op),el('code',a.root),b('Abrir pasta',()=>call('revealRoot',{root:a.root})),b('Copiar caminho',()=>navigator.clipboard.writeText(a.root))))
}
window.addEventListener('keydown',ev=>{if(editor&&ev.ctrlKey&&ev.key.toLowerCase()==='s'){ev.preventDefault();ev.stopImmediatePropagation();W.querySelector('.edgrid button[data-save]')?.click()}},true)
const ok=()=>!dirty||confirm('Descartar as alterações não salvas?')
window.addEventListener('beforeunload',e=>{if(dirty&&!confirm('Fechar sem salvar?')){e.preventDefault();e.returnValue=false}})
show=function(v){
 if(!ok())return
 dispose();dispose=()=>{};dirty=false;doc=null;editor=null;current=v
 if(desks[v]){
 prev('home');W.replaceChildren();document.title='RIP Studio • '+desks[v];$('viewname').textContent=desks[v];window.RIP_VIEW=v
 W.append(el('h1',desks[v]));if(v==='foto')photo();else if(v==='logo')logo();else workspace(v)
 }else prev(v)
 decorate();for(const x of $('tabs').children)x.classList.toggle('on',x.dataset.view===v)
 if(['history','learning-graph','home'].includes(v)){let panel=el('section',undefined,'archive');W.prepend(panel);if(v==='learning-graph')graph(panel);else historyPanel(panel).catch(e=>status(e.message))}
 if(v==='novaobs')W.prepend(bar(b('Observar imagem • OTA + OCROTA',()=>show('foto'))))
 if(v==='melhorias'||v==='clone')W.prepend(bar(b('Editar projeto',()=>show('programar')),b('Criar réplica',()=>show('replicar'))))
 for(let x of menu.querySelectorAll('[data-desk]'))x.classList.toggle('sel',x.dataset.desk===v)
}
$('tabs').replaceChildren()
for(let [key,label] of Object.entries({home:'Início',...desks,lessons:'Modo aula'})){let x=b(label,()=>show(key));x.dataset.view=key;$('tabs').append(x)}
const guide=el('dialog');document.body.append(guide)
guide.append(el('h2','Como fazer passo a passo'),el('p','1. Escolha Por foto, Programa existente ou Do zero.'),el('p','2. Selecione a imagem ou a pasta. Para criar uma réplica, escolha uma nova pasta de destino.'),el('p','3. Em Automação, escolha Constante e clique na grade. Use Conector para ligar dois nós e Executar para conferir.'),el('p','4. Confira o caminho no Histórico e teste o resultado antes de distribuir.'),b('Fechar',()=>guide.close()))
menu.append(b('Como fazer passo a passo',()=>guide.showModal()))
function workspace(v){
 let a=projects[v],tree=el('div',undefined,'tree'),host=el('div',undefined,'edhost'),panel=el('div',undefined,'issues'),title=el('p',a?.root||'Abra uma pasta local para editar seus arquivos.'),controls=bar(),grid=el('div',undefined,'edgrid'),tools=bar(),right=el('div')
 async function pick(key,d){
 if(!ok())return
 let next=await call(key,d);if(!next)return
 dirty=false;projects[v]=next;register(next);show(v)
 }
 controls.append(b('Abrir pasta',()=>pick('open')))
 if(v==='replicar')controls.append(b('Replicar arquivo',()=>pick('replica',{file:true})),b('Replicar fontes da pasta',()=>pick('replica')),b('Video Hunter → BAIXAR-VIDEOS',()=>pick('video')),b('Inspecionar alvo',()=>show('clone')),b('Melhorias',()=>show('melhorias')),b('Comparar versões',()=>show('benchmark')))
 W.append(controls,title)
 if(!a){W.append(el('p',v==='replicar'?'Arquivo avulso • cópia exata. Pasta • fontes UTF-8 compatíveis de até 2 MB por arquivo. Escolha uma pasta nova para o resultado.':'Use Abrir pasta para escolher ou criar a raiz do projeto.'));return}
 right.style.minWidth='0';grid.append(tree,right);right.append(tools,host,panel);W.append(grid)
 const invoke=(key,d)=>call(key,{id:a.id,...d})
 if(v==='programar')controls.append(b('Criar janela C#',async()=>{if(!ok())return;a.list=await invoke('new',{name:'Programa.cs',template:true});a.last='Programa.cs';dirty=false;show(v)}))
 controls.append(b('Compilar C# • .exe',async()=>{if(dirty)return status('Salve antes de compilar');const out=await invoke('compile');if(out)report('Executável gerado • '+out+'\\Programa.exe')}))
 let model,marks=[]
 editor=RIPMonaco.editor.create(host,{theme:'vs-dark',automaticLayout:true,minimap:{enabled:false},fontSize:14,readOnly:true,model:null})
 dispose=()=>{editor.dispose();model?.dispose()}
 const report=s=>{panel.replaceChildren(el('p',s));status(s)}
 function display(name,res){
 model?.dispose();doc={name,...res};a.last=name
 const lang=({js:'javascript',mjs:'javascript',cjs:'javascript',ts:'typescript',py:'python',cs:'csharp',md:'markdown'})[name.split('.').pop()]||name.split('.').pop()
 model=RIPMonaco.editor.createModel(res.text,lang);editor.setModel(model);editor.updateOptions({readOnly:false});dirty=false
 model.onDidChangeContent(()=>{dirty=true;panel.replaceChildren();editor.deltaDecorations(marks,[]);marks=[]})
 title.textContent=a.root+'   /   '+name
 }
 async function load(name){if(ok())display(name,await invoke('read',{name}))}
 function refresh(){
 tree.replaceChildren();const dirs=new Map([['',tree]])
 for(let n of a.list){let key='',parent=tree,parts=n.split('/'),file=parts.pop()
 for(let part of parts){key+='/'+part;if(!dirs.has(key)){let sub=el('details');sub.append(el('summary',part));parent.append(sub);dirs.set(key,sub)}parent=dirs.get(key)}
 parent.append(b(file,()=>load(n)))}
 }
 refresh()
 let newName=field('',()=>{});newName.placeholder='src/main.js'
 tree.prepend(newName,b('+ Novo arquivo',async()=>{if(!ok())return;let name=newName.value;a.list=await invoke('new',{name});refresh();tree.prepend(newName,create);dirty=false;await load(name)}))
 const create=tree.children[1]
 async function save(){
 if(!doc)return
 let r=await invoke('save',{...doc,text:editor.getValue()});dirty=false;await load(doc.name);register(a,'editor_edit');report('Salvo • backup '+r.dir)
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
 tools.append(b('Salvar',save));if(v==='replicar')tools.append(b('Analisar código',lint),b('Melhorar projeto',batch),b('Reverter',()=>apply('undo')))
 tools.firstChild.dataset.save="1";editor.addCommand(RIPMonaco.KeyMod.CtrlCmd|RIPMonaco.KeyCode.KeyS,save)
 if(a.last||a.list[0])load(a.last||a.list[0]).catch(e=>status(e.message))
}

const stamp=el('canvas');stamp.width=stamp.height=256
const ctx=stamp.getContext('2d')
ctx.fillStyle='#0c3042';ctx.fillRect(0,0,256,256);ctx.fillStyle='#40dbbf';ctx.font='bold 104px Segoe UI';ctx.fillText('RI',72,160)
function logo(){
 const color=field('#36d7c7',()=>{},'color'),size=field('10',()=>{},'range'),mode=el('select'),text=field('RIP',()=>{}),preview=el('canvas')
 preview.width=preview.height=64
 for(let name of ['Pincel','Linha','Retângulo','Círculo','Elipse','Triângulo','Estrela','Hexágono','Losango','Texto','Borracha'])mode.append(el('option',name))
 let down=false,from,stack=[],redo=[]
 function save(){redo.length=0;stack.push(ctx.getImageData(0,0,256,256));if(stack.length>40)stack.shift()}
 function refresh(){const p=preview.getContext('2d');p.clearRect(0,0,64,64);p.drawImage(stamp,0,0,64,64);try{localStorage.setItem('rip-logo',stamp.toDataURL())}catch{}}
 function point(e){return [e.offsetX*256/stamp.clientWidth,e.offsetY*256/stamp.clientHeight]}
 function change(a,b){if(!a.length)return;b.push(ctx.getImageData(0,0,256,256));ctx.putImageData(a.pop(),0,0);refresh()}
 function key(e){if(!e.ctrlKey||e.target.closest('input,textarea')||!['z','y'].includes(e.key.toLowerCase()))return;e.preventDefault();e.stopImmediatePropagation();if(e.key.toLowerCase()==='z')change(stack,redo);else change(redo,stack)}
 window.addEventListener('keydown',key,true);dispose=()=>window.removeEventListener('keydown',key,true)
 function transform(angle,sx,sy){save();const copy=el('canvas');copy.width=copy.height=256;copy.getContext('2d').drawImage(stamp,0,0);ctx.clearRect(0,0,256,256);ctx.save();ctx.translate(128,128);ctx.rotate(angle);ctx.scale(sx,sy);ctx.drawImage(copy,-128,-128);ctx.restore();refresh()}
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
 const sides={'Triângulo':3,'Estrela':10,'Hexágono':6,'Losango':4}[mode.value]
 if(sides){for(let i=0;i<sides;i++){let angle=i*2*Math.PI/sides,r=Math.hypot(x-u,y-v)*(sides===10&&i%2?.46:1);ctx.lineTo(u+r*Math.sin(angle),v-r*Math.cos(angle))}ctx.closePath()}
 if(mode.value==='Linha'){ctx.moveTo(u,v);ctx.lineTo(x,y)}
 ctx.stroke()
 }
 stamp.onpointermove=draw
 stamp.onpointerup=stamp.onpointercancel=()=>{down=false;refresh()}
 stamp.className='stamp'
 W.append(el('p','Ícone do programa • 256 × 256 px • prévia em 64 px'),bar(mode,color,size,text),bar(stamp,preview),bar(b('Desfazer',()=>change(stack,redo)),b('Refazer',()=>change(redo,stack)),b('Girar 90°',()=>transform(Math.PI/2,1,1)),b('Espelhar',()=>transform(0,-1,1)),b('Inverter vertical',()=>transform(0,1,-1)),b('Limpar',()=>{save();ctx.clearRect(0,0,256,256);refresh()}),b('Fundo',()=>{save();ctx.fillStyle=color.value;ctx.fillRect(0,0,256,256);refresh()}),b('Salvar PNG',()=>call('logo',{img:stamp.toDataURL()})),b('Usar na foto',()=>show('foto'))))
 refresh()
}
if(localStorage.getItem('rip-logo')){let image=new Image();image.onload=()=>{ctx.clearRect(0,0,256,256);ctx.drawImage(image,0,0)};image.src=localStorage.getItem('rip-logo')}

let img,boxes=[],lang='C#',notes=''
function photo(){
 const preview=el('canvas'),pair=el('div',undefined,'pair'),c=el('canvas'),g=c.getContext('2d'),flow=el('section'),code=el('pre'),info=el('p',notes),select=el('select')
 for(let n of ['C#','VB'])select.append(el('option',n))
 select.value=lang;select.onchange=()=>{lang=select.value;update()}
 function payload(){return {lang,boxes}}
 async function update(){code.textContent=await call('code',payload())}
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
 text.oninput=action.oninput=()=>{o.text=text.value;o.action=action.value;update()}
 flow.append(bar(el('strong',String(i+1)),text,el('span','→'),action,b('Remover',()=>{boxes.splice(i,1);refresh()})))
 });update()
 }
 function point(e){return [Math.round(e.offsetX*c.width/c.clientWidth),Math.round(e.offsetY*c.height/c.clientHeight)]}
 let a
 c.onpointerdown=e=>{a=point(e);c.setPointerCapture(e.pointerId)}
 c.onpointerup=e=>{if(!a||!img)return;const [x,y]=point(e),[u,v]=a;a=null;if(Math.abs(x-u)>5&&Math.abs(y-v)>5){boxes.push({rect:[Math.min(x,u),Math.min(y,v),Math.abs(x-u),Math.abs(y-v)],text:'Clique',action:'Ação'});refresh()}}
 async function load(file){
 if(!file||file.size>20000000||!/^image\/(png|jpeg|webp)$/.test(file.type))throw Error('Use PNG, JPEG ou WebP até 20 MB')
 const pic=await createImageBitmap(file)
 if(Math.max(pic.width,pic.height)>4096||Math.min(pic.width,pic.height)<24)throw Error('Use imagem de 24 a 4096 px')
 img=pic;boxes=[];info.textContent=notes='';refresh()
 }
 const drop=el('div','Solte a imagem aqui ou escolha o arquivo. Arraste sobre a imagem para criar áreas clicáveis.','dropzone')
 drop.ondragover=e=>e.preventDefault();drop.ondrop=e=>{e.preventDefault();load(e.dataTransfer.files[0]).catch(e=>status(e.message))}
 function raw(){if(!img)throw Error('Selecione uma foto');const tmp=el('canvas');tmp.width=img.width;tmp.height=img.height;tmp.getContext('2d').drawImage(img,0,0);return tmp.toDataURL()}
 async function scan(){
 if(boxes.length&&!confirm('Substituir as áreas pela nova análise?'))return
 info.textContent='Analisando…'
 try{const r=await call('scan',{img:raw()});boxes=r.boxes.map((rect,i)=>({rect,text:'Área '+(i+1),action:'Clique '+(i+1)}))
 info.textContent=notes='OTA • RGB mediano '+r.ota.rgb_quantiles[2].join(', ')+' na amostra '+r.ota.native_size.join(' × ')+'   |   OCROTA • '+boxes.length+' regiões candidatas no plano 2D'
 refresh()}catch(e){info.textContent=e.message}
 }
 async function build(){let result=await call('build',{...payload(),img:raw(),logo:stamp.toDataURL()});if(result){projects.replicar=result;register(result);status(result.root+'\\Replica.exe');show('replicar')}}
 preview.className='preview'
 preview.onclick=e=>{let x=e.offsetX*preview.width/preview.clientWidth,y=e.offsetY*preview.height/preview.clientHeight
 let item=boxes.find(({rect:[u,v,w,h]})=>x>=u&&x<=u+w&&y>=v&&y<=v+h)
 if(item)info.textContent=item.text+' → '+item.action}
 for(const [name,canvas] of [['Original • desenhe as áreas',c],['Programa • teste os cliques',preview]]){let panel=el('section');panel.append(el('h3',name),canvas);pair.append(panel)}
 W.append(drop,bar(fileInput('Escolher imagem','image/png,image/jpeg,image/webp',files=>load(files[0])),b('Analisar • OTA + OCROTA',scan),select,b('Ícone',()=>show('logo')),b('Gerar .exe',build)),info,pair,flow,code)
 c.className='reference';if(img)refresh()
}
show(location.hash.slice(1)||'home')
})();

