(()=>{
'use strict'
const node=(tag,text,cls)=>{const n=document.createElement(tag);n.textContent=text??'';if(cls)n.className=cls;return n}
const btn=(t,f)=>{const n=node('button',t);n.onclick=f;return n}
function mentor(box,get){
 const result=node('p','','rx-answer')
 const ask=btn('Consultar IA local',async()=>{
  const api=window.RIPLocalOllama
  ask.disabled=true;result.textContent='Procurando modelo no Ollama…'
  try{
   const model=(await api.list()).models.find(m=>!/embed/i.test(m.name))?.name
   if(!model)throw Error('Sem modelo')
   const text=get().slice(0,1000)
   result.textContent='Analisando com '+model+'…'
   result.textContent=(await api.chat({model,question:'Explique em português, linha por linha, o trecho selecionado. Explique o efeito, dependências comprovadas e uma edição pequena com teste. Se for exercício, dê uma pista sem resolver.',context:[{document:'aula',title:'Seleção do aluno',start:0,end:text.length,text}]})).answer
  }catch{result.textContent='IA local indisponível. Confira o Ollama e o modelo no RIP. As explicações por regras continuam funcionando.'}
  finally{ask.disabled=false}
 })
 ask.title='Enviar apenas o trecho atual ao Ollama local'
 box.append(ask,result)
}
function lesson(s){
 const rules=[
 [/\.hidden\s*=\s*(true|false)\b/,m=>m[1]==='false'?'Mostra o elemento ao remover o estado oculto. Procure onde ele é preenchido e qual botão volta a escondê-lo.':'Oculta o elemento. Ele continua na página e pode voltar a aparecer.'],
 [/createElement\s*\(([^)]*)\)/,m=>'Cria um elemento usando '+m[1]+'. Procure a chamada que fornece a tag e depois onde o elemento é inserido na página.'],
 [/^\s*(?:const|var|let)\s+(\w+)\s*=/,m=>'Guarda o resultado à direita do sinal de igual em '+m[1]+'. Procure onde esse nome é usado.'],
 [/\.style\.([\w$]+)\s*=/,m=>'Muda a propriedade visual '+m[1]+' diretamente no elemento.'],
 [/\.append(?:Child)?\(/,()=> 'Insere conteúdo no final do elemento. A ordem dos argumentos afeta a posição na página.'],
 [/addEventListener\s*\(\s*['"](\w+)/,m=>'Registra uma função para o evento “'+m[1]+'”. A função roda quando o evento chega ao alvo.'],
 [/href\s*=\s*["']([^"']+)/,m=>'O link aponta para '+m[1]+'. Um manipulador pode cancelar a navegação.'],
 [/location(?:\.href|\.assign|\.replace)?\s*[=(]\s*['"]([^'"]+)/,m=>'Solicita a abertura de '+m[1]+'. Confira o destino na prévia.'],
 [/preventDefault\(/,()=> 'Cancela a ação padrão do navegador, como seguir um link.'],
 [/classList\.(\w+)/,m=>'Altera classes com '+m[1]+'. A aparência depende das regras CSS correspondentes.'],
 [/(\w+)\.(textContent|innerText|innerHTML)\s*=/,m=>'Substitui o conteúdo de '+m[1]+(m[2]==='innerHTML'?' interpretando HTML.':' por texto.')],
 [/on[Cc]lick\s*=/,()=> 'Associa o clique a uma ação. Localize a função chamada para mudar o comportamento.'],
 [/querySelector|getElementById/,()=> 'Procura um elemento na página. Se mudar o identificador, ajuste também esta busca.'],
 [/useContext\((\w+)/,m=>'Lê o estado compartilhado pelo contexto '+m[1]+'.'],
 [/useState\(/,()=> 'Cria estado local. A função de atualização pede ao React uma nova renderização.'],
 [/import .*?from\s+['"]([^'"]+)/,m=>'Importa recursos de '+m[1]+' para este arquivo.'],
 [/function\s+([\w$]+)/,m=>'Define a função '+m[1]+'. Leia os parâmetros e siga o bloco até o retorno.'],
 [/\bif\s*\(/,()=> 'Avalia a condição entre parênteses antes de entrar no bloco.'],
 [/^\s*return\b/,()=> 'Encerra a função entregando o resultado ao código que a chamou.'],
 [/<(\w+)/,m=>'Abre o elemento '+m[1]+'. Os atributos definem identidade, aparência e comportamento.'],
 [/([\w-]+):\s*([^;{}]+)/,m=>'Define '+m[1]+' como '+m[2]+'. Experimente outro valor na prévia.'],
 [/(\w+)\s*\(/,m=>'Possível chamada a '+m[1]+'. Verifique a definição e os argumentos antes de editar.']]
 for(const [re,fn] of rules){const m=s.match(re);if(m)return fn(m)}
 return 'Observe o bloco ao redor. Esta linha isolada não revela o efeito completo.'
}
function inspect({detail,info,docs,map,name,cmd,call}){
 const box=node('section','','rx'),a=info.study||{},r=info.retangulo
 detail.append(box)
 box.append(node('small','EXPLORADOR  /  '+info.tipo.toUpperCase()),node('h3',info.desc+(a.component?' · '+a.component:'')))
 const effect=a.dest?'Link → '+a.dest:a.inline?'Ação → '+a.inline.slice(0,140):a.handlers?.length?'Eventos registrados · '+a.handlers.map(h=>h.type+' em '+h.element).join(', '):info.tag==='canvas'?'Superfície desenhada em código. Objetos internos não são elementos HTML.':'Sem ação direta identificada. Pode haver eventos delegados.'
 box.append(node('div',effect,'rx-note'))
 const tabs=node('div','','rx-tabs'),view=node('div'),why=node('p','','rx-note'),nav=node('div','','rx-tabs')
 box.append(tabs,nav,view,why)
 let selected='',active=0
 function source(label,file,line,col=1,needle=''){
  if(!map.files.includes(file)||!Number.isInteger(line)||line<1)return
  const tab=btn(label,async()=>{
   const token=++active
   for(const t of tabs.children)t.classList.toggle('chosen',t===tab)
   view.textContent='Lendo fonte…';nav.replaceChildren();why.textContent='';selected=''
   try{
    const raw=Object.hasOwn(docs,file)?docs[file]:(await call('docs7',{id:map.id,name:file}))[file]
    if(active!==token||!box.isConnected)return
    const rows=raw.split(/\r?\n/)
    if(line>rows.length)throw Error()
    const list=node('div','','rx-code')
    const deps=new Set()
    const code=rows.slice(Math.max(0,line-5),line+10).join('\n').slice(0,6000)
    for(const x of raw.slice(0,160000).matchAll(/import\s+([^;'"]{1,250})\s+from\s*['"]([^'"]+)['"]/g)){
     const names=x[1].match(/[a-zA-Z_$][\w$]*/g)||[]
     if(names.some(n=>n.length>2&&code.includes(n)))deps.add(x[2])
    }
    if(deps.size)nav.append(node('small','Importações relacionadas · '+[...deps].slice(0,5).join(', ')))
    view.replaceChildren(list)
    const jump=btn('Abrir no VS Code ↗',()=>call('vscode7',{id:map.id,name:file,line:current}).catch(e=>why.textContent=e.message))
    let current=line
    const path=node('span')
    nav.append(path,jump)
    function pick(i,b){
     current=i+1;path.textContent=file+' · L'+current;list.querySelector('.chosen')?.classList.remove('chosen');b.classList.add('chosen')
     why.textContent=lesson(b.lastChild.textContent)
     selected=path.textContent+'\n'+b.lastChild.textContent+'\n'+rows.slice(i+1,i+5).join('\n')
     cmd({cmd:'realcar',alvo:info.id})
    }
    for(let i=Math.max(0,line-4);i<Math.min(rows.length,line+8);i++){
     const b=btn('',()=>pick(i,b)),s=rows[i],p=i===line-1?Math.max(0,needle?s.indexOf(needle):col-1):0
     b.append(node('span',i+1),node('code',(p>90?'…':'')+s.slice(Math.max(0,p-90),p+360)))
     list.append(b);if(i===line-1)pick(i,b)
    }
    list.scrollTop=Math.max(0,list.querySelector('.chosen').offsetTop-55)
   }catch{view.textContent='Trecho indisponível neste índice.'}
  })
  tabs.append(tab)
 }
 const f=info.fonte
 if(f?.doMesmo)source('HTML',f.arquivo||name,f.linha,1,info.idAttr||'<'+info.tag)
 if(typeof a.component==='string'&&/^[A-Z]\w{1,70}$/.test(a.component)){
  const match=map.files.filter(f=>f.split('/').pop().split('.')[0]===a.component&&/\.[jt]sx?$/.test(f))
  if(match.length===1)source('Componente provável',match[0],1)
 }
 if(a.creation)source('Criação',a.creation.arquivo,a.creation.linha,a.creation.coluna)
 for(const h of (a.handlers||[]).slice(0,4)){
  source('Evento · '+h.type,h.arquivo,h.linha,h.coluna)
  if(h.body?.length>18)for(const [file,s] of Object.entries(docs)){
   const pos=s.indexOf(h.body)
   if(pos>=0&&pos===s.lastIndexOf(h.body)){source('Função',file,s.slice(0,pos).split('\n').length,pos-s.lastIndexOf('\n',pos));break}
  }
 }
 if(typeof a.inline==='string'&&a.inline.length>=15){
  const matches=[]
  for(const [file,s] of Object.entries(docs)){
   const pos=s.indexOf(a.inline)
   if(pos>=0&&s.lastIndexOf(a.inline)===pos)matches.push([file,s.slice(0,pos).split('\n').length,pos-s.lastIndexOf('\n',pos)])
  }
  if(matches.length===1)source('Ação · clique',...matches[0])
 }
 const fun=a.inline?.match(/(?:^|return\s+)([\w$]+)\s*\(/)?.[1]
 if(fun)for(const [file,s] of Object.entries(docs)){
  const pos=s.indexOf('function '+fun+'(')
  if(pos>=0){source('Função provável',file,s.slice(0,pos).split('\n').length);break}
 }
 for(const rule of info.regras.slice(-3).reverse()){
  const file=rule.folha.startsWith('(')?name:rule.folha
  if(!Object.hasOwn(docs,file))continue
  const pos=docs[file].indexOf(rule.seletor)
  if(pos>=0)source('CSS · '+rule.seletor.slice(0,20)+' ≈',file,docs[file].slice(0,pos).split('\n').length,pos-docs[file].lastIndexOf('\n',pos))
 }
 if(f&&!f.doMesmo)source('Contêiner',f.arquivo||name,f.linha)
 if(!tabs.children.length)view.textContent='Sem linha confirmada. Selecione um contêiner ou consulte a árvore de arquivos.'
 else (Array.from(tabs.children).find(t=>t.textContent==='Ação · clique')||tabs.firstChild).click()
 if(!r){mentor(box,()=>selected);return} const tip=info.tag==='a'?'Confira href no HTML, depois teste o destino com o segundo clique.':info.tag==='button'||a.control?'Mude o espaço interno do controle. Confira se o rótulo continua legível e procure o evento que reage ao clique.':info.tag==='img'?'Confira src e alt. Teste uma moldura sem trocar a imagem.':info.tag==='canvas'?'Procure o código que desenha os quadros. A borda abaixo afeta a tela inteira.':'Experimente uma borda para enxergar os limites da caixa e ajuste o espaçamento.'
 box.append(node('p',tip))
 const preview=node('div','','rx-tabs')
 box.append(node('small','TESTE NA PRÉVIA  /  '+r.w+' × '+r.h+' px'),node('p','Borda · '+a.style?.[3]+'   Espaçamento · '+a.style?.[4]),preview)
 for(const [text,css] of [['Cor',{background:'#226959',color:'white'}],['Espaço',{padding:'16px'}],['Borda',{border:'2px solid #408fee','border-radius':'14px'}]])preview.append(btn(text,()=>{cmd({cmd:'estilo',alvo:info.id,css});why.textContent='Para manter, localize o seletor em CSS e teste '+Object.entries(css).map(([k,v])=>k+': '+v).join('; ')}))
 preview.append(btn('Desfazer edições',()=>cmd({cmd:'desfazer',alvo:info.id})))
 mentor(box,()=>selected||effect)
 box.append(node('small','CLIQUE EM UMA LINHA PARA ENTENDER · ≈ LOCAL PROVÁVEL'))
}
window.RIPLab={inspect,mentor,node,btn,lesson}
})()
