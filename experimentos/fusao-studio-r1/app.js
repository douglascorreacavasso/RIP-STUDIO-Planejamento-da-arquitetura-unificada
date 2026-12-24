'use strict';
(function(){
const E=globalThis.FusionEngine,$=id=>document.getElementById(id);let sources=[],analysis=null,choices={},edits={},selected=null,history=[],proposal=null;
const node=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n};
function box(n,small=false){
 const el=node('div','box'+(!small&&n.id===selected?' selected':''),n.text);const [x,y,w,h]=n.box;Object.assign(el.style,{left:x*100+'%',top:y*100+'%',width:w*100+'%',height:h*100+'%',backgroundColor:n.color});el.title=n.role+' · '+n.text;
 if(!small)el.addEventListener('click',()=>{selected=n.id;render()});return el
}
function renderSources(){const area=$('sources');area.replaceChildren();$('sourceCount').textContent=sources.length;for(const s of sources){const c=node('article','ref'),h=node('h3','',s.name),m=node('div','mini');for(const n of s.nodes)m.append(box(n,true));c.append(h,m,node('p','',s.nodes.length+' elementos anotados'));area.append(c)}}
function render(){
 renderSources();if(!analysis)return;
 proposal=E.resolve(analysis,choices,edits);
 $('readCount').textContent=proposal.readCount;$('uniqueCount').textContent=proposal.uniqueCount;$('issueCount').textContent=proposal.issues.length;$('status').textContent=proposal.ready?'Proposta revisável':'Revisão pendente';
 $('canvas').replaceChildren(...proposal.nodes.map(n=>box(n)));$('selected').textContent=selected||'Nenhum elemento';$('export').disabled=!proposal.ready;$('review').disabled=false;$('retry').disabled=false;
 const area=$('conflicts');area.replaceChildren();
 for(const c of analysis.conflicts){const panel=node('div','conflict');panel.append(node('b','',c.label),node('p','',c.kind+' · '+c.refs.join(', ')));const sel=node('select');sel.setAttribute('aria-label','Resolver '+c.label);sel.append(new Option('Escolher explicitamente',''));for(const q of c.options)sel.append(new Option(q.name,q.id));sel.value=choices[c.id]||'';sel.onchange=()=>{choices[c.id]=sel.value;render()};panel.append(sel);area.append(panel)}
 if(!analysis.conflicts.length)area.append(node('p','','Nenhum conflito de referência.'));
 const ed=$('editFields');ed.replaceChildren();const n=proposal.nodes.find(q=>q.id===selected);
 if(n){const wrap=node('div','editor');wrap.append(node('p','',n.role+' · '+n.refs.join(', ')));
 const make=(label,value,type='text')=>{const lab=node('label','',label),i=node('input');i.type=type;i.value=value;if(type==='number'){i.step='0.01';i.min='0';i.max='1'}lab.append(i);return [lab,i]};
 const [lt,it]=make('Texto',n.text),[lc,ic]=make('Cor',n.color,'color'),coords=node('div','coords'),ins=[];for(const [i,label] of ['X','Y','Largura','Altura'].entries()){const [l,v]=make(label,n.box[i],'number');coords.append(l);ins.push(v)}
 const apply=node('button','','Aplicar ajuste');apply.onclick=()=>{edits[n.id]={text:it.value,color:ic.value,box:ins.map(i=>Number(i.value))};render()};
 wrap.append(lt,lc,coords,apply);ed.append(wrap)
 }else ed.append(node('p','','Selecione uma caixa na tela.'));
 const is=$('issues');is.replaceChildren(...proposal.issues.map(q=>node('div','issue',q.message)));if(proposal.ready)is.append(node('div','issue pass','Portão geométrico e conflitos resolvidos. Revisão humana necessária.'));
 const at=$('attempts');at.replaceChildren(...history.map(x=>node('div','attempt','Tentativa '+x.number+' · '+(x.ready?'sem conflitos numéricos':x.feedback.length+' pendências')+(x.feedback.length?' · '+x.feedback.map(q=>q.message).join(' | '):''))));if(!history.length)at.textContent='Sem tentativas ainda.';
}
function resetPresentation(){
 for(const id of ['readCount','uniqueCount','issueCount'])$(id).textContent='—';
 $('selected').textContent='Nenhum elemento';
 $('conflicts').textContent='Ainda não analisado.';
 $('editFields').replaceChildren(node('p','','Selecione uma caixa na tela.'));
 $('issues').textContent='Aguardando revisão.';
 $('attempts').textContent='Sem tentativas ainda.';
 for(const id of ['review','retry','export'])$(id).disabled=true;
}
function init(s){sources=s.map(E.validateSource);analysis=null;choices={};edits={};selected=null;history=[];proposal=null;renderSources();resetPresentation();$('status').textContent='Referências carregadas';$('canvas').replaceChildren(node('div','empty','Clique Analisar referências.'));}
$('loadDemo').onclick=()=>init(globalThis.FUSION_FIXTURES);
$('import').onchange=async e=>{try{const files=[...e.target.files];if(files.length<2||files.length>6||files.some(f=>f.size>1024*1024))throw Error('Use 2–6 JSONs até 1 MiB cada.');init(await Promise.all(files.map(async f=>JSON.parse(await f.text()))))}catch(err){$('status').textContent=err.message}};
$('analyze').onclick=()=>{try{analysis=E.analyse(sources);choices={};edits={};selected=null;render()}catch(err){$('status').textContent=err.message}};
$('review').onclick=()=>{if(proposal){history=E.attempt(history,proposal);render()}};
$('retry').onclick=()=>{if(!proposal)return;const r=E.retry(analysis,choices,edits,history);edits=r.edits;history=r.history;render();$('status').textContent=r.feedback};
$('export').onclick=()=>{try{const r=E.exportContract(proposal,globalThis.RIPCore),blob=new Blob([JSON.stringify({...r,attemptHistory:history},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=node('a');a.href=url;a.download='FUSAO-proposta.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}catch(e){$('status').textContent=e.message}};
init(globalThis.FUSION_FIXTURES);
if(globalThis.location?.hash==='#demo'){analysis=E.analyse(sources);render()}
})();
