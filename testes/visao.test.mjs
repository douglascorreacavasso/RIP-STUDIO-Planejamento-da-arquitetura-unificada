// RIP · visão de extensões: classificação de componentes e comparação (sem navegador)
import {comparar,IGNORAR} from '../src/visao/roteiro.mjs';
const rows=[];const t=(n,f)=>{try{rows.push({n,ok:f()===true})}catch(e){rows.push({n,ok:false,e:e.message})}};
// canonica fica em visao.mjs, que importa puppeteer-core; a lista de ações é testada pelo texto do arquivo
import fs from 'fs';const V=fs.readFileSync(new URL('../src/visao/visao.mjs',import.meta.url),'utf8');
const ACOES=eval('['+V.slice(V.indexOf('export const ACOES=[')+20,V.indexOf('];',V.indexOf('export const ACOES=[')))+']');
const can=x=>{x=String(x).toLowerCase();for(const [k,re] of ACOES)if(re.test(x))return k;return null};
t('Pausar → pausar; play-progress → progresso (não reproduzir)',()=>can('vjs-play-control Pausar')==='pausar'&&can('vjs-play-progress vjs-slider-bar')==='progresso'&&can('icon-button--play')==='reproduzir');
t('Avançar = próximo item; Pular 10 segundos não é próximo',()=>can('Avançar')==='proximo'&&can('Pular 10 segundos')!=='proximo');
t('Reproduzir na sua TV → tv (não reproduzir)',()=>can('Reproduzir na sua TV')==='tv');
const est=(acs,mov)=>({componentes:acs.map(a=>({acao:a,nome:a})),movimento:mov||null});
const A={estados:{reprodutor:est(['pausar','mudo','tempo','video'],{mudaram:4})},comport:[{controle:'pausar',efeito:{pausado:[false,true],tempo:[1,1.01]}},{controle:'progresso',efeito:{pausado:[false,true]}}]};
const B={estados:{reprodutor:est(['video'],{mudaram:0})},comport:[]};
const L=comparar(A,B);
t('acha componentes que faltam (pausar, mudo, tempo)',()=>['pausar','mudo','tempo'].every(x=>L.some(l=>l.tipo==='componente'&&l.falta===x)));
t('acha vídeo parado (movimento entre quadros)',()=>L.some(l=>l.tipo==='movimento'));
t('acha comportamento que falta (pausar não pausa)',()=>L.some(l=>l.tipo==='comportamento'&&l.falta==='pausar'));
t('não copia efeito colateral do video.js (barra pausa o vídeo)',()=>!L.some(l=>l.falta==='progresso')&&IGNORAR.progresso.includes('pausado'));
const B2={estados:{reprodutor:est(['pausar','mudo','tempo','video'],{mudaram:3})},comport:[{controle:'pausar',efeito:{pausado:[false,true]}}]};
t('quando a minha faz igual, zero lacunas',()=>comparar(A,B2).length===0);
for(const r of rows)console.log((r.ok?'PASS ':'FAIL ')+r.n+(r.e?' :: '+r.e:''));
console.log(rows.filter(r=>r.ok).length+'/'+rows.length+' testes da visão');if(rows.some(r=>!r.ok))process.exit(1);
