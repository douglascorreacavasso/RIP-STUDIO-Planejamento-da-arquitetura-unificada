'use strict';
// Bancada de estresse: o RIP roda milhares de cenários (autocura) ou entradas hostis (fuzz)
// contra ele mesmo, em processo separado, com % concluído, tempo estimado e relatório de pontos fracos.
(()=>{
 if(!window.Oficina||!Oficina.bancada)return
 const E=(t,txt,cls)=>{const x=document.createElement(t);if(txt!=null)x.textContent=txt;if(cls)x.className=cls;return x}
 const B=(txt,fn)=>{const x=E('button',txt);x.onclick=async()=>{try{await fn()}catch(e){out.textContent+='\n✖ '+String(e.message||e).replace(/^Error invoking remote method '[^']+': (Error: )?/,'')}};return x}
 let out,barra,info,rel,abrir,ultimaSaida=null,ouvindo=false,estado={pct:0,linha:'Parada.'}
 function painel(host){
  const s=E('section',null,'banc11');
  s.append(E('h2','Bancada de estresse'),E('p','O RIP gera milhares de cenários e ataca as próprias ideias: erros de arquivo sumido, pacote corrompido, git travado, disco cheio, rede caindo… com mensagens distorcidas (cortadas, em maiúsculas, misturadas) para ver se ele se conserta sozinho. Ou ataca funções do próprio código com entradas hostis (fuzz) para achar travamentos e quebras. Usa ~75% dos núcleos e confere a RAM livre antes; mostra se há placa de vídeo, mas esses alvos são de CPU.','banc11d'))
  const alvo=E('select'),cen=E('input'),cic=E('input')
  cen.type='number';cen.value='50000';cen.min='100';cen.max='1000000';cen.step='1000';cic.type='number';cic.value='5';cic.min='1';cic.max='50'
  const lin=E('div',null,'banc11l');const L=(t,c)=>{const l=E('label',t);l.append(c);return l}
  lin.append(L('Alvo ',alvo),L('Cenários ',cen),L('Ciclos ',cic))
  const rodar=B('▶ Rodar',async()=>{out.textContent='';rel.replaceChildren();abrir.hidden=true;estado={pct:0,linha:'Começando…'};pintar();await Oficina.call('bancada7',{alvo:alvo.value,cenarios:+cen.value,ciclos:+cic.value})})
  const parar=B('■ Parar',async()=>{if(await Oficina.call('bancadaParar7'))out.textContent+='\nParada a seu pedido.'})
  abrir=B('Abrir pasta do relatório',()=>Oficina.call('bancadaAbrir7',{saida:ultimaSaida}));abrir.hidden=!ultimaSaida
  const atalhos=E('div',null,'banc11l');for(const [t,a,n,c] of [['50 mil testes de autocura','autocura',50000,5],['Rápido (3 mil)','autocura',3000,1],['Fuzz em todo o RIP','__todos',4000,1]])atalhos.append(B(t,async()=>{if(a==='__todos')return fuzzTodos(+n);alvo.value=a;cen.value=n;cic.value=c;rodar.click()}))
  barra=E('div',null,'banc11b');barra.append(E('i'));info=E('div',estado.linha,'banc11i');out=E('pre',null,'banc11o');rel=E('div',null,'banc11r')
  lin.append(rodar,parar,abrir)
  s.append(atalhos,lin,barra,info,out,rel);host.prepend(s)
  Oficina.call('bancadaAlvos7').then(r=>{for(const a of r.alvos){const o=E('option',a==='autocura'?'autocura (erros do dia a dia + atacantes)':a.replace('fuzz:','fuzz · '));o.value=a;alvo.append(o)}if(r.rodando)info.textContent='Uma bancada já está rodando…'}).catch(()=>{})
  async function fuzzTodos(n){const r=await Oficina.call('bancadaAlvos7');const fila=r.alvos.filter(a=>a.startsWith('fuzz:'));out.textContent='Fuzz em '+fila.length+' funções do RIP, uma de cada vez…\n';for(const a of fila){alvo.value=a;cen.value=n;cic.value=1;await new Promise(ok=>{fimEspera=ok;Oficina.call('bancada7',{alvo:a,cenarios:n,ciclos:1}).catch(e=>{out.textContent+='✖ '+a+': '+e.message+'\n';ok()})})}out.textContent+='\n✔ Fuzz em todo o RIP terminado.\n'}
  pintar()
 }
 let fimEspera=null
 function pintar(){if(!barra||!barra.isConnected)return;barra.firstChild.style.width=Math.min(100,estado.pct)+'%';info.textContent=estado.linha}
 function ouvir(){if(ouvindo)return;ouvindo=true;Oficina.bancada(m=>{
  if(m.tipo==='inicio'){ultimaSaida=m.saida;estado={pct:0,linha:'Rodando '+m.alvo+' · '+m.cenarios.toLocaleString('pt-BR')+' cenários em '+m.ciclos+' ciclo(s)…'}}
  if(m.tipo==='linha'){const x=/^(\d+(?:\.\d+)?)% · (.*)$/.exec(m.linha.trim());if(x)estado={pct:+x[1],linha:x[1].replace('.',',')+'% concluído · '+x[2]};else if(out)out.textContent+=m.linha+'\n'}
  if(m.tipo==='fim'){estado={pct:m.code===0?100:estado.pct,linha:m.code===0?'✔ Terminou. Relatório salvo nos dossiês.':'Parou (código '+m.code+').'};if(abrir)abrir.hidden=false
   if(rel&&m.relatorio){rel.replaceChildren();let tab=null;for(const l of m.relatorio.split('\n')){if(!l.trim()){tab=null;continue}if(/^\|/.test(l)){if(/^\|[-| ]+\|?$/.test(l))continue;const cel=l.replace(/^\||\|$/g,'').split('|').map(x=>x.trim());if(!tab){tab=E('table',null,'banc11t');rel.append(tab);const tr=E('tr');for(const c of cel)tr.append(E('th',c));tab.append(tr)}else{const tr=E('tr');for(const c of cel)tr.append(E('td',c));tab.append(tr)}continue}tab=null;const h=/^#+\s/.test(l);rel.append(E(h?'h3':'p',l.replace(/^#+\s|\*\*/g,''),h?'':'banc11p'))}}
   if(fimEspera){const f=fimEspera;fimEspera=null;f()}}
  pintar()})}
 ouvir()
 window.ripBancadaPainel=painel
 // A tela aparece sempre que a página 'benchmark' é aberta (ícone na barra lateral, botão em Ferramentas)
 const injetar=()=>{if(document.body.dataset.page!=='benchmark')return;const vn=document.getElementById('viewname');if(vn&&vn.textContent!=='Bancada de estresse'){vn.textContent='Bancada de estresse';document.title='RIP Studio • Bancada de estresse'}const W=document.getElementById('workspace');if(W&&!W.querySelector('.banc11'))painel(W)}
 new MutationObserver(injetar).observe(document.body,{attributes:true,attributeFilter:['data-page']})
 const W0=document.getElementById('workspace');if(W0)new MutationObserver(injetar).observe(W0,{childList:true})
 injetar()
})()
