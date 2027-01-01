function start(){
 const pane=el('section',undefined,'hub5'),head=el('div',undefined,'hubHead'),intro=el('div')
 intro.append(el('small','RIP STUDIO    /    PAINEL'),el('h1','Seus projetos'),el('p','Abra uma pasta para continuar ou escolha uma mesa na barra superior.'))
 const btn=b('Abrir pasta',async()=>{const a=await call('open');if(a){projects.replicar=a;register(a);show('replicar')}})
 btn.className='accent';btn.prepend(glyph(icons.clone));head.append(intro,bar(btn,b('Importar do GitHub',()=>show('github'))))
 const refresh=b('',()=>studies());refresh.className='rip-refresh-projects';refresh.title='Atualizar lista de projetos';refresh.setAttribute('aria-label','Atualizar lista de projetos');refresh.style.cssText='display:inline-grid;place-items:center;width:34px;height:34px;padding:5px;flex:none';const reloadIcon=glyph('M20 7v5h-5 M20 12a8 8 0 0 0-14-5 M4 17v-5h5 M4 12a8 8 0 0 0 14 5');reloadIcon.style.cssText='width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round';refresh.append(reloadIcon);
 const headingCluster=el('div',undefined,'rip-recent-heading');headingCluster.style.cssText='display:inline-flex;align-items:center;gap:4px;flex:0 0 auto;max-width:100%';headingCluster.append(el('h2','Atividade recente'),refresh);
 const list=el('section',undefined,'recent5'),title=bar(headingCluster,b('Ver histórico',()=>show('history')))
 title.append(opLegend())
 list.append(title)
 const entries=el('div');list.append(entries)
 const summary=el('span','Conferindo projetos…','summaryRIP')
 summary.setAttribute('role','status');title.append(summary)
 let updating=false;
 const studies=async()=>{
  if(updating)return;updating=true;refresh.disabled=true;refresh.setAttribute('aria-busy','true');summary.textContent='Atualizando projetos…';
  let cs
  try{cs=await call('casos7')}catch(e){
   summary.textContent='Falha na consulta. '+limpo(e)
   if(!entries.children.length)entries.replaceChildren(b('Tentar novamente',()=>studies()));return
  }finally{updating=false;refresh.disabled=false;refresh.removeAttribute('aria-busy')}
  if(!entries.isConnected)return
  entries.replaceChildren()
  cs=cs.filter(c=>!c.canonicalProjectId||c.canonicalProjectId===c.id)
  const done=cs.filter(c=>c.marco).length,review=cs.filter(c=>c.marco&&!c.completo).length
  summary.textContent=done+' objetivos históricos confirmados · '+cs.length+' projetos'+(review?' · '+review+' com pendências atuais':'')
  for(const c of cs){
   if(c.id==='videohunter'&&c.destino.endsWith(' ?'))c.destino='BAIXAR VIDEOS'
   const pct=c.pct,row=el('div',undefined,'caso5row')
   const main=b('',()=>{casoFoco=c.id;show('history')});main.className='entry5 caso5'
   const nome=el('div',undefined,'caso5nome');nome.append(el('strong',c.nome),el('span','→ '+(c.id==='dungeon'?'Cópia com mod':c.destino)+' • '+c.feitos+'/'+c.passos.length+' verificações atuais'+(c.aviso?' • '+c.aviso:'')))
   if(c.objectiveProgress){const g=c.objectiveProgress;nome.append(el('span',g.error?'Objetivos: leitura indisponível':(g.phase||'Sem objetivo aberto')+' · '+g.pending+' pendente(s) · '+g.proved+' execução(ões) comprovada(s)'+(g.reviewHolds?' · '+g.reviewHolds+' revisão(ões) anterior(es) em HOLD':'')));}
   const usb=c.externalUsbCapability;
    if(usb?.capability==='mesa3d.independent_usb.completed_job'&&usb.completed===true&&usb.evidenceVerified===true&&usb.scope==='capability_only'){
     const badge=el('span','USB independente: 100% (capacidade comprovada)','rip-external-usb-capability');badge.style.cssText='color:#8df5df;font-weight:600;white-space:normal';badge.title='Recibo externo reconhecido no RIP: esta porcentagem se aplica apenas a capacidade USB da Mesa3D; o estudo geral permanece separado.';nome.append(badge);
    }
    const barra=el('div',undefined,'caso5barra');const fill=el('i');fill.style.width=(pct==null?0:pct)+'%';barra.append(fill)
   const prog=el('div',undefined,'caso5prog');prog.append(barra,el('span',pct==null?'Preparação':pct+'%'))
   const gh=c.passos.find(s=>/GitHub/.test(s.titulo)),ghIco=glyph('M12 2a10 10 0 0 0-3 19.5c.5 0 .7-.2.7-.5v-1.7c-2.8.6-3.4-1.3-3.4-1.3-.4-1.2-1.1-1.5-1.1-1.5-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.4 1.1 3 .8.1-.6.4-1.1.6-1.3-2.2-.3-4.6-1.1-4.6-5 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.7 0 0 .8-.3 2.8 1a9.6 9.6 0 0 1 5 0c1.9-1.3 2.7-1 2.7-1 .6 1.4.2 2.4.1 2.7.6.7 1 1.6 1 2.7 0 3.9-2.4 4.7-4.6 5 .4.3.7.9.7 1.9V21c0 .3.2.6.7.5A10 10 0 0 0 12 2z');ghIco.classList.add('caso5gh');if(gh&&gh.estado==='ok')ghIco.classList.add('ok')
   const lang=el('small',c.linguagem||'',"caso5lang l"+String(c.linguagem||'').replace(/[^a-z]/gi,''))
   main.append(glyph(c.tag==='Mod'?paths.programar:'M3 6H10L12 8H21V19H3Z'),nome,prog,lang,ghIco,el('small',c.marco?(c.completo?'Concluído':'Concluído¹'):c.tag,'caso5tag'))
   const pasta=b('Abrir pasta',()=>c.local?call('revealRoot',{root:c.root}):call('abrirCaso7',{key:c.final.key}));pasta.className='caso5pasta';pasta.prepend(glyph('M3 6H10L12 8H21V19H3Z'));pasta.title=c.final.rotulo+'\n'+c.final.caminho
   if(c.local)ghIco.style.visibility='hidden'
   if(!c.final.existe){pasta.disabled=true;pasta.title='Pasta indisponível • '+c.final.caminho}
   if(c.marco&&!c.completo){row.classList.add('reviewRIP');main.title='Objetivo alcançado. Clique para consultar as pendências atuais.'}
   const trail=opTrail(c,op=>{casoFoco=c.id;operationFocus={project:c.id,id:op.id};show('history')})
   row.append(main,trail);
   pasta.classList.add('rip-project-action');const action=continueProjectControl(c,{openDetails:()=>{casoFoco=c.id;show('history')}});action.wrap.append(pasta);
   if(c.local||['httrack','videohunter','dungeon'].includes(c.id)&&!c.marco&&!c.completo)action.wrap.append(action.next);
   row.append(action.wrap,action.feedback);entries.append(row)
  }
  entries.append(el('p','Nenhum projeto encontrado. Limpe a busca para ver todos.','emptyRIP'))
  if(review)entries.append(el('small','¹ O objetivo foi alcançado. As verificações atuais não alteram o marco de 100%.','noteRIP'))
  filterMesa()
 }
 studies()
 const stats=LG.summary(learningGraph),strip=el('div',undefined,'quick5')
 for(let [name,desc,fn] of [['Conhecimento',stats.nodes+' nós  ·  '+stats.edges+' conexões',()=>{const host=el('section');graph(host);popup('Grafo de conhecimento',host)}],['Observação','Como registrar um programa',()=>{const d=el('section');d.append(el('p','Escolha a janela, revise o que foi observado e confira as hipóteses antes da réplica.'),b('Abrir observação',()=>{d.parentNode.close();show('novaobs')}));popup('Observação',d)}],['Assistente','Eventos e sugestões da sessão',asidePopup]]){
 let item=b('',fn);item.append(el('strong',name+'  ↗'),el('span',desc));strip.append(item)}
 pane.append(head,list,strip)
 const more=el('details',undefined,'examples5');more.append(el('summary','Exemplos e tutoriais'),...Array.from(W.children));pane.append(more)
 W.replaceChildren(pane)
}



async function casosPanel(host){const c=host.fixture;
  const chip=el('span',(c.pct==null?'Preparação local':c.pct+'%')+(c.marco?' · objetivo alcançado':'')+' · '+c.feitos+'/'+c.passos.length+' verificações','chip7 '+(!c.local&&c.completo?'ok':'pendente'))
host.append(chip);}
