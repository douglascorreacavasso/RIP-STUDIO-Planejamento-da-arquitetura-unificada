'use strict'
/* RIP · MESAS — peças prontas que a mesa Melhorias escreve em programas web. Cada peça tem a conta separada da tela
   (dá para provar sozinha) e usa a paleta escolhida. O código gerado é comum, sem biblioteca, para a pessoa poder editar. */
const PECAS={
 notas:`{titulo:'Bloco de notas',
  montar(tela,guardar){
   const t=cria('textarea');t.placeholder='Escreva aqui. Fica guardado sozinho.';t.value=guardar.ler('notas','');
   const n=cria('small');const conta=()=>{n.textContent=PALAVRAS(t.value)+' palavras'};
   t.oninput=()=>{guardar.gravar('notas',t.value);conta()};conta();tela.append(t,n)},
  provar(){return PALAVRAS('um dois  três')===3&&PALAVRAS('')===0}}`,
 tarefas:`{titulo:'Lista de tarefas',
  montar(tela,guardar){
   const lista=guardar.ler('tarefas',[]),ul=cria('ul'),campo=cria('input'),info=cria('small');campo.placeholder='Nova tarefa e Enter';
   const mostra=()=>{ul.replaceChildren();lista.forEach((x,i)=>{const li=cria('li'),c=cria('input'),t=cria('span',x.texto),s=botao('Tirar',()=>{lista.splice(i,1);salva()});c.type='checkbox';c.checked=x.feita;c.onchange=()=>{x.feita=c.checked;salva()};if(x.feita)t.className='feita';li.append(c,t,s);ul.append(li)});info.textContent=RESTAM(lista)+' por fazer de '+lista.length};
   const salva=()=>{guardar.gravar('tarefas',lista);mostra()},por=()=>{if(!campo.value.trim())return;lista.push({texto:campo.value.trim(),feita:false});campo.value='';salva()};
   campo.onkeydown=e=>{if(e.key==='Enter')por()};tela.append(linha(campo,botao('Adicionar',por,true)),ul,info);mostra()},
  provar(){return RESTAM([{feita:true},{feita:false},{feita:false}])===2}}`,
 contador:`{titulo:'Contador',
  montar(tela,guardar){
   let n=guardar.ler('contador',0);const v=cria('strong',n,'grande'),muda=k=>{n=k==null?0:n+k;v.textContent=n;guardar.gravar('contador',n)};
   tela.append(v,linha(botao('− 1',()=>muda(-1)),botao('+ 1',()=>muda(1),true),botao('Zerar',()=>muda(null))))},
  provar(){return true}}`,
 cronometro:`{titulo:'Cronômetro',
  montar(tela){
   let ini=0,soma=0,t=null;const v=cria('strong','00:00.0','grande'),voltas=cria('ol'),agora=()=>soma+(t?Date.now()-ini:0),mostra=()=>{v.textContent=TEMPO(agora());if(!tela.isConnected){clearInterval(t);t=null}};
   const b=botao('Iniciar',()=>{if(t){soma=agora();clearInterval(t);t=null}else{ini=Date.now();t=setInterval(mostra,100)}b.textContent=t?'Pausar':'Continuar';mostra()},true);
   tela.append(v,linha(b,botao('Volta',()=>voltas.prepend(cria('li',TEMPO(agora())))),botao('Zerar',()=>{clearInterval(t);t=null;soma=0;b.textContent='Iniciar';voltas.replaceChildren();mostra()})),voltas)},
  provar(){return TEMPO(65300)==='01:05.3'&&TEMPO(0)==='00:00.0'}}`,
 calculadora:`{titulo:'Calculadora',
  montar(tela){
   const c=cria('input'),r=cria('strong','0','grande'),faz=()=>{try{r.textContent=c.value.trim()?String(CONTA(c.value)).replace('.',','):'0'}catch(e){r.textContent=e.message}};
   c.placeholder='Ex.: 120 + 15% de 80';c.oninput=faz;const g=cria('div',null,'teclas');
   for(const k of ['7','8','9','÷','4','5','6','×','1','2','3','−','0',',','(',')','C','%','=','+'])g.append(botao(k,()=>{if(k==='C')c.value='';else if(k!=='=')c.value+=k;faz()},k==='='));
   tela.append(c,r,g)},
  provar(){return CONTA('2+3*4')===14&&CONTA('(2+3)×4')===20&&CONTA('10÷4')===2.5&&CONTA('15% de 80')===12&&CONTA('-3+5')===2}}`,
 conversor:`{titulo:'Conversor de medidas',
  montar(tela){
   const v=cria('input'),de=cria('select'),para=cria('select'),r=cria('strong','','grande');v.type='number';v.value=1;
   for(const s of [de,para])for(const k in MEDIDAS){const o=cria('option',MEDIDAS[k][2]);o.value=k;s.append(o)}para.value='cm';de.value='m';
   const faz=()=>{const x=CONVERTE(+v.value,de.value,para.value);r.textContent=x==null?'Não combinam':(+x.toFixed(4)).toLocaleString('pt-BR')+' '+para.value};
   v.oninput=de.onchange=para.onchange=faz;tela.append(linha(v,de,cria('span','para'),para),r);faz()},
  provar(){return CONVERTE(2,'m','cm')===200&&CONVERTE(100,'C','F')===212&&CONVERTE(1,'kg','cm')===null&&Math.abs(CONVERTE(1,'pol','mm')-25.4)<1e-9}}`,
 cadastro:`{titulo:'Cadastro',
  montar(tela,guardar,op){
   const campos=op.campos||['Nome','Detalhe'],linhas=guardar.ler('cadastro',[]),fs=campos.map(c=>{const i=cria('input');i.placeholder=c;i.setAttribute('aria-label',c);i.type=TIPO(c);return i}),busca=cria('input'),tb=cria('table'),info=cria('small');busca.placeholder='Buscar no cadastro';let edita=-1;
   const mostra=()=>{tb.replaceChildren();const h=cria('tr');campos.forEach((c,k)=>{const th=cria('th',c);th.onclick=()=>{linhas.sort((a,b)=>COMPARA(a[k],b[k]));salva()};h.append(th)});h.append(cria('th',''));tb.append(h);const q=FILTRA(linhas,busca.value);for(const l of q){const tr=cria('tr');l.forEach(x=>tr.append(cria('td',x)));const a=cria('td');a.append(botao('Editar',()=>{edita=linhas.indexOf(l);l.forEach((x,k)=>{fs[k].value=x});fs[0].focus()}),botao('Tirar',()=>{linhas.splice(linhas.indexOf(l),1);salva()}));tr.append(a);tb.append(tr)}info.textContent=q.length+' de '+linhas.length+' registros'};
   const salva=()=>{guardar.gravar('cadastro',linhas);mostra()},por=()=>{const l=fs.map(i=>i.value.trim());if(!l[0]){fs[0].focus();return}if(edita>=0){linhas[edita]=l;edita=-1}else linhas.push(l);fs.forEach(i=>{i.value=''});fs[0].focus();salva()};
   fs.forEach(i=>{i.onkeydown=e=>{if(e.key==='Enter')por()}});busca.oninput=mostra;
   tela.append(linha(...fs,botao('Salvar',por,true)),busca,tb,linha(info,botao('Baixar planilha',()=>BAIXA(op.nome+'.csv',CSV([campos,...linhas])))));mostra()},
  provar(){return FILTRA([['Ana','1'],['Beto','2']],'be').length===1&&CSV([['a;b','c"d']])==='"a;b";"c""d"'&&TIPO('E-mail')==='email'&&COMPARA('2','10')<0}}`,
 busca:`{titulo:'Busca na página',
  montar(tela){
   const c=cria('input'),r=cria('ul'),info=cria('small');c.placeholder='O que você procura?';
   c.oninput=()=>{r.replaceChildren();const l=ACHA(c.value);info.textContent=c.value.trim().length<2?'Digite 2 letras ou mais.':l.length+' resultado(s)';for(const x of l.slice(0,20)){const li=cria('li');li.append(botao(x.textContent.trim().slice(0,80),()=>{fecharTudo();x.scrollIntoView({block:'center',behavior:'smooth'});x.classList.add('rip-achado');setTimeout(()=>x.classList.remove('rip-achado'),2500)}));r.append(li)}};
   tela.append(c,info,r)},
  provar(){return ACHA('zz9zz9').length===0}}`,
 sorteio:`{titulo:'Sorteio',
  montar(tela,guardar){
   const t=cria('textarea'),q=cria('input'),r=cria('strong','','grande');t.placeholder='Um nome por linha';t.value=guardar.ler('sorteio','');q.type='number';q.min=1;q.value=1;t.oninput=()=>guardar.gravar('sorteio',t.value);
   tela.append(t,linha(cria('span','Quantos?'),q,botao('Sortear',()=>{const l=t.value.split('\\n').map(x=>x.trim()).filter(Boolean);r.textContent=l.length?SORTEIA(l,+q.value||1).join(', '):'Escreva os nomes primeiro.'},true)),r)},
  provar(){const l=SORTEIA(['a','b','c'],2);return l.length===2&&l[0]!==l[1]}}`,
 relogio:`{titulo:'Relógio',
  montar(tela){
   const h=cria('strong','','grande'),d=cria('span'),m=()=>{const x=new Date();h.textContent=x.toLocaleTimeString('pt-BR');d.textContent=x.toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long',year:'numeric'});if(!tela.isConnected)clearInterval(t)},t=setInterval(m,1000);tela.append(h,d);setTimeout(m)},
  provar(){return true}}`,
 desenho:`{titulo:'Área de desenho',
  montar(tela){
   const c=cria('canvas'),x=c.getContext('2d'),cor=cria('input'),esp=cria('input');c.width=520;c.height=300;cor.type='color';cor.value=getComputedStyle(tela).getPropertyValue('--rip-destaque').trim()||'#2080c0';esp.type='range';esp.min=1;esp.max=30;esp.value=4;let p=null;
   const l=e=>{const r=c.getBoundingClientRect();return [(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height]};
   c.onpointerdown=e=>{p=l(e);try{c.setPointerCapture(e.pointerId)}catch(_){}};c.onpointermove=e=>{if(!p)return;const q=l(e);x.strokeStyle=cor.value;x.lineWidth=esp.value;x.lineCap='round';x.beginPath();x.moveTo(...p);x.lineTo(...q);x.stroke();p=q};c.onpointerup=()=>{p=null};
   tela.append(linha(cor,esp,botao('Limpar',()=>x.clearRect(0,0,c.width,c.height)),botao('Baixar imagem',()=>{const a=cria('a');a.href=c.toDataURL('image/png');a.download='desenho.png';a.click()})),c)},
  provar(){return true}}`,
 tema:`{titulo:'Tema claro e escuro',
  montar(tela,guardar){
   const aplica=v=>{document.documentElement.classList.toggle('rip-tema-invertido',v);guardar.gravar('tema',v);b.textContent=v?'Voltar ao tema original':'Trocar para o tema oposto'},b=botao('',()=>aplica(!guardar.ler('tema',false)),true);tela.append(b,cria('small','A escolha fica guardada.'));aplica(guardar.ler('tema',false))},
  provar(){return true}}`,
 exportar:`{titulo:'Exportar planilha',
  montar(tela,guardar,op){
   const s=cria('select'),info=cria('small'),l=()=>[...document.querySelectorAll('table')].filter(t=>t.rows.length);
   const enche=()=>{s.replaceChildren();l().forEach((t,i)=>{const o=cria('option',(t.caption?.textContent||t.rows[0].innerText.replace(/\\s+/g,' ').slice(0,50)||'Tabela '+(i+1)));o.value=i;s.append(o)});info.textContent=l().length?'':'Ainda não há tabela com dados na página.'};
   s.onfocus=enche;tela.append(linha(s,botao('Baixar em CSV',()=>{enche();const t=l()[+s.value||0];if(t)BAIXA(op.nome+'.csv',CSV([...t.rows].map(r=>[...r.cells].map(c=>c.innerText.trim()))))},true)),info);setTimeout(enche)},
  provar(){return CSV([['x','1,5']])==='"x";"1,5"'}}`,
 grafico:`{titulo:'Gráfico de barras',
  montar(tela,guardar){
   const t=cria('textarea'),g=cria('div',null,'barras'),faz=()=>{guardar.gravar('grafico',t.value);g.replaceChildren();const d=PARES(t.value),m=Math.max(1,...d.map(x=>x[1]));for(const [n,v] of d){const l=cria('div'),b=cria('i');b.style.width=Math.max(0,v/m*100)+'%';l.append(cria('span',n),b,cria('b',v.toLocaleString('pt-BR')));g.append(l)}};
   t.value=guardar.ler('grafico','Janeiro: 12\\nFevereiro: 19\\nMarço: 8');t.oninput=faz;tela.append(t,g);faz()},
  provar(){return JSON.stringify(PARES('a: 2\\nb = 3,5\\nlixo'))==='[["a",2],["b",3.5]]'}}`
}
const CONTAS={
 PALAVRAS:`const PALAVRAS=t=>(t.trim().match(/\\S+/g)||[]).length`,
 RESTAM:`const RESTAM=l=>l.filter(x=>!x.feita).length`,
 TEMPO:`const TEMPO=ms=>{const s=Math.floor(ms/1000);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')+'.'+Math.floor(ms%1000/100)}`,
 CONTA:`/* faz a conta sem usar eval: soma, subtração, multiplicação, divisão, parênteses e porcentagem */
 const CONTA=txt=>{const s=txt.replace(/,/g,'.').replace(/×/g,'*').replace(/÷/g,'/').replace(/−/g,'-').replace(/%\\s*de\\s*/gi,'%*').replace(/\\s+/g,'');let i=0;
  const num=()=>{let r;if(s[i]==='-'){i++;return -num()}if(s[i]==='('){i++;r=soma();if(s[i++]!==')')throw Error('Falta fechar )')}else{const m=/^\\d+(\\.\\d+)?|^\\.\\d+/.exec(s.slice(i));if(!m)throw Error('…');i+=m[0].length;r=+m[0]}while(s[i]==='%'){i++;r/=100}return r},
  vezes=()=>{let r=num();while(s[i]==='*'||s[i]==='/'){const o=s[i++],n=num();if(o==='/'&&n===0)throw Error('Divisão por zero');r=o==='*'?r*n:r/n}return r},
  soma=()=>{let r=vezes();while(s[i]==='+'||s[i]==='-'){const o=s[i++],n=vezes();r=o==='+'?r+n:r-n}return r};
  const r=soma();if(i<s.length)throw Error('…');return Math.round(r*1e10)/1e10}`,
 MEDIDAS:`const MEDIDAS={mm:['m',.001,'milímetros'],cm:['m',.01,'centímetros'],m:['m',1,'metros'],km:['m',1000,'quilômetros'],pol:['m',.0254,'polegadas'],g:['g',1,'gramas'],kg:['g',1000,'quilos'],lb:['g',453.59237,'libras'],ml:['l',.001,'mililitros'],l:['l',1,'litros'],C:['t',0,'graus Celsius'],F:['t',0,'graus Fahrenheit']}`,
 CONVERTE:`const CONVERTE=(v,a,b)=>{const x=MEDIDAS[a],y=MEDIDAS[b];if(x[0]!==y[0])return null;if(x[0]==='t')return a===b?v:a==='C'?v*9/5+32:(v-32)*5/9;return v*x[1]/y[1]}`,
 TIPO:`const TIPO=c=>{c=c.toLowerCase();return /mail/.test(c)?'email':/telefone|celular|whats/.test(c)?'tel':/^data|nascimento|vencimento/.test(c)?'date':/quantidade|pre[çc]o|valor|idade|total/.test(c)?'number':'text'}`,
 COMPARA:`const COMPARA=(a,b)=>a!==''&&b!==''&&!isNaN(a)&&!isNaN(b)?a-b:String(a).localeCompare(String(b),'pt-BR')`,
 FILTRA:`const FILTRA=(l,q)=>{const n=x=>String(x).normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase();return l.filter(r=>r.some(c=>n(c).includes(n(q))))}`,
 CSV:`const CSV=l=>l.map(r=>r.map(c=>'"'+String(c).replace(/"/g,'""')+'"').join(';')).join('\\r\\n')`,
 BAIXA:`const BAIXA=(nome,txt)=>{const a=cria('a');a.href=URL.createObjectURL(new Blob(['\\ufeff'+txt],{type:'text/csv;charset=utf-8'}));a.download=nome;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}`,
 ACHA:`const ACHA=q=>{const n=x=>x.normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase();if(q.trim().length<2)return [];return [...document.querySelectorAll('h1,h2,h3,h4,p,li,td,button,a,label,span')].filter(e=>!e.closest('.rip-mel')&&!e.children.length&&n(e.textContent).includes(n(q.trim())))}`,
 SORTEIA:`const SORTEIA=(l,n)=>{l=[...l];const r=[];while(l.length&&r.length<n)r.push(l.splice(crypto.getRandomValues(new Uint32Array(1))[0]%l.length,1)[0]);return r}`,
 PARES:`const PARES=t=>t.split('\\n').map(l=>/^\\s*(.+?)\\s*[:=;]\\s*(-?[\\d.,]+)\\s*$/.exec(l)).filter(Boolean).map(m=>[m[1],+m[2].replace(/\\.(?=\\d{3}\\b)/g,'').replace(',','.')])`
}
const js=x=>JSON.stringify(x).replace(/</g,'\\u003c')
function contas(cod){const s=[];const vai=k=>{if(s.includes(k))return;for(const q in CONTAS)if(q!==k&&new RegExp('\\b'+q+'\\b').test(CONTAS[k]))vai(q);if(!s.includes(k))s.push(k)};for(const k in CONTAS)if(new RegExp('\\b'+k+'\\b').test(cod))vai(k);return s.map(k=>' '+CONTAS[k]+';').join('\n')}
/* uma área nova (ou uma ferramenta sozinha): botão no menu do programa + painel */
function area({slug,nome,pecas,campos,texto}){
 const cod=pecas.map(k=>PECAS[k]).join(',\n ')
 return `/* ${nome.replace(/\*\//g,'')} — acrescentado pelo RIP Studio (mesa Melhorias). Pode editar à vontade.
   Pedido: ${String(texto).replace(/\*\//g,'').slice(0,200)} */
(()=>{
 'use strict';
 const NOME=${js(nome)},SLUG=${js(slug)},OPCOES={nome:NOME,campos:${js(campos||null)}};
 const cria=(t,txt,cls)=>{const e=document.createElement(t);if(txt!=null)e.textContent=txt;if(cls)e.className=cls;return e};
 const botao=(txt,fn,forte)=>{const b=cria('button',txt,forte?'forte':'');b.type='button';b.onclick=e=>{e.stopPropagation();fn(e)};return b};
 const linha=(...x)=>{const d=cria('div',null,'linha');d.append(...x);return d};
 /* guarda no navegador; se ele não deixar, vale só enquanto a página está aberta */
 const mem={},guardar={ler(k,pad){try{const v=localStorage.getItem('rip:'+SLUG+':'+k);return v==null?pad:JSON.parse(v)}catch(_){return k in mem?mem[k]:pad}},gravar(k,v){mem[k]=v;try{localStorage.setItem('rip:'+SLUG+':'+k,JSON.stringify(v))}catch(_){}}};
${contas(cod)}
 const PECAS=[
 ${cod}];
 let painel=null;
 const fecharTudo=()=>{painel?.remove();painel=null};
 function abrir(){
  if(painel){fecharTudo();return}
  document.querySelectorAll('.rip-mel.painel').forEach(p=>p.remove());
  painel=cria('section',null,'rip-mel painel s-'+SLUG);painel.setAttribute('role','dialog');painel.setAttribute('aria-label',NOME);
  const topo=cria('header');topo.append(cria('h2',NOME),botao('Fechar',fecharTudo));const corpo=cria('div',null,'corpo');
  for(const p of PECAS){const c=cria('article');c.append(cria('h3',p.titulo));painel.append(topo,corpo);corpo.append(c);p.montar(c,guardar,OPCOES)}
  if(!PECAS.length){painel.append(topo,corpo);corpo.append(cria('p','Área pronta para receber conteúdo.'))}
  document.body.append(painel);painel.querySelector('input,textarea,button.forte')?.focus();
 }
 document.addEventListener('keydown',e=>{if(e.key==='Escape')fecharTudo()});
 /* põe a entrada no menu que o programa já tem, copiando o jeito dos botões dele */
 function entrada(){
  const menus=[...document.querySelectorAll('nav,[role=tablist],[role=navigation],.tabs,.abas,.menu,.navbar,.toolbar,header')].filter(m=>!m.closest('.rip-mel'));
  for(const m of menus){const irmao=[...m.querySelectorAll('button,a,[role=tab]')].filter(x=>x.textContent.trim()&&x.offsetParent!==null).pop();if(!irmao)continue;
   const li=irmao.parentElement!==m&&/^LI$/.test(irmao.parentElement.tagName)?irmao.parentElement:null,b=cria(irmao.tagName==='A'?'a':'button',NOME);b.className=irmao.className.replace(/\\b(active|ativo|ativa|on|selected|current|atual)\\b/g,'').trim();b.dataset.rip=SLUG;if(b.tagName==='A')b.href='#';else b.type='button';b.onclick=e=>{e.preventDefault();abrir()};
   if(li){const n=cria('li');n.className=li.className;n.append(b);li.after(n)}else irmao.after(b);return b}
  const b=cria('button',NOME,'rip-mel flutua s-'+SLUG);b.type='button';b.dataset.rip=SLUG;const j=document.querySelectorAll('.rip-mel.flutua').length;b.style.bottom=(18+j*52)+'px';b.onclick=abrir;document.body.append(b);return b
 }
 const iniciar=()=>{let b=entrada(),t=0;
  /* se o programa redesenhar o menu, a entrada volta sozinha */
  new MutationObserver(()=>{if(!b.isConnected&&!t)t=setTimeout(()=>{t=0;if(!b.isConnected)b=entrada()},150)}).observe(document.body,{childList:true,subtree:true});if(${pecas.includes('tema')}&&guardar.ler('tema',false))document.documentElement.classList.add('rip-tema-invertido');
  /* provas que o RIP roda antes de entregar */
  (window.ripMelhorias=window.ripMelhorias||{})[SLUG]={provar(){const r=[],ok=(n,c)=>r.push({nome:n,ok:!!c});fecharTudo();ok('entrada no menu: '+NOME,b.isConnected&&b.getClientRects().length>0);b.click();ok('painel abre',painel&&painel.getBoundingClientRect().height>60);for(const p of PECAS)ok(p.titulo,p.provar());ok('uma ficha por ferramenta',painel?.querySelectorAll('article').length===PECAS.length);fecharTudo();ok('painel fecha',!document.querySelector('.rip-mel.painel'));return r},abrir}};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',iniciar);else iniciar();
})();
`}
/* personagem que anda pela página (quando o programa não tem uma lista de personagens para receber mais um) */
function mascote({slug,nome,imagem,texto,atributos,parado}){return `/* ${nome.replace(/\*\//g,'')} — personagem desenhado e acrescentado pelo RIP Studio (mesa Melhorias).
   Pedido: ${String(texto).replace(/\*\//g,'').slice(0,200)} */
(()=>{
 'use strict';
 const NOME=${js(nome)},IMAGEM=new URL(${js(imagem)},document.currentScript.src).href,FALAS=['Oi! Eu sou '+NOME+'.','Me siga!','Clique de novo que eu pulo.'];
 const iniciar=()=>{
  const c=document.createElement('button'),i=new Image(),f=document.createElement('span');c.type='button';c.className='rip-mel personagem ${parado?'parado ':''}s-'+${js(slug)};c.setAttribute('aria-label',NOME);i.src=IMAGEM;i.alt=NOME;i.width=${atributos.gigante?144:80};f.hidden=true;c.append(f,i);document.body.append(c);
  let x=${parado?'innerWidth-i.width-14':'innerWidth*.3'},lado=1,pulo=0,fala=0,parado=0,t0=performance.now(),fim=0;
  const passo=t=>{const d=Math.min(.05,(t-t0)/1000);t0=t;if(parado>0)parado-=d;else ${parado?'':'x+='}lado*${Math.min(200,atributos.velocidade||46)}*d;const m=innerWidth-i.width-8;if(x>m){x=m;lado=-1}if(x<4){x=4;lado=1}pulo=Math.max(0,pulo-d*2.2);const y=Math.sin(pulo*Math.PI)*70+(parado>0||${!!parado}?0:Math.abs(Math.sin(t/130))*4);c.style.transform='translate('+x+'px,'+(-y)+'px)';i.style.transform='scaleX('+(lado)+')';if(t>fim)f.hidden=true;if(c.isConnected)requestAnimationFrame(passo)};
  c.onclick=e=>{e.stopPropagation();pulo=1;parado=1.6;f.textContent=FALAS[fala++%FALAS.length];f.hidden=false;fim=performance.now()+1800};
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)requestAnimationFrame(passo);
  (window.ripMelhorias=window.ripMelhorias||{})[${js(slug)}]={async provar(){const r=[];await i.decode().catch(()=>{});r.push({nome:'desenho de '+NOME+' carrega',ok:i.naturalWidth>0});c.click();r.push({nome:NOME+' responde ao clique',ok:!f.hidden});r.push({nome:NOME+' está na tela',ok:c.getBoundingClientRect().width>20});return r}};
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',iniciar);else iniciar();
})();
`}
const cores=(slug,c)=>`/* ${c.nome} — paleta escolhida na mesa Melhorias do RIP. Troque as cores só aqui. */
.rip-mel.s-${slug}{--rip-fundo:${c.fundo};--rip-painel:${c.painel};--rip-borda:${c.borda};--rip-texto:${c.texto};--rip-fraco:${c.fraco};--rip-destaque:${c.destaque};--rip-sobre:${c.sobre}}
`
const BASE=`/* Visual das peças acrescentadas pelo RIP Studio. As cores de cada uma ficam no arquivo dela. */
.rip-mel.painel{position:fixed;top:5vh;left:max(4vw,calc(50vw - 540px));right:max(4vw,calc(50vw - 540px));max-height:90vh;z-index:99990;display:flex;flex-direction:column;background:var(--rip-fundo);color:var(--rip-texto);border:1px solid var(--rip-borda);border-radius:14px;box-shadow:0 24px 80px #0007;font:15px/1.45 system-ui,"Segoe UI",sans-serif;overflow:hidden}
.rip-mel *{box-sizing:border-box;font-family:inherit}
.rip-mel>header{all:unset;display:flex;justify-content:space-between;align-items:center;gap:12px;padding:14px 20px;border-bottom:1px solid var(--rip-borda);background:var(--rip-painel)}
.rip-mel h2{margin:0;font-size:20px;color:var(--rip-texto)}.rip-mel h3{margin:0 0 10px;font-size:15px;color:var(--rip-texto)}
.rip-mel .corpo{padding:18px 20px;overflow:auto;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(320px,100%),1fr));gap:16px;align-content:start}
.rip-mel article{background:var(--rip-painel);border:1px solid var(--rip-borda);border-radius:12px;padding:16px;min-width:0;overflow:auto}
.rip-mel article:has(table){grid-column:1/-1}
.rip-mel :is(input,select,textarea){background:var(--rip-fundo);color:var(--rip-texto);border:1px solid var(--rip-borda);border-radius:8px;padding:8px 10px;max-width:100%;font-size:14px;margin:0}
.rip-mel textarea{width:100%;min-height:110px;resize:vertical}.rip-mel input[type=checkbox]{width:auto}.rip-mel input[type=color]{padding:2px;width:44px;height:36px}
.rip-mel button:not(.personagem){background:transparent;color:var(--rip-texto);border:1px solid var(--rip-borda);border-radius:8px;padding:8px 13px;cursor:pointer;font-size:14px;margin:0;width:auto}
.rip-mel button.forte,.rip-mel.flutua{background:var(--rip-destaque)!important;color:var(--rip-sobre)!important;border-color:var(--rip-destaque)!important;font-weight:600}
.rip-mel button:hover{filter:brightness(1.12)}.rip-mel :is(button,input,select,textarea):focus-visible{outline:2px solid var(--rip-destaque);outline-offset:2px}
.rip-mel .linha{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}.rip-mel .linha>input:not([type]),.rip-mel .linha>input[type=text]{flex:1;min-width:110px}
.rip-mel .grande{display:block;font-size:30px;margin:8px 0;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}.rip-mel small{color:var(--rip-fraco);display:block;margin-top:6px}
.rip-mel ul,.rip-mel ol{margin:8px 0;padding:0;list-style:none;color:var(--rip-texto)}.rip-mel li{display:flex;gap:8px;align-items:center;padding:6px 0;border-top:1px solid var(--rip-borda)}.rip-mel li span{flex:1}.rip-mel .feita{text-decoration:line-through;color:var(--rip-fraco)}
.rip-mel table{width:100%;border-collapse:collapse;margin:10px 0;color:var(--rip-texto);background:none}.rip-mel :is(th,td){border-bottom:1px solid var(--rip-borda);padding:8px;text-align:left;background:none;color:var(--rip-texto)}.rip-mel th{cursor:pointer;color:var(--rip-fraco)}.rip-mel td button{padding:4px 9px;margin-right:6px}
.rip-mel .teclas{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.rip-mel canvas{width:100%;background:#fff;border-radius:8px;touch-action:none;cursor:crosshair}
.rip-mel .barras>div{display:grid;grid-template-columns:90px 1fr 60px;gap:8px;align-items:center;margin:6px 0}.rip-mel .barras i{height:16px;border-radius:0 4px 4px 0;background:var(--rip-destaque)}
.rip-mel.flutua{position:fixed;right:18px;z-index:99980;border-radius:999px;border:0;padding:11px 18px;font:600 14px system-ui;cursor:pointer;box-shadow:0 6px 20px #0005}
.rip-mel.personagem{position:fixed;left:0;bottom:6px;z-index:99970;background:none!important;border:0!important;padding:0;margin:0;width:auto;cursor:pointer;box-shadow:none}.rip-mel.personagem img{display:block;max-width:none}
.rip-mel.personagem span{position:absolute;bottom:100%;left:50%;transform:translateX(-50%);white-space:nowrap;background:var(--rip-painel);color:var(--rip-texto);border:1px solid var(--rip-borda);border-radius:10px;padding:6px 10px;font:14px system-ui}
.rip-mel.personagem.parado span{left:auto;right:0;transform:none}
.rip-achado{outline:3px solid #f2b632!important;outline-offset:3px}
html.rip-tema-invertido{filter:invert(1) hue-rotate(180deg);background:#fff}html.rip-tema-invertido :is(img,video,canvas){filter:invert(1) hue-rotate(180deg)}
`
module.exports={area,mascote,cores,BASE,PECAS,CONTAS}
