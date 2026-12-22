'use strict'
/* RIP · MESAS — entende o pedido escrito em português e vira uma lista do que acrescentar.
   Um classificador de palavras (Bayes) começa com exemplos do RIP e aprende com cada pedido confirmado, inclusive com
   pedaços de palavras: assim "bichinhos", "criaturinha" ou um nome novo caem no grupo certo sem estar na lista. */
const fs=require('fs'),p=require('path'),T=require('./texto.cjs')
const norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
const FERR={
 notas:['Bloco de notas','notas anotacao anotacoes bloco lembrete rascunho escrever texto diario'],
 tarefas:['Lista de tarefas','tarefa tarefas afazeres checklist pendencias lista fazer compras'],
 contador:['Contador','contador contar contagem pontos placar pontuacao somar cliques'],
 cronometro:['Cronômetro','cronometro timer temporizador tempo pomodoro minutos alarme regressiva'],
 calculadora:['Calculadora','calculadora calcular conta contas calculo soma porcentagem desconto'],
 conversor:['Conversor de medidas','conversor converter conversao unidade unidades medidas metros quilos celsius polegadas'],
 cadastro:['Cadastro','cadastro cadastrar registrar registro fichas clientes produtos estoque agenda contatos fornecedores tabela pedidos vendas controle funcionarios alunos'],
 busca:['Busca na página','busca buscar pesquisa pesquisar procurar localizar filtro encontrar'],
 sorteio:['Sorteio','sorteio sortear aleatorio dado dados roleta rifa'],
 relogio:['Relógio','relogio hora horas data calendario'],
 desenho:['Área de desenho','desenhar rabiscar pintar quadro pincel canvas lousa'],
 tema:['Tema claro e escuro','tema escuro claro noturno dark modo contraste'],
 exportar:['Exportar planilha','exportar planilha csv excel baixar download'],
 grafico:['Gráfico de barras','grafico graficos barras estatistica dashboard painel indicadores']
}
const EXEMPLOS={
 personagem:'personagem personagens monstro monstros inimigo inimigos heroi herois heroina chefe chefao boss npc guerreiro mago bruxa dragao goblin orc zumbi esqueleto criatura bicho bichinho animal mascote pet slime aranha lobo fantasma cavaleiro guardiao vilao robo alienigena boneco jogador guarda soldado aliado capanga demonio anjo vampiro golem gigante cobra morcego planta',
 objeto:'item itens objeto objetos decoracao movel moveis estatua fonte mesa cadeira trono bau tocha lampada estante cristal bandeira arvore vaso armadilha arma espada pocao tesouro cenario enfeite carta fase nivel mapa produto',
 area:'aba abas tela telas pagina paginas secao area areas espaco menu janela painel modulo sessao mesa bancada setor categoria',
 ferramenta:Object.values(FERR).map(f=>f[1]).join(' ')+' ferramenta botao funcao recurso utilitario'
}
// tudo que o desenhista sabe desenhar também serve de exemplo
{const A=require('./arte.cjs'),junta=(k,l)=>{EXEMPLOS[k]=[...new Set((EXEMPLOS[k]+' '+l).split(' '))].join(' ')};junta('personagem',Object.values(A.PLANO).join(' '));junta('objeto',Object.values(A.SINON).join(' '))}
const TIPOS=Object.keys(EXEMPLOS)
const VAZIAS=new Set('o a os as um uma uns umas de do da dos das em no na nos nas para pra por com sem que e ou eu ele ela meu minha seu sua este esta esse essa isso ao aos mais tambem ter tenha tem quero queria gostaria preciso coloque colocar adicione adicionar acrescente acrescentar crie criar faca fazer inclua incluir ponha por novo nova novos novas outro outra bem muito favor programa jogo app site dentro onde quando possa poder seja ser igual tipo chamado chamada'.split(' '))
const palavras=s=>norm(s).split(/[^a-z0-9]+/).filter(w=>w.length>1&&!VAZIAS.has(w))
const tracos=w=>{const o=['='+w];if(w.length>4){o.push('^'+w.slice(0,4));for(let i=0;i<w.length-3;i++)o.push('~'+w.slice(i,i+4))}return o}
class Memoria{
 constructor(arq){this.arq=arq;this.c={};this.t={};for(const g of [...TIPOS,...Object.keys(FERR).map(k=>'f:'+k)]){this.c[g]={};this.t[g]=0;for(const w of (g.startsWith('f:')?FERR[g.slice(2)][1]:EXEMPLOS[g]).split(' '))this.soma(g,w,g==='ferramenta'?.6:1)}
  this.usos=[];try{this.usos=JSON.parse(fs.readFileSync(arq,'utf8')).usos||[]}catch{};for(const u of this.usos)for(const w of u.w)this.soma(u.g,w,1.5)}
 soma(g,w,k){if(!this.c[g])return;for(const t of tracos(w)){const v=(t[0]==='='?3:t[0]==='^'?1:.5)*k;this.c[g][t]=(this.c[g][t]||0)+v;this.t[g]+=v}}
 nota(g,ws){let r=0;const n=this.t[g]+400;for(const w of ws){let m=0;for(const t of tracos(w))m+=(t[0]==='='?1:t[0]==='^'?.5:.25)*Math.log(((this.c[g][t]||0)+.08)/n*400);r+=m}return r}
 escolher(gs,ws){if(!ws.length)return null;const l=gs.map(g=>[g,this.nota(g,ws)]).sort((a,b)=>b[1]-a[1]);const z=l.reduce((a,[,s])=>a+Math.exp(Math.max(-40,(s-l[0][1])*.8)),0);return {id:l[0][0],certeza:1/z,ordem:l.map(x=>x[0])}}
 aprender(g,texto){if(!this.c[g])return;const w=palavras(texto).slice(0,12);if(!w.length)return;w.forEach(x=>this.soma(g,x,1.5));this.usos.push({g,w});this.salvar()}
 salvar(){this.usos=this.usos.slice(-400);if(this.arq){fs.mkdirSync(p.dirname(this.arq),{recursive:true});fs.writeFileSync(this.arq,JSON.stringify({schema:'rip-pedidos/1',usos:this.usos}))}}
 /* desfazer uma melhoria também tira o que ela ensinou */
 esquecer(l){for(const u of l){const i=this.usos.findIndex(x=>JSON.stringify(x)===JSON.stringify(u));if(i>=0){this.usos.splice(i,1);u.w.forEach(w=>this.soma(u.g,w,-1.5))}}if(l.length)this.salvar()}
}
const maiusc=s=>s.replace(/(^|\s)([a-zà-ÿ])(?=[a-zà-ÿ]{2})/g,(m,a,b)=>a+b.toUpperCase()).replace(/\b(De|Da|Do|Das|Dos|Com|Em|No|Na)\b/g,x=>x.toLowerCase())
const NUM={um:1,uma:1,dois:2,duas:2,tres:3,quatro:4,cinco:5}
/* número ligado a uma palavra: "vida 200", "200 de vida", "vida de 200" */
function numero(s,re){const a=new RegExp('(?:'+re+')\\s*(?:de|=|:|com|igual a)?\\s*(\\d+(?:[.,]\\d+)?)').exec(s)||new RegExp('(\\d+(?:[.,]\\d+)?)\\s*(?:de|pontos de)?\\s*(?:'+re+')').exec(s);return a?+a[1].replace(',','.'):null}
function atributos(t){
 const s=norm(t),a={},v={vida:'vida|hp|saude|resistencia',ataque:'ataque|dano|forca|atk',velocidade:'velocidade|rapidez',preco:'moedas?|preco|custando|custa|valor|reais|ouro',defesa:'defesa|armadura',xp:'xp|experiencia'}
 for(const k in v){const n=numero(s,v[k]);if(n!=null)a[k]=n}
 if(/\bgratis|de graca|gratuito/.test(s))a.preco=0
 if(/(2|duas|dois)\s*(x|vezes)|dobro|gigante|enorme|muito grande/.test(s))a.gigante=true
 if(/\b(chefe|chefao|boss)\b/.test(s))a.chefe=true
 const m=/\b(vermelh|laranja|amarel|dourad|verde|ciano|azul|rox|lilas|rosa|marrom|pret|branc|cinz)\w*/.exec(s);if(m)a.cor=m[0]
 return a
}
/* nome próprio: entre aspas, depois de "chamado", ou o substantivo com o que o descreve */
function nomeDe(t,tipo){
 let m=/["“”'‘’]([^"“”'‘’]{2,40})["“”'‘’]/.exec(t);if(m)return m[1].trim()
 m=/\b(?:chamad[oa]s?|de nome|com (?:o )?nome(?: de)?|nome:)\s+(?!e\s)([^,.;:]{2,40}?)(?=\s+(?:com|que|para|pra|e|de cor|custando)\b|[,.;:]|$)/i.exec(t);if(m)return m[1].trim()
 let r=t.replace(/^[\s,]*(?:por favor,?\s*)?(?:eu\s+)?(?:quero|queria|gostaria(?: de)?|preciso(?: de)?|coloque|colocar|adicione|adicionar|acrescente|acrescentar|crie|criar|fa[çc]a|fazer|inclua|incluir|ponha|bote|tenha|ter|mais)\s+(?:que tenha\s+|de\s+)?/i,'').replace(/^(?:colocar|adicionar|acrescentar|criar|fazer|incluir)\s+/i,'').replace(/^(?:mais\s+)?(?:um|uma|uns|umas|o|a|os|as|dois|duas|tr[êe]s|\d+)\s+/i,'').replace(/^(?:nov[oa]s?|outr[oa]s?)\s+/i,'')
 if(tipo==='area'){m=/^(?:aba|tela|p[áa]gina|se[çc][ãa]o|[áa]rea|espa[çc]o|janela|painel|m[óo]dulo|mesa|setor|menu)\s+(?:nov[oa]\s+)?(?:de\s+|do\s+|da\s+|para\s+(?:o\s+|a\s+)?)?([^,.;:]+?)(?=\s+(?:com|que|onde|e um|e uma|para|pra)\b|[,.;:]|$)/i.exec(r);return m?maiusc(m[1].trim()).slice(0,32):null}
 r=r.replace(/^(?:personagem|monstro|inimigo|her[óo]i|chefe|chef[ãa]o|boss|npc|criatura|item|objeto|decora[çc][ãa]o|m[óo]vel|mascote)\s+(?:de\s+|do tipo\s+)?(?=[A-Za-zÀ-ÿ])(?!com\b|que\b|e\b|gigante\b|forte\b)/i,'')
 m=/^([^,.;:]+?)(?=\s+(?:com|que|para|pra|custando|por|e|na|no|de cor|grande|gigante|enorme|forte|de gra[çc]a|gr[áa]tis|2x|duas|em|igual)\b|[,.;:!?]|\s*$)/i.exec(r)
 return m?maiusc(m[1].trim().split(/\s+/).slice(0,4).join(' ')).slice(0,32):null
}
function campos(t){
 const m=/\b(?:com|campos?:?|contendo|tendo|de)\s+((?:[a-zà-ÿ /-]+,\s*)*[a-zà-ÿ /-]+\s+e\s+[a-zà-ÿ /-]+|(?:[a-zà-ÿ /-]+,\s*)+[a-zà-ÿ /-]+)/i.exec(t.replace(/^.*?\b(cadastr\w*|registr\w*|fichas?|controle|tabela|agenda|estoque)\b/i,'$1'));if(!m)return null
 const l=m[1].replace(/^.*?\b(?:com|campos?|contendo)\s+/i,'').split(/,|\s+e\s+/i).map(x=>x.trim().replace(/^(?:o|a|os|as|um|uma|com|de)\s+/i,'')).filter(x=>x&&x.length<26&&!/\b(bot[ãa]o|busca|exportar|planilha|gr[áa]fico|lista|calculadora|cron[ôo]metro|notas)\b/i.test(x));return l.length>1?l.slice(0,8).map(x=>x[0].toUpperCase()+x.slice(1)):null
}
function partes(t){
 // separa pedidos: ponto, ponto e vírgula, linha nova, "e um…", "e também…"; não quebra lista de campos nem texto entre aspas
 const g=[];t=t.replace(/["“][^"”]*["”]/g,x=>{g.push(x);return '\u0001'+(g.length-1)+'\u0002'})
 const volta=x=>x.replace(/\u0001(\d+)\u0002/g,(m,i)=>g[i]).trim(),o=[]
 for(const f of t.split(/[;\n]+|\.(?=\s|$)/))f.split(/,?\s+(?:e|mais|além de|tamb[ée]m)\s+(?:tamb[ée]m\s+|mais\s+)?(?=(?:um|uma|outro|outra|dois|duas|tr[êe]s)\s)|,\s*(?=(?:um|uma|outro|outra)\s)/i).map(volta).filter(x=>palavras(x).length).forEach((x,i)=>o.push({t:x,junto:i>0}))
 return o
}
function ferramentas(mem,t){
 const ws=palavras(t),out=new Map(),achou=new Map()
 for(const w of ws)for(const k in FERR){const l=FERR[k][1].split(' ');if(l.includes(w)||w.length>5&&l.some(x=>x.length>4&&(T.distancia(x,w,1)<=1||x.slice(0,6)===w.slice(0,6)&&w.length>6))){const v=l.indexOf(w)>=0&&l.indexOf(w)<3?2:1,q=achou.get(w)||[];q.push([k,v]);achou.set(w,q)}}
 for(const q of achou.values()){const m=Math.max(...q.map(x=>x[1]));for(const [k,v] of q)if(v===m)out.set(k,Math.max(out.get(k)||0,v))}
 // palavra que serve a duas ferramentas fica com a mais forte
 const ap=mem.usos.filter(u=>u.g.startsWith('f:')).filter(u=>u.w.some(w=>ws.includes(w)));for(const u of ap)if(!out.size)out.set(u.g.slice(2),1)
 let l=[...out]
 if(out.has('cadastro'))l=l.filter(([k])=>!['contador','tarefas','relogio','sorteio','notas'].includes(k)||new RegExp(k.slice(0,6)).test(norm(t)))
 l=l.map(x=>x[0]);return l.includes('cadastro')?l.filter(k=>k!=='exportar'&&k!=='busca'):l /* o cadastro já vem com busca e planilha */
}
/* devolve [{tipo,nome,texto,ferramentas?,campos?,atributos,certeza,opcoes}] */
function interpretar(texto,mem=new Memoria()){
 if(typeof texto!=='string'||texto.trim().length<3)throw Error('Escreva o que você quer acrescentar.')
 const itens=[];for(let {t,junto} of partes(texto.slice(0,3000)).slice(0,8)){t=t.replace(/^\s*(?:e\s+)?(?:eu\s+)?(?:quero|queria|gostaria|preciso|quer)\s+(?:de\s+)?que\s+(?:o\s+\w+\s+)?(?:tenha|tivesse|exista|coloque|crie|adicione|fa[çc]a)\s+/i,'')
  const ws=palavras(t),cab=palavras(t.split(/\b(?:com|que|para|pra|onde)\b/i)[0]).slice(0,5),e=mem.escolher(TIPOS,cab.length?[cab[0],...cab]:ws),n=norm(t),fs_=ferramentas(mem,t);let tipo=e.id
  // a primeira palavra de peso manda ("aba de clientes", "ferramenta de…", "personagem…")
  const pri=cab.find(w=>TIPOS.some(k=>EXEMPLOS[k].split(' ').includes(w)));if(pri){const c=TIPOS.filter(k=>EXEMPLOS[k].split(' ').includes(pri));if(c.length===1)tipo=c[0];else if(c.includes('area')&&/^(mesa|painel)$/.test(pri))tipo=fs_.length||/\bmesa\s+(?:nova\s+)?(?:de|para|com|chamada|do|da)\b/.test(n)&&!/madeira|pedra|decora/.test(n)?'area':'objeto'}
  if(tipo==='ferramenta'&&!fs_.length){const f=mem.escolher(Object.keys(FERR).map(k=>'f:'+k),ws);if(f&&f.certeza>.45)fs_.push(f.id.slice(2))}
  if(junto&&tipo!=='area'&&fs_.length&&itens.at(-1)?.tipo==='area'&&!/^\s*(outr|nov|mais)/.test(n)){const a=itens.at(-1);a.ferramentas=[...new Set([...a.ferramentas,...fs_])].filter((k,x,l)=>!l.includes('cadastro')||k!=='exportar'&&k!=='busca');a.texto+=' e '+t;const c=campos(t);if(c)a.campos=c;continue}
  const q=/^\s*(?:quero|crie|adicione|acrescente|coloque)?\s*(\d|dois|duas|tr[eê]s|quatro|cinco)\s/i.exec(t),qtd=q?Math.min(5,+q[1]||NUM[norm(q[1])]||1):1
  const base={tipo,texto:t,atributos:atributos(t),certeza:Math.round(e.certeza*100)/100,opcoes:e.ordem};let nome=nomeDe(t,tipo)
  if(tipo==='area'){base.ferramentas=fs_;base.campos=campos(t);if(!nome||palavras(nome).length===0)nome=fs_[0]?FERR[fs_[0]][0]:'Nova área'}
  if(tipo==='ferramenta'){base.ferramentas=fs_.slice(0,3);base.campos=campos(t);const c=/["“]|chamad/.test(t);nome=c&&nome?nome:fs_[0]==='cadastro'&&nome&&palavras(nome).length?nome:fs_[0]?FERR[fs_[0]][0]:nome}
  if(!nome)nome=tipo==='personagem'?'Criatura do RIP':'Novidade do RIP'
  for(let i=0;i<(tipo==='personagem'||tipo==='objeto'?qtd:1);i++)itens.push({...base,nome:i?nome+' '+(i+1):nome})
 }
 if(!itens.length)throw Error('Não entendi o pedido. Diga o que é (personagem, objeto, ferramenta ou área) e como deve ser.')
 return itens
}
module.exports={interpretar,Memoria,FERR,TIPOS,palavras,campos,norm,partes}
