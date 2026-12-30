(()=>{
'use strict'
const {node,btn,modes,languages,run,lessonGame,mentor}=window.RIPLab
const colors=['#99dfb2','#ffb085','#8bd8ff','#d1e691','#aecaff']
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
function board(m,k){
 const svg=node('div','','rx-map')
 if(m===4){
  svg.classList.add('rx-terminal')
  const out=node('pre','> Aguardando execução…')
  svg.append(node('small','TERMINAL RIP   /   SAÍDA PADRÃO'),out)
  return [svg,s=>out.textContent='> executar\n'+s.output.join('\n')]
 }
 const pos=[[97,136],[300,136],[503,136],[503,326],[300,326],[97,326]]
 const bg=['#325f48','#a65438','#172947','#235446'][m],land=['#75965b','#df9361','#284663','#51876a'][m]
 const scenery=[
 '<path d="M0 231H600M198 0V460M402 0V460" stroke="#cfb681" stroke-width="22"/>'+repeat(110,i=>'<circle cx="'+((i*53)%600)+'" cy="'+(i%2?451-i%16:i%17)+'" r="12" fill="#294f3b"/>'),
 '<circle cx="498" cy="46" r="27" fill="#ffd3a2"/><path d="M0 93L90 30L170 78L250 57L330 91L400 58L600 100V125H0" fill="#a66148"/>'+repeat(210,i=>'<ellipse cx="'+((i*73)%600)+'" cy="'+(100+(i*37)%357)+'" rx="'+(i%6)+'" ry="2" fill="#6a342a" opacity=".45"/>'),
 repeat(18,i=>'<path d="M'+i*40+' 0l-120 460M0 '+i*32+'h600" stroke="#476080" opacity=".5"/>'),
 repeat(180,i=>'<circle cx="'+(i*37%600)+'" cy="'+(i*53%460)+'" r="'+(i%16+3)+'" fill="'+['#38785b','#659460','#315e49'][i%3]+'"/>')
 ][m]
 const plot=(x,i)=>{
  const art=[
  '<g transform="skewX(-12)"><rect x="-78" y="-57" width="156" height="114" rx="7" fill="#564c32"/>'+repeat(8,j=>'<path d="M'+(j*19-68)+' -51v102" stroke="'+(x>=80?'#e1b653':'#79aa4d')+'" stroke-width="14" stroke-dasharray="6 2"/>')+'</g>',
  x<4?'<ellipse cy="23" rx="63" ry="20" fill="#733c2c"/><path d="M-50 15L-36 -24L0 -47L40 -30L57 10L9 27Z" fill="#713c34"/><path d="M-50 15L-36 -24L0 -47L40 -30L-9 -12Z" fill="#d08057"/>':'<path d="M-22 5L-8 -27L9 -38L25 -2L7 26Z" fill="#80e5df"/><path d="M9 -38L25 -2L7 26L0 -2Z" fill="#387c92"/>',
  repeat(3,j=>'<g transform="translate('+(j*34-34)+' '+(j===1?-24:0)+')"><path fill="#14263d" d="M-16 -20l16 -10l16 10v58l-16 8l-16 -8Z"/><path d="M-16 -20l16 9l16 -9l-16 -10Z" fill="#8fb3cb"/>'+repeat(5,t=>'<path stroke="'+(x>80?'#ffa283':'#6ad5de')+'" stroke-width="4" d="M-12 '+(t*8-10)+'l10 5"/>')+'</g>'),
  repeat(8,j=>'<ellipse rx="14" ry="34" cy="-25" transform="rotate('+j*45+')" fill="'+(x?'#fbd3a3':'#a6c6ad')+'"/>')+'<circle r="20" fill="#ecad45"/>'
  ][m]
  return '<g transform="translate('+pos[i].join(' ')+')"><g class="plot">'+art+'</g><circle class="shield" r="70" stroke="#b6f2eb" fill="#9fdbe22b" stroke-width="3" opacity="0"/><rect x="-64" y="51" width="128" height="30" rx="10" fill="#142231"/><text y="72" text-anchor="middle" font-size="17" fill="white"></text></g>'
 }
 const craft=[
 '<path d="M-37 -20L37 20M37 -20L-37 20" stroke="#d6dfed" stroke-width="9"/>'+repeat(4,j=>'<ellipse cx="'+(j%2?37:-37)+'" cy="'+(j<2?-20:20)+'" rx="19" ry="8" fill="#132435" stroke="#edefef" stroke-width="3"/>')+'<rect x="-21" y="-18" width="42" height="36" rx="12" fill="#f3f4ec"/><circle r="10" fill="#216177"/>',
 '<path d="M-20 -15l-60 -59h120l-22 59" fill="#b4f4ff55"/><path stroke="#222c32" stroke-width="16" stroke-dasharray="12 6" d="M-34 -22v50M34 -22v50"/><rect x="-29" y="-25" width="58" height="50" rx="7" fill="#ebe2cd"/><rect x="-22" y="-17" width="44" height="23" fill="#365069"/><circle r="8" cy="16" fill="#41454a"/>',
 '<path d="M0 -35L38 25L0 11L-38 25Z" fill="#dcfaff" stroke="#407a91" stroke-width="4"/>',
 '<ellipse rx="39" ry="23" fill="#ffc757" stroke="#30343d" stroke-width="4"/><path d="M-12 -21v42M8 -21v42" stroke="#37313b" stroke-width="10"/><circle cx="27" cy="-5" r="12" fill="#293245"/><ellipse cy="-28" cx="-17" rx="29" ry="13" fill="#dcffffbb" transform="rotate(20)"/>'
 ][m]
 svg.innerHTML='<svg viewBox="0 0 600 460" aria-label="Mapa de seis pontos"><defs><linearGradient id="land" x2="0" y2="1"><stop stop-color="'+land+'"/><stop offset="1" stop-color="'+bg+'"/></linearGradient></defs><rect width="600" height="460" fill="url(#land)"/>'+scenery+'<path d="M97 136H503V326H97'+(m===2?'Z':'')+'" fill="none" stroke="#d4ebfa" stroke-dasharray="9 7" stroke-width="4"/>'+modes[m][3].map(plot).join('')+repeat(m===0?2:1,j=>'<g class="craft" style="transform:translate('+(j?430:155)+'px,60px)">'+craft+'</g>')+'</svg>'
 const labels=svg.querySelectorAll('text'),plots=svg.querySelectorAll('.plot'),shields=svg.querySelectorAll('.shield'),crafts=svg.querySelectorAll('.craft')
 const update=s=>{
  labels.forEach((label,i)=>{
   label.textContent=(s.done.includes(i)?'✓ ':s.seen.includes(i)?'• ':'')+(i+1)+'  /  '+(m===2?s.grid:modes[m][3])[i]+['%',' m','%',' pólen'][m]
   plots[i].style.opacity=s.done.includes(i)&&m!==2?'.42':'1'
   shields[i].style.opacity=s.guard.includes(i)?'1':'0'
  })
  if(pos[s.i]){
   const [x,y]=pos[s.i]
   crafts[m?0:s.i%2].style.transform='translate('+x+'px,'+(y-(s.msg.startsWith('desviar')?72:18))+'px)'
  }
 }
 update({done:[],guard:[],seen:[],grid:modes[m][3]})
 return [svg,update]
}
function open(){
 const dialog=node('dialog','','rx-lab')
 document.body.append(dialog)
 let m=0,k=0,l=0,timer,large=false
 const prefix='rip.lab.1.'
 const stop=()=>clearInterval(timer)
 dialog.onclose=()=>{stop();dialog.remove()}
 function render(){
  stop()
  dialog.replaceChildren()
  dialog.style.setProperty('--tone',colors[m])
  const top=node('div','','rx-tabs'),xp=node('strong'),main=node('div','','rx-main'),left=node('div'),right=node('div'),key=prefix+[m,k,l].join('.')
  const mission=lessonGame(m,k,l)
  const earned=()=>{let sum=0;for(let i=0;i<5;i++)for(let j=0;j<3;j++)for(let a=0;a<5;a++)if(localStorage.getItem(prefix+[i,j,a].join('.')+'.ok'))sum+=100;xp.textContent=sum+' XP'}
  earned()
  modes.forEach(([title],i)=>{const b=btn(title,()=>{m=i;k=0;render()});if(i===m)b.className='chosen';top.append(b)})
  top.append(xp,btn('Texto maior',()=>{large=!large;dialog.classList.toggle('rx-large',large)}),btn('Fechar ×',()=>dialog.close()))
  const tools=node('div','','rx-tabs'),lang=node('select')
  languages.forEach((x,i)=>lang.add(new Option(x,i)))
  lang.value=l;lang.onchange=()=>{l=+lang.value;render()}
  lang.setAttribute('aria-label','Linguagem')
  tools.append(lang)
  for(let i=0;i<3;i++){const b=btn('Missão '+(i+1)+(localStorage.getItem(prefix+[m,i,l].join('.')+'.ok')?' ✓':''),()=>{k=i;render()});if(i===k)b.className='chosen';tools.append(b)}
  const editor=node('textarea'),feedback=node('div','Altere o exemplo e execute para testar.','rx-note'),log=node('div','Base pronta · 0 passos','rx-note')
  editor.value=localStorage.getItem(key)??mission.start;editor.spellcheck=false;editor.maxLength=5000;editor.setAttribute('aria-label','Código da missão')
  editor.oninput=()=>{stop();advance=null;next.hidden=true;progress.value=0;localStorage.setItem(key,editor.value);feedback.textContent='Rascunho salvo. Execute para atualizar a simulação.'}
  editor.onkeydown=e=>{if(e.key==='Tab'&&!e.shiftKey){e.preventDefault();editor.setRangeText('    ',editor.selectionStart,editor.selectionEnd,'end');editor.oninput()}if(e.ctrlKey&&e.key==='Enter')play()}
  const controls=node('div','','rx-tabs'),slot=node('div'),next=btn('Próxima missão →',()=>{if(k<2)k++;else{m=(m+1)%5;k=0}render()})
  next.hidden=true
  const progress=node('progress')
  progress.max=1;progress.value=0;progress.setAttribute('aria-label','Progresso da execução')
  let undo
  const reset=btn('Restaurar exemplo',()=>{const old=editor.value;editor.value=undo??mission.start;undo=undo===undefined?old:undefined;reset.textContent=undo===undefined?'Restaurar exemplo':'Desfazer';editor.oninput()})
  let advance=null
  const step=btn('Passo a passo',()=>{if(!advance)play(true);else{stop();advance()}})
  controls.append(btn('▶ Executar',()=>play()),step,btn('Dica',()=>feedback.textContent=mission.hint),reset,next)
  controls.firstChild.className='chosen';controls.firstChild.title='Ctrl + Enter'
  const trace=node('div','','rx-note')
  const teach=()=>{
   const i=editor.value.slice(0,editor.selectionStart).split('\\n').length
   const s=editor.value.split('\\n')[i-1]?.trim()||''
   let text='Selecione uma linha para ver o que ela faz.'
   if(s.includes('dados')&&!s.startsWith('for'))text='A lista guarda os seis valores na ordem do percurso. Compare os números com o mapa ou a saída desejada.'
   else if(s.startsWith('for'))text='O laço lê um item de dados por vez. A cada volta, '+modes[m][2]+' recebe o próximo número.'
   else if(s.startsWith('if')||s.startsWith('while'))text='Compare os valores. >= inclui o limite, > exclui e == testa igualdade. '+(s.startsWith('while')?'Repita enquanto for verdadeiro.':'Só execute o bloco se a comparação for verdadeira.')
   else if(s.startsWith('class'))text='A classe Abelha herda de Agente. O método agir reúne os comportamentos de cada visita.'
   else if(s.includes('agir'))text='O método recebe a quantidade de pólen desta flor para decidir a ação.'
   else if(m===4&&s.includes('valor'))text='Escreve o resultado da expressão no terminal. O sinal * multiplica antes de imprimir.'
   else if(s.includes('()'))text='Chama a operação '+s.split('(')[0]+'. Confira na simulação o estado antes e depois da chamada.'
   trace.textContent='L'+i+' · '+text
  }
  editor.onclick=editor.onkeyup=teach;teach()
  const example=node('details'),sample=node('pre',mission.solution)
  example.append(node('summary','Conferir solução e dica'),node('p',mission.hint),sample)
  const guide=node('p',modes[m][7]+(m===0&&k===2?' Experimente substituir o último if por while. A recarga muda a condição.':''))
  left.append(tools,node('h2',mission.goal),guide,editor,controls,feedback,trace,example)
  mentor(left,()=>mission.goal+'\n'+feedback.textContent+'\n'+editor.value)
  right.append(node('small',modes[m][1].toUpperCase()+'   /   SIMULAÇÃO'),slot,progress,log,node('p','Subconjunto didático de '+languages[l]+'. Use a estrutura do exemplo, condições if e laços for ou while. Os comandos da missão são fornecidos pelo simulador.'))
  slot.append(board(m,k)[0])
  main.append(left,right);dialog.append(top,main)
  function play(manual=false){
   stop();advance=null;next.hidden=true;progress.value=0
   const [scene,update]=board(m,k);slot.replaceChildren(scene)
   try{
    const result=run(m,k,l,editor.value)
    feedback.textContent='Executando…'
    let i=0
    function tick(){
     const s=result.states[i++]
     if(s){progress.value=i/result.states.length;update(s);
      if(manual){
       const row=editor.value.split('\n'),start=row.slice(0,s.n-1).join('\n').length+(s.n>1?1:0)
       editor.focus({preventScroll:true});editor.setSelectionRange(start,start+row[s.n-1].length);teach()
      }
      log.textContent='L'+s.n+'  ·  '+s.msg+'  /  '+i+' de '+result.states.length}
     if(i>=result.states.length){
      stop();advance=null
      const first=!localStorage.getItem(key+'.ok')
      feedback.textContent=result.pass?'Missão concluída'+(first?' · +100 XP':' · já pontuada'):result.error||(!result.checks[0]?'Confira os seis valores da lista.':'Confira o resultado e a condição. '+mission.hint)
      if(result.pass){localStorage.setItem(key+'.ok','1');earned();next.hidden=false;tools.children[k+1].textContent='Missão '+(k+1)+' ✓'}
     }
    }
    advance=()=>{manual=true;tick()};if(!manual)timer=setInterval(tick,Math.min(380,6500/Math.max(1,result.states.length)));tick()
   }catch(e){feedback.textContent=e.message;log.textContent='Revise a linha indicada.'}
  }
 }
 render();dialog.showModal()
}
window.RIPLab.open=open
})()
