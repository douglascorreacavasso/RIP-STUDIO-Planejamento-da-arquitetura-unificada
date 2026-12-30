(()=>{
'use strict'
const {node,btn,mentor,open:classic}=RIPLab,{titles,levels,langs,simulate,format}=RipCourse
const colors=['#afe2a1',RipArt.colors.warm,'#9edbff',RipArt.colors.success]
const desc=['Agricultura de precisão','Expedição em Jezero','Construção e defesa','Reserva de polinizadores']
const api=[
 ['decolar(3)','ir(1)','escanear()','colher()','voltar()','descarregar()','recarregar()','trocar()'],
 ['avancar(1)','girar(90)','girar(-90)','medir()','saltar(3)','coletar()'],
 ['usina(1)','estrada(2)','casa(3)','torre(9)','defesa(5)','ataque(9)'],
 ['asas(12)','pernas(6)','visao(10)','voar(2)','buscar("folha")','buscar("pedra")','pegar()','buscar("ninho")','soltar()','pousar()','reto(7)','polinizar()']
]
api[0].push('arar()','semear()','regar()')
api[1].push('limpar()','carregar()','analisar()','perfurar(3)','baliza()','transmitir()')
api[2].push('estufa(3)','hospital(7)','arquivo(9)','laser(5)','terra(6)','barreira(8)')
api[3].push('nectar()','processar()','cera()','reparar(2)','construir(4)','agente("formiga")','andar("folha")','cortar()','andar("canteiro")','compostar()','agente("ave")','buscar("arvore")','semente()','buscar("canteiro")','plantar()')
function open(){
 const d=node('dialog','','r3'),head=node('div','','r3-head'),panel=node('div','','r3-panel'),main=node('div','','r3-main'),stage=node('div','','r3-stage'),canvas=node('canvas'),hud=node('div','','r3-hud'),foot=node('div','','r3-foot'),tools=node('div','','r3-tools'),info=node('span'),readout=node('strong'),bar=node('progress'),xp=node('strong')
 let m=0,k=0,l=0,scene,raf,last=0,clock=0,run=null,idx=0,playing=false,one=false,rate=1,prev,snap=null,phase=0,line,code,note,next,pause,step,go,timer=0
 const prefix='rip.3d.v1.',key=()=>prefix+[m,k,l].join('.')
 const button=(title,fn)=>{const b=btn(title,fn);b.type='button';return b}
 const select=(names,on,index=0)=>{const s=node('select');names.forEach((v,i)=>s.add(new Option(v,i)));s.selectedIndex=index;s.onchange=()=>on(s.selectedIndex);return s}
 const status=node('span'),watch=node('strong','','watch')
 let timed=false,elapsed=0,limit=0,expired=false
 function refreshTime(){watch.textContent=timed?'Tempo de execução · '+Math.max(0,limit-elapsed).toFixed(1)+' s':'Modo livre · sem tempo'}
 function score(){let pts=0;levels.forEach((ls,i)=>ls.forEach((_,j)=>langs.forEach((_,a)=>{if(localStorage.getItem(prefix+[i,j,a].join('.')+'.ok'))pts+=100})));xp.textContent=pts+' XP'}
 function telemetry(s){
  if(!m)return (k>=4?'Água '+s.water+'  ·  ':'')+'D'+(s.drone+1)+'   /   '+s.power[s.drone]+'% bateria   ·   '+s.loads[s.drone]+'/2 caixas   ·   '+s.cut.length+(s.cut.length===1?' colheita':' colheitas')
  if(m===1)return (k>=4?s.energy+'%  ·  ':'')+'X '+s.x.toFixed(1)+'   N '+s.z.toFixed(1)+'   ·   '+Math.round((s.a*180/Math.PI%360+360)%360)+'°   ·   3,71 m/s²'
  if(m===2)return s.credits+' cr disponíveis   ·   resistência '+s.shield+'   ·   '+s.saved.length+' interceptações'
  if(k>=5)return s.species.toUpperCase()+'  /  '+(s.tree?'Muda plantada':s.seed?'Semente a bordo':s.leaf?'Folha a bordo':s.soilFood?'Solo fértil':s.honey?'Mel disponível':s.cells.length?'Favos tratados '+s.cells.length:s.wax?'Cera '+s.wax:'Néctar '+s.nectar.length+'/2')
  return s.wings+' Hz   ·   '+s.legs+' pernas ativas   ·   visão '+s.sight+' m   ·   '+s.bloom.length+(s.bloom.length===1?' flor':' flores')
 }
 function halt(){playing=false;pause.textContent='Continuar'}
 function clear(){
  halt();elapsed=0;expired=false;refreshTime();run=null;idx=0;phase=0;snap=null;next.hidden=true;bar.value=0
  prev=simulate(m,k,l,format(levels[m][k][3],l)).initial
  status.textContent='Pronto para simular';readout.textContent=telemetry(prev);line.textContent='';pause.disabled=true
 }
 function finish(){
  halt();pause.disabled=true
  if(run.pass){if(timed)localStorage.setItem(key()+'.time',String(Math.min(elapsed,Number(localStorage.getItem(key()+'.time')||Infinity))))
   const first=!localStorage.getItem(key()+'.ok')
   localStorage.setItem(key()+'.ok','1');score()
   note.textContent='Missão concluída'+(first?'  ·  +100 XP':'')+'  /  '+levels[m][k][0]
   next.hidden=false
  }else note.textContent=run.error||'O programa terminou. Compare o resultado com o objetivo e consulte a dica.'
  status.textContent=run.pass?'Missão concluída':run.error||'Objetivo pendente'
 }
 function start(manual){
  if(expired||!manual||!run||idx>=run.frames.length){
   clear()
   try{run=simulate(m,k,l,code.value)}catch(e){note.textContent=e.message;status.textContent='Revise o código';return}
   if(!run.frames.length){finish();return}
  }
  one=manual;playing=true;pause.disabled=false;pause.textContent='Pausar';note.textContent='Acompanhe a linha ativa e o resultado no cenário.'
 }
 function tick(now){
  if(!d.open)return
  const dt=Math.min(.25,(now-last)/1000||.016);last=now;clock+=dt;timer+=dt
  if(playing&&run){
   const f=run.frames[idx]
   if(snap!==f){
    snap=f;phase=0
    if(f.n){const rows=code.value.split('\n'),start=rows.slice(0,f.n-1).join('\n').length+(f.n>1?1:0)
    code.setSelectionRange(start,start+rows[f.n-1].length)
    code.scrollTop=Math.max(0,(f.n-3)*parseFloat(getComputedStyle(code).lineHeight))
    line.textContent='L'+f.n+'  ·  '+rows[f.n-1].trim()
    }else{line.textContent='Onda automática · '+f.kind+' / lote '+f.v;code.setSelectionRange(0,0)}
    status.textContent=(idx+1)+' / '+run.frames.length+'    '+f.msg
   }
   const advance=Math.min(dt*rate,(1-phase)*f.duration)
   elapsed+=advance;refreshTime()
   if(timed&&elapsed>limit+.00001){
    expired=true;halt();pause.disabled=true;status.textContent='Prazo encerrado';note.textContent='Reduza operações ou use o modo livre.';raf=requestAnimationFrame(tick);return
   }
   phase=Math.min(1,phase+dt*rate/f.duration)
   bar.value=(idx+phase)/run.frames.length
   if(phase>=1){
    readout.textContent=telemetry(f.s);idx++
    if(idx===run.frames.length)finish()
    else{prev=f.s;if(one)halt()}
   }
  }
  if(scene){
   const prior=snap&&phase===1&&idx?idx>1?run.frames[idx-2].s:run.initial:prev
   scene.draw(prior,snap,phase,dt)
  }
  raf=requestAnimationFrame(tick)
 }
 function load(){
  scene?.dispose();scene=null
  const level=levels[m][k],draft=key()
  limit=Math.ceil(simulate(m,k,l,format(level[3],l)).frames.reduce((a,f)=>a+f.duration,0)*1.13)
  head.replaceChildren();panel.replaceChildren()
  d.style.setProperty('--accent',colors[m])
  head.append(node('b','RIP   /   3D'))
  titles.forEach((name,i)=>{const b=button(name,()=>{m=i;k=0;load()});b.classList.toggle('sel',m===i);head.append(b)})
  score();head.append(xp,button('Aulas 2D e terminal',()=>{d.close();classic()}),button('A+',()=>d.classList.toggle('large')),button('Fechar ×',()=>d.close()))
  const picker=select(levels[m].map((a,i)=>(i+1)+'  /  '+a[0]+(localStorage.getItem(prefix+[m,i,l].join('.')+'.ok')?'  ✓':'')),i=>{k=i;load()},k)
  picker.setAttribute('aria-label','Missão')
  const lang=select(langs,i=>{l=i;load()},l);lang.setAttribute('aria-label','Linguagem')
  const row=node('div','','r3-row');row.append(picker,lang)
  const clockMode=button(timed?'Sem tempo':'Desafio · '+limit+' s',()=>{timed=!timed;clear();clockMode.textContent=timed?'Sem tempo':'Desafio · '+limit+' s';note.textContent=timed?'O relógio acompanha o tempo da simulação. Pausar congela a contagem.':'Pratique sem limite de tempo.'})
  const ref=node('details');ref.append(node('summary',m===2?'Custos e defesas':'Guia da missão'),node('p',level[4]))
  if(m===2){
   ref.append(node('p',Object.entries(RipCourse.cost).map(([fn,c])=>fn+' '+c+' cr'+(RipCourse.armor[fn]?' · resistência '+RipCourse.armor[fn]:'')).join('  /  ')),node('p','Defesa comum contra aeronaves, laser contra enxame, barreira contra blindado e aterramento contra raio. A partir da fase 5 a onda é automática.'))
  }
  code=node('textarea');code.setAttribute('aria-label','Programa da missão');code.spellcheck=false;code.maxLength=6000;code.wrap='off'
  code.value=localStorage.getItem(draft)??format(level[2],l)
  code.oninput=()=>{localStorage.setItem(draft,code.value);clear();note.textContent='Rascunho salvo. Execute para conferir.'}
  const explain=()=>{
   if(playing)return
   const i=code.value.slice(0,code.selectionStart).split('\n').length
   const row=code.value.split('\n')[i-1].trim()
   const fn=row.match(/^[a-z]+/)?.[0]
   const meanings={
    arar:'Abre os sulcos antes de plantar. Só os talhões em repouso permitem aração.',semear:'Semeia uma vez no solo arado. O cultivo começa em 5%.',regar:'Consome uma dose de água e soma 45 pontos de maturidade.',
    limpar:'Remove a poeira do painel em (−7, 1).',carregar:'Recupera a energia com o painel limpo.',analisar:'Verifica a camada de gelo junto ao poço.',perfurar:'Aciona a broca até a profundidade indicada.',transmitir:'Envia dados se o objetivo científico estiver completo.',baliza:'Instala o próximo repetidor da sequência.',
    nectar:'Guarda uma porção diferente a cada flor.',processar:'Converte duas porções de néctar em mel no ninho.',cera:'Converte uma unidade de mel em três placas de cera.',reparar:'Consome cera para reparar o favo quebrado.',construir:'Acrescenta um favo depois do reparo.',agente:'Troca a espécie e preserva recursos compartilhados.',andar:'Move a formiga por terra.',cortar:'Recolhe a folha para o composto.',compostar:'Transforma a folha em adubo no canteiro.',semente:'Coleta a semente junto à árvore.',plantar:'Combina a semente com solo fértil para gerar a muda.',
    for:'Repete o bloco. A variável i identifica o talhão que será visitado nesta volta.',
    if:'Só executa o bloco se a última leitura atender à condição.',
    decolar:'O número determina a altura em metros. O sensor precisa de 2 a 4 m.',
    ir:'Desloca o drone ao talhão indicado. Cada metro consome 1,8 ponto de bateria, com arredondamento por trecho.',
    escanear:'Atualiza o sensor. maduro() será verdadeiro se a leitura chegar a 80%.',
    colher:'Ocupa uma das duas caixas e consome 9 pontos de bateria.',
    voltar:'O drone retorna à sua plataforma e pousa. Descarregue antes de trocar de drone.',
    descarregar:'Transfere todas as caixas para o celeiro.',recarregar:'Restaura a bateria na base.',trocar:'Alterna o controle entre D1 e D2.',
    avancar:'Soma metros à posição no rumo atual. O PLAYER verifica a faixa percorrida contra as rochas.',
    girar:'Um quarto de volta corresponde a 90 graus. Use sinal negativo para virar à esquerda.',
    medir:'Varre 3 metros à frente. obstaculo() consulta o resultado até o próximo avanço.',
    saltar:'A duração é duas vezes a velocidade vertical dividida por 3,71. Multiplique o tempo por 2,5 para obter a distância.',
    coletar:'Guarda a amostra mineral se o rover estiver a menos de 35 centímetros do alvo.',
    usina:'Fornece energia a partir do lote 1.',estrada:'Conecta os lotes vizinhos pelas laterais. Diagonais não conduzem energia.',
    torre:'Ergue um prédio alto após calcular o caminho até a usina.',casa:'Instala uma residência em lote livre conectado.',
    defesa:'Monta uma bateria com um disparo. Ela também conduz energia até o próximo lote.',
    ataque:'Envia uma aeronave ao lote indicado. Uma bateria próxima pode interceptá-la.',
    asas:'O número é a frequência de batimentos por segundo. Menos de 8 não sustenta o voo.',
    pernas:'Ativa pares de articulações para pousar e agarrar a carga. Use seis pernas para transportar a pedra.',
    visao:'O alcance em metros limita quais flores a abelha consegue localizar.',
    voar:'Sobe até a altitude indicada. Antes de decolar, programe as asas.',
    buscar:'Recebe o nome do destino entre aspas. A abelha calcula o rumo e voa até o ponto.',
    reto:'Voa para o norte a distância indicada em metros.',pegar:'Agarra a pedra com as seis pernas.',soltar:'Deposita o bloco ao lado do ninho.',pousar:'Estende as pernas e encerra o voo.',polinizar:'Conta a flor atual uma única vez.'
   }
   line.textContent='L'+i+' · '+row
   note.textContent=meanings[fn]||(m===2&&RipCourse.cost[fn]?fn+' custa '+RipCourse.cost[fn]+' créditos. Consulte Custos e defesas.':'')||'Selecione uma linha com um comando.'
  }
  code.onclick=explain;code.onkeyup=e=>{if(e.key.startsWith('Arrow'))explain()}
  code.onkeydown=e=>{if(e.key==='Enter'&&e.ctrlKey){e.preventDefault();start(false)}if(e.key==='Tab'&&!e.shiftKey){e.preventDefault();code.setRangeText('    ',code.selectionStart,code.selectionEnd,'end');code.oninput()}}
  const row2=node('div','','r3-row')
  go=button('▶ Executar',()=>start(false));go.className='sel';go.title='Ctrl + Enter'
  pause=button('Pausar',()=>{if(playing)halt();else{one=false;playing=true;pause.textContent='Pausar'}})
  step=button('Um passo',()=>start(true))
  next=button('Próxima missão →',()=>{if(++k>=levels[m].length){m=(m+1)%4;k=0}load()})
  next.className='sel';row2.append(go,step,pause)
  const help=node('details'),commands=node('div','','r3-row')
  help.append(node('summary','Comandos e exemplo'),node('p','Subconjunto didático de '+langs[l]+'. Clique para inserir no final. As funções controlam o simulador.'),commands)
  for(const cmd of api[m])commands.append(button(cmd,()=>{code.value=code.value.trimEnd()+'\n'+cmd+(l?';':'');code.oninput();code.scrollTop=code.scrollHeight}))
  const solution=node('details');solution.append(node('summary','Conferir solução'),node('pre',format(level[3],l)))
  let undo=null
  const reset=button('Restaurar',()=>{const old=code.value;code.value=undo??format(level[2],l);undo=undo===null?old:null;reset.textContent=undo===null?'Restaurar':'Desfazer';code.oninput()})
  note=node('div','Edite o exemplo. Execute tudo ou avance um comando por vez.','r3-note')
  line=node('div','','r3-line')
  const hint=node('div','','r3-row')
  hint.append(clockMode,button('Dica',()=>note.textContent=level[4]),reset,next)
  panel.append(node('small',desc[m].toUpperCase()+'    /    '+(k+1)+' DE '+levels[m].length),row,node('h2',level[1]),code,line,row2,note,hint,ref,help,solution)
  mentor(panel,()=>level[1]+'\n'+code.value+'\n'+note.textContent)
  clear()
  try{scene=RipScene(canvas,m,k,n=>{if(timer>.6){info.textContent=Math.round(n/1000)+' mil triângulos';timer=0}})}
  catch(e){status.textContent='3D indisponível · '+e.message;console.error(e)}
 }
 hud.append(readout,watch);foot.append(status,bar)
 for(const [name,mode] of [['Recentrar','auto'],['Seguir','follow'],['Vista aérea','top']])tools.append(button(name,()=>scene?.reset(mode)))
 const speed=select(['0,5×','1×','2×','4×'],i=>rate=[.5,1,2,4][i],1);speed.setAttribute('aria-label','Velocidade')
 tools.append(speed,button('Ampliar',e=>{const on=d.classList.toggle('wide');e.currentTarget.textContent=on?'Editor':'Ampliar'}),info)
 stage.append(canvas,hud,foot);const right=node('div','','r3-right');right.append(stage,tools,node('small','Arraste para girar  ·  Roda para aproximar  ·  PLAYER 3D + Three.js'))
 main.append(panel,right);d.append(head,main);document.body.append(d);d.showModal()
 d.onclose=()=>{cancelAnimationFrame(raf);scene?.dispose();d.remove()}
 load();raf=requestAnimationFrame(tick)
}
RIPLab.open=open
})()
