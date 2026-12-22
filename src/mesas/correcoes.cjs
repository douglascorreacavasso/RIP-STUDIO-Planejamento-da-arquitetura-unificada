'use strict'
/* RIP · MESAS — entende CORREÇÃO: "o polvo era para ser 5 vezes maior", "esse cenário vira um cômodo", "não posso apagar as portas".
   Para cada frase descobre de quem se fala (inclusive "ele", "esse", "dele"), o que muda e quanto. Vale para qualquer lista de coisas
   com nome e descrição; o que cada programa sabe fazer com a mudança fica com quem escreve (mod Unity, listas do código). */
const {norm}=require('./pedido.cjs'),T=require('./texto.cjs')
const NUM={um:1,uma:1,dois:2,duas:2,tres:3,quatro:4,cinco:5,seis:6,sete:7,oito:8,nove:9,dez:10,vinte:20,cem:100,mil:1000,quinhentos:500},N='(\\d+(?:[.,]\\d+)?|'+Object.keys(NUM).join('|')+')',VEZ=N+'\\s*(?:x\\b|vez(?:es)?)',val=x=>NUM[x]??+String(x).replace(',','.')
const VAZ=new Set('o a os as um uma de do da dos das em no na nos nas para pra por com sem que e ou ele ela eles elas dele dela esse essa este esta aquele aquela isso ali aqui la ja era ser foi vai tem ter muito mais menos no caso exemplo item itens jogo proprio criada pelo rip quando quem gratis desde inicio normal mesmo vezes maior monstro personagem porta carta sala chefe'.split(' '))
const CRIA=/^\s*(?:e\s+|tambem\s+)*(?:(?:eu\s+)?(?:quero|queria|crie|criar|adicion\w*|acrescent\w*|coloque|colocar|inclua|faca|ponha|preciso(?: de)?)\s+)?(?:mais\s+)?(?:um|uma|uns|umas|outr[oa]s?|nov[oa]s?)\s/ /* pede coisa nova */
const cria=f=>!/^\s*é\s/i.test(f)&&CRIA.test(norm(f))
const pal=s=>norm(s).split(/[^a-z0-9]+/).filter(Boolean),raiz=w=>w.replace(/(oes|aes)$/,'ao').replace(/s$/,'').replace(/(ona|ao|inha|inho|zinha|zinho)$/,'')
/* frases, guardando as que dependem da anterior */
const frases=t=>t.replace(/([a-zà-ÿ0-9)])\s*\n+/gi,'$1. ').split(/(?<=[.!?;])\s+/).map(x=>x.trim()).filter(x=>pal(x).length)
/* coisas = [{id,nome,texto,classe,grande}] · devolve função que diz de quem a frase fala */
function dono(coisas){
 const doc=coisas.map(c=>({c,que:new Set(pal(c.texto||'').slice(0,3).map(raiz)),nome:pal(c.nome.replace(/\(.*?\)/g,'')),so:pal(/\((.*?)\)/.exec(c.nome)?.[1]||'').map(raiz)/* versão entre parênteses: só vale se a frase disser qual */,forte:new Set(pal(c.nome.replace(/\(.*?\)/g,'')).filter(w=>!VAZ.has(w)).map(raiz)),fraca:new Set(pal(c.texto||'').filter(w=>w.length>3&&!VAZ.has(w)).map(raiz))})),df=w=>doc.filter(d=>d.forte.has(w)||d.fraca.has(w)).length
 return (f,usados)=>{const ws=pal(f),cab=ws.slice(0,9);let m=null;for(const d of doc){let n=0;const nn=d.nome.filter(w=>!/^d[aeo]s?$/.test(w));if(nn.length>1)for(let i=0;i<cab.length;i++){const s=ws.slice(i,i+nn.length+2).filter(w=>!/^d[aeo]s?$/.test(w));if(nn.every((w,k)=>s[k]===w))n+=9}
   for(const w of new Set(cab.map(raiz))){if(w.length<3||VAZ.has(w))continue;if(d.forte.has(w)||[...d.forte].some(z=>z.length>4&&w.length>4&&(z.startsWith(w)||w.startsWith(z)||T.distancia(z,w,1)<=1)))n+=5/df0(df(w));else if(d.que.has(w))n+=3/* a descrição começa dizendo o que ela é */;else if(d.fraca.has(w))n+=2.4/df0(df(w))}
   if(n&&d.so.length){const r=ws.map(raiz),i=r.indexOf(d.so[0]);n+=i>=0&&d.so.every((w,k)=>r[i+k]===w)&&!/ou sem/.test(ws.join(' '))?1:-3}if(d.c.grande&&/\b(grandao|grandona|chefao|gigante|chefe)\b/.test(norm(f))&&/\b(personagem|monstro|chefe|bicho)\b/.test(norm(f)))n+=4;if(n>(m?.n||0))m={c:d.c,n}}return m&&m.n>=2.3?m.c:null}
}
const df0=x=>Math.max(1,Math.min(3,x))
/* mudanças que uma frase pede */
function mudancas(f){
 const s=norm(f),o=[],m=(re)=>new RegExp(re).exec(s),poe=(op,x={})=>o.push({op,...x}),nega=/\bnao (precisa\w*|quero|e para|faz|faca|tem que)\b/.test(s);let r
 if((r=m(VEZ+'\\s*(maior|menor)\\b')))poe('escala',{fator:r[2]==='menor'?1/val(r[1]):val(r[1])});else if(m('\\bdobro (do|de) tamanho|tamanho dobrado'))poe('escala',{fator:2});else if(m('\\bmetade do tamanho'))poe('escala',{fator:.5});else if((r=m('\\b(?:tamanho|escala)\\s+(?:de\\s+)?'+VEZ)))poe('escala',{fator:val(r[1])})
 if(m('\\b(manter|mantem|mantenha|deixar?|deixe)\\b.*\\b(tamanho|assim|como (esta|ta)|igual)\\b')||m('^(ta |esta )?(beleza|perfeito|otimo|ficou (bom|boa|otimo|otima))\\b'))poe('manter')
 if(m('\\b(vira|virar|tem que ser|e|seja|como|num|em)\\b[^.]{0,30}\\b(comodo|sala|quarto)\\b')&&!nega)poe('comodo')
 else if(m('\\bparedes?\\b[^.]*\\b(masmorra|jogo)\\b[^.]*\\b(em volta|revest\\w*|ao redor)\\b'))poe('comodo')
 if(m('\\b(redimension\\w*|compar\\w*|ajust\\w* (o )?tamanho|medid\\w*)\\b')&&m('\\bportas?\\b')||m('\\bajust\\w* (o tamanho|a altura)\\b')||m('\\bporta\\b[^.]*\\bpassa\\w*\\b[^.]*\\b(muro|parede)\\b'))poe('medir')
 if(m('\\b(sentar|sentam|cadeiras?)\\b')){r=m(N+'\\s+(?:lugares|cadeiras|guerreiros|personagens|assentos)');poe('sentar',r?{lugares:val(r[1])}:{})}
 if(m('\\brelaxa\\w*|\\bdescans\\w*'))poe('descanso')
 if((r=m('\\b(?:recupera|cura|restaura)\\w*\\s+'+VEZ)))poe('cura',{fator:val(r[1])})
 if((r=m(VEZ+'\\s+(?:mais\\s+)?(?:de\\s+)?(?:alimento|comida|estoque|racao)')))poe('comida',{fator:val(r[1])})
 {const Q={vida:'vida|vitalidade|hp|saude',ataque:'ataque|dano|fort\\w*|forca',velocidade:'rapid\\w*|veloz\\w*|velocidade',defesa:'defesa|armadura'};if(!o.some(x=>x.op==='cura'))for(const q in Q){if((r=m(VEZ+'\\s+(?:mais\\s+)?(?:de\\s+)?(?:'+Q[q]+')\\b')||m('(?:'+Q[q]+')\\s+'+VEZ)))poe('atributo',{qual:q,fator:val(r[1])});else if(m('dobro d[ea]\\s+(?:'+Q[q]+')'))poe('atributo',{qual:q,fator:2});else if((r=m('(?:'+Q[q]+')\\s+(?:de\\s+|para\\s+|em\\s+)?(\\d+)\\b(?!\\s*(?:x\\b|vez))')||m('\\b(\\d+)\\s+de\\s+(?:'+Q[q]+')\\b')))poe('atributo',{qual:q,valor:+r[1]})}}
 if(m('\\b(gratis|gratuit\\w*|de graca)\\b')&&!nega)poe('preco',{valor:0});else if((r=m(N+'\\s+(?:moedas?|de ouro|reais)')))poe('preco',{valor:val(r[1])})
 if(m('\\bencaix\\w*\\b')&&m('\\b(port\\w*|parede)\\b')||m('\\bburaco\\b.*\\b(port\\w*|parede)\\b|\\b(port\\w*|parede)\\b.*\\bburaco\\b'))poe('encaixe')
 if(m('\\b(velas?|tochinhas?|luzinhas?|tochas?)\\b')&&m('\\b(luz|luminos\\w*|efeito|ilumina\\w*|velas?)\\b'))poe('vela');if(m('\\bjanelas?\\b')&&m('\\b(ilumin\\w*|luz|aberta)\\b'))poe('janela')
 if(m('\\b(revest\\w*|cubra|cobr\\w*|cobrir)\\b')&&m('\\b(port\\w*|superficie|lados?)\\b'))poe('cobrir')
 if(m('\\b(transport\\w*|teleport\\w*|direciona\\w* para outra|sair de uma outra porta|sai em outra)\\b')&&!nega)poe('teleporte')
 if(m('\\b(tir\\w*|retir\\w*|remov\\w*)\\b[^.]{0,25}\\bteto\\b'))poe('semTeto')
 if(m('\\b(transforma\\w*|vira\\w*|divide\\w*|separa\\w*|quebra\\w*)\\b[^.]*\\b(duas|dois|2)\\b[^.]*\\b(menor\\w*|versoes|copias|pedacos)\\b|\\bse divid\\w*'))poe('divide',{vezes:3});if((r=m('\\b(?:faz|repete|divide)\\w* (?:isso |ele )?(?:por )?'+N+' vezes')))poe('divide',{vezes:Math.max(2,Math.min(5,val(r[1])))})
 if((r=m('\\bopc\\w* (?:de |entre )?'+N+' (?:e|ou) '+N+'\\b')))poe('opcoes',{valores:[val(r[1]),val(r[2])]})
 if(m('\\bnao\\b[^.]{0,20}\\bapag\\w*|\\bapag\\w*[^.]{0,20}\\bnao\\b'))poe('naoApaga')
 if(m('\\b(removeu|tirou|recorte|recortou)\\b')&&m('\\bparede')&&!m('\\bteto\\b'))poe('reprovar',{palavra:'parede'})
 return o
}
const NOMES={divide:o=>'ao morrer se divide em dois menores, com '+o.vezes+' vidas; cada uma dá mais experiência e mais ouro',opcoes:o=>'você escolhe '+o.valores.join(' ou ')+' heróis',atributo:o=>o.qual+(o.fator?' '+String(o.fator).replace('.',',')+' vezes a de agora':' '+o.valor),escala:o=>'fica '+String(+o.fator.toFixed(2)).replace('.',',')+' vezes o tamanho de agora',manter:()=>'fica como está',comodo:()=>'vira um cômodo com as paredes do jogo em volta',medir:()=>'tamanho medido pela porta normal do jogo',sentar:o=>(o.lugares?o.lugares+' ':'')+'lugares para sentar',descanso:()=>'sala de descanso',cura:o=>'recupera '+o.fator+' vezes o acampamento',comida:o=>'comida '+o.fator+' vezes a do acampamento',preco:o=>o.valor?'custa '+o.valor+' moedas':'grátis',encaixe:()=>'a porta encaixa na parede e abre o buraco',vela:()=>'luz de vela nas luzinhas',janela:()=>'a janela ilumina',cobrir:()=>'cobre os dois lados da porta normal do jogo',teleporte:()=>'as portas transportam para outra porta do mesmo cômodo, menos onde houver uma porta do jogo',semTeto:()=>'sem teto',naoApaga:()=>'portas já prontas, que não podem ser apagadas',reprovar:()=>'sai da loja'}
const descreve=l=>{const v=[];for(const o of l){const t=NOMES[o.op]?.(o);if(t&&!v.includes(t))v.push(t)}return v.join('; ')}
/* junta as mudanças de todas as frases por coisa. "padrao" recebe o que vem antes de qualquer nome */
function corrigir(texto,coisas,padrao=null){
 const quem=dono(coisas),por=new Map(),todos=coisas.filter(c=>c.vivo);let atual=padrao?[padrao]:null;for(const f of frases(texto)){if(cria(f)){atual=null;continue}const g=todos.length>1&&/\b(?:os|dos|aos|todos os) (?:meus )?(?:monstros|bichos|inimigos|personagens novos)\b/.test(norm(f)),d=g?null:quem(f);if(g)atual=todos;else if(d)atual=[d];const ms=mudancas(f);if(!atual||!ms.length)continue;const grupo=atual.length>1
  for(const a of atual){const l=por.get(a)||[];for(const x of ms){if(grupo&&x.op==='escala'&&l.some(y=>y.op==='manter'&&!y.grupo))continue/* quem ele mandou manter não entra na ordem geral */;const i=l.findIndex(y=>y.op===x.op&&y.qual===x.qual);if(i<0)l.push({...x,...(grupo?{grupo}:{})});else if(Object.keys(x).length>1)l[i]={...l[i],...x}}por.set(a,l)}}
 return [...por].map(([coisa,ops])=>({coisa,ops:ops.some(o=>o.op!=='manter'&&o.op!=='divide')?ops.filter(o=>o.op!=='manter'):ops,frase:''}))
}
/* num texto que também corrige, só o que pede coisa nova (e o que vem logo depois sobre ela) segue como novidade */
function novidades(texto){return frases(texto).filter(cria).join(' ')}
/* botão que liga um modo por um tempo: herói, estoque, monstro, armadilha… cada multiplicador sai da frase que fala daquilo */
function modo(texto){
 const s=norm(texto);if(!/\bbotao\b/.test(s)||!/\b(modo|efeito|ativa|pression\w*|apert\w*)\b/.test(s))return null
 const fs_=frases(texto).map(norm),acha=(re,alvo)=>{for(const f of fs_)if(re.test(f)){for(const a of alvo){const r=new RegExp(a).exec(f);if(r)return val(r.slice(1).find(x=>x!==undefined))}}return null},X='(?:'+VEZ+'|vezes\\s*'+N+')'
 let nome=/\b([a-zà-ÿ]+)\s+n[aã]o\s+[eé]\.\s*([a-zà-ÿ]+)/i.exec(texto)?.[2]||/\bmodo\s+(?:de\s+)?([a-zà-ÿ]{4,})/i.exec(texto)?.[1]||'Especial';nome=nome[0].toUpperCase()+nome.slice(1).toLowerCase()
 const m={id:T.slug(nome),nome},poe=(k,v)=>{if(v!=null&&v>0)m[k]=v};poe('herois',acha(/heroi|personage|visitante/,['(?:grupo de|venham?|com|de)\\s+'+N+'\\s+(?:herois|personage)',N+'\\s+(?:herois|personage)']));const nv=acha(/nive/,[N+'\\s+niveis']);if(nv)m.niveis=Array.from({length:Math.min(3,nv)},(_,i)=>i+1)
 poe('estoque',acha(/estoque/,[X]));poe('nascimento',acha(/mais rapid/,[VEZ+'\\s+mais\\s+rapid']));poe('porVez',acha(/mesmo monstro|por vez|plataforma/,[VEZ+'\\s+o\\s+mesmo',N+'\\s+(?:monstros\\s+)?por vez']));const f=fs_.find(x=>new RegExp(VEZ+'\\s+mais\\s+fort').test(x));if(f){m.forca=val(new RegExp(VEZ+'\\s+mais\\s+fort').exec(f)[1]);if(/mais\s+fort\w*\s+e\s+(?:mais\s+)?rapid/.test(f))m.velocidade=m.forca}
 poe('armadilha',acha(/armadilha/,[VEZ+'\\s+(?:o\\s+)?dano',X]));return Object.keys(m).length>3?m:null
}
const resumoModo=m=>[m.herois&&m.herois+' heróis de uma vez',m.niveis&&'nos '+m.niveis.length+' níveis',m.estoque&&'estoque ×'+m.estoque,m.nascimento&&'monstros nascem '+m.nascimento+'× mais rápido',m.porVez&&m.porVez+' por vez',m.forca&&'força ×'+m.forca,m.velocidade&&'velocidade ×'+m.velocidade,m.armadilha&&'armadilhas ×'+m.armadilha].filter(Boolean).join(', ')
/* caminhos de arquivo escritos ou colados no pedido */
function anexos(texto){const l=[];const resto=texto.replace(/["“']?((?:[A-Za-z]:\\|\/)[^"“”'\n<>|?*]*?\.(?:zip|blend|glb|gltf|fbx|obj|png))["”']?/gi,(a,f)=>{l.push(f);return ' '});return {arquivos:[...new Set(l)],texto:resto.replace(/[ \t]{2,}/g,' ').trim()}}
module.exports={corrigir,novidades,mudancas,modo,resumoModo,descreve,anexos,frases,dono}
