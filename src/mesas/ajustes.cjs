'use strict'
/* RIP · MESA AJUSTES — aponta um programa; o RIP observa, testa, acha o erro, escolhe o conserto e aplica nele mesmo,
   com cópia de segurança e volta automática se piorar. */
const fs=require('fs'),p=require('path'),V=require('./provas.cjs'),R=require('./reparo.cjs'),A=require('./aprendiz.cjs'),X=require('./execucao.cjs'),O=require('./observar.cjs'),TX=require('./transacao.cjs'),T=require('./texto.cjs')
const ETAPAS=['Observar','Testar','Achar o erro','Decidir o conserto','Consertar','Conferir de novo','Aprender']
const enxuto=e=>({arquivo:e.arquivo,linha:e.linha,msg:e.msg,tipo:e.tipo,execucao:!!e.execucao,manual:e.manual})
function abrirAlvo(alvo){
 if(typeof alvo!=='string'||!p.isAbsolute(alvo)||!fs.existsSync(alvo))throw Error('Não encontrei o programa em '+alvo)
 const st=fs.statSync(alvo),raiz=st.isDirectory()?alvo:p.dirname(alvo);if(p.parse(raiz).root===raiz)throw Error('Escolha a pasta do programa, não o disco inteiro.')
 let P=V.carregar(raiz);const foco=st.isDirectory()?null:p.basename(alvo)
 if(foco&&P.arquivos.has(foco)&&P.arquivos.size>400)P={...P,arquivos:new Map([[foco,P.arquivos.get(foco)]])}
 return {P,raiz,foco,nome:foco&&!/\.exe$/i.test(foco)?foco:p.basename(raiz)}
}
/* roda o programa na cópia e devolve os erros já traduzidos */
async function executar(P,t,dir,foto){
 if(t.forma==='web'){const o={erros:[],botoes:0};for(const h of t.paginas.slice(0,3)){const r=await X.pagina(dir,h,{foto:foto&&!o.foto?(foto===true?true:foto):false});o.foto=o.foto||r.foto;o.botoes+=r.botoes;for(const e of r.erros)o.erros.push(X.traduzirWeb(e,P,h))}return o}
 if(t.forma==='python'&&t.pyMain){const r=await X.python(dir,t.pyMain);return r?{erros:r.erros.map(e=>X.traduzirPy(e,P,t.pyMain)),botoes:r.botoes||0}:null}
 return null
}
async function consertarExecucao(P,t,rede,log,{rodadas=8}={}){
 let dir=X.copia(P),atual=P,feitos=[],r=await executar(P,t,dir,true);const antes=r?r.erros:[],foto=r?.foto;let testados=0
 try{
  if(!r)return {projeto:P,feitos,antes:[],depois:[],rodou:false}
  if(!r.erros.length)log('  ✔ rodou na cópia escondida sem nenhum erro'+(r.botoes?' ('+r.botoes+' botões apertados)':'')+'\n')
  const lado=q=>q.erros.length
  for(let k=0;k<rodadas&&r.erros.length;k++){
   let mudou=false
   for(const e of r.erros){
    const {bons}=await R.candidatos(e,atual,rede)
    log('  • ao rodar: '+e.msg+' ('+e.arquivo+', linha '+e.linha+')\n')
    for(const x of bons.slice(0,5)){
     const Q={...atual,arquivos:new Map(atual.arquivos).set(x.c.arquivo,x.novo)};X.gravar(dir,Q,atual);testados++
     const w=await executar(Q,t,dir,false),mesmo=w.erros.some(y=>y.msg===e.msg&&y.arquivo===e.arquivo)
     if(!mesmo&&(lado(w)<=lado(r))||lado(w)<lado(r)){log('    → '+x.c.nota+'\n');atual=Q;r=w;feitos.push({e,x,bons});mudou=true;break}
     X.gravar(dir,atual,Q)
    }
    if(mudou)break
   }
   if(!mudou)break
  }
  const fim=feitos.length?await executar(atual,t,dir,'fim'):r
  return {projeto:atual,feitos,antes,depois:fim.erros,rodou:true,foto,fotoDepois:feitos.length?fim.foto:null,botoes:fim.botoes,testados}
 }finally{X.limpar(dir)}
}
function mudancas(P0,P1){const o=[];for(const [n,s] of P1.arquivos)if(P0.arquivos.get(n)!==s)o.push({nome:n,antes:P0.arquivos.has(n)?P0.arquivos.get(n):null,depois:s});return o}
function diferenca(a,b,max=12){
 const x=(a||'').split('\n'),y=b.split('\n');let i=0,j=0;while(i<x.length&&i<y.length&&x[i]===y[i])i++;while(j<x.length-i&&j<y.length-i&&x[x.length-1-j]===y[y.length-1-j])j++
 return {linha:i+1,antes:x.slice(i,x.length-j).slice(0,max).map(l=>l.slice(0,220)),depois:y.slice(i,y.length-j).slice(0,max).map(l=>l.slice(0,220)),contexto:x.slice(Math.max(0,i-2),i).map(l=>l.slice(0,220))}
}
/* o trabalho inteiro */
async function ajustar({alvo,pid,titulo,rodar=true,aplicar=true},{log=()=>{},etapa=()=>{},base,redeArq,win}={}){
 const mem=A.abrir(redeArq),rede=mem.rede,t0=Date.now(),passo=(i,d)=>{etapa({i,nome:ETAPAS[i],detalhe:d});log('\n— '+ETAPAS[i]+'\n')}
 passo(0,'Lendo o programa')
 const {P,raiz,nome}=abrirAlvo(alvo),t=X.tipo(P),obs={forma:t.rotulo,arquivos:P.arquivos.size,telas:[],registros:[]}
 log('  '+nome+' · '+t.rotulo+' · '+P.arquivos.size+' arquivos de código\n')
 if(pid){
  obs.foto=await O.foto(titulo||'');const tx=await O.textosDaTela(pid);obs.textos=tx.length;obs.telas=tx.filter(x=>O.ERRO.test(x.nome+' '+x.valor)).slice(0,8).map(x=>x.valor||x.nome);obs.dados=tx.filter(x=>x.valor&&x.valor!==x.nome).slice(0,12)
  log('  O programa está aberto: li '+tx.length+' textos da janela'+(obs.telas.length?' e vi aviso de erro nela: '+obs.telas[0]:'')+'\n')
 }
 obs.registros=await O.registros(P,/\.exe$/i.test(alvo)?alvo:null);for(const g of obs.registros.slice(0,4))log('  registro '+g.onde+': '+g.linhas.at(-1)+'\n')
 if(!P.arquivos.size)return {nome,raiz,obs,situacao:'sem-codigo',antes:[],depois:[],feitos:[],resumo:'Este programa não tem código-fonte na pasta, só o executável. Consigo observar e ler os registros, mas não consertar por dentro.'}
 passo(1,rodar?'Conferindo o código e rodando numa cópia escondida':'Conferindo o código')
 const cs=t.cs.length&&rodar?X.csharp:undefined,r0=await V.conferir(P,{csharp:cs});for(const a of r0.avisos)log('  ⚠ '+a+'\n')
 log('  '+(r0.erros.length?r0.erros.length+' problema(s) no código':'✔ código sem erro de escrita')+' em '+P.arquivos.size+' arquivos\n')
 passo(2,r0.erros.length?r0.erros.length+' problema(s) no código':'Nada no código parado');for(const e of r0.erros.slice(0,20))log('  ✖ '+e.arquivo+':'+e.linha+' '+e.msg+'\n')
 passo(3,'Testando consertos em memória')
 const r1=await R.consertar(P,{rede,log,csharp:cs,erros:r0.erros});let atual=r1.projeto,feitos=[...r1.feitos],testados=r1.testados,ex=null
 const quebrado=r1.depois.some(e=>e.tipo==='sintaxe')
 if(rodar&&!quebrado){ex=await consertarExecucao(atual,t,rede,log);atual=ex.projeto;feitos.push(...ex.feitos);testados+=ex.testados||0;obs.fotoTeste=ex.foto;obs.fotoDepois=ex.fotoDepois;obs.botoes=ex.botoes}
 const antes=[...r0.erros,...(ex?ex.antes:[])],depois=[...r1.depois,...(ex?ex.depois:[])]
 const mud=mudancas(P,atual),difs=mud.map(m=>({arquivo:m.nome,...diferenca(m.antes,m.depois)}))
 let recibo=null,situacao=!antes.length?'sem-erro':!mud.length?'nao-consegui':depois.length?'parcial':'consertado'
 passo(4,mud.length?(aplicar?'Gravando '+mud.length+' arquivo(s) com cópia de segurança':'Conserto pronto, sem gravar'):'Nada para gravar')
 if(mud.length&&aplicar){recibo=TX.aplicar(raiz,mud,base,{mesa:'ajustes',titulo:nome,resumo:feitos.map(f=>f.x.c.nota).slice(0,6).join('; '),grupos:feitos.map(f=>({vs:f.bons.slice(0,60).map(b=>b.v),certo:f.bons.indexOf(f.x)}))});log('  ✔ '+mud.map(m=>m.nome).join(', ')+'\n')}
 passo(5,'Conferindo o programa de verdade, no disco')
 if(recibo){const Q=V.carregar(raiz),z=await V.conferir(Q,{csharp:cs});if(R.peso(z.erros)>R.peso(r1.depois)+.5){TX.desfazer(base,recibo.id);log('  ✖ ficou pior no disco: voltei tudo como estava\n');recibo=null;situacao='nao-consegui'}else log('  ✔ '+(depois.length?'melhorou: '+antes.length+' → '+depois.length+' problema(s)':'todas as provas passaram')+'\n')}
 passo(6,'Guardando o que funcionou')
 if(recibo){for(const g of recibo.grupos)if(g.vs.length>1&&g.certo>=0)A.aprender(rede,g.vs,g.certo,.01);rede.vistos=(rede.vistos||0)+feitos.length;rede.acertos=(rede.acertos||0)+feitos.length;mem.salvar()}
 const abertoAinda=pid&&recibo
 return {nome,raiz,obs,situacao,antes:antes.map(enxuto),depois:depois.map(enxuto),feitos:feitos.map(f=>({arquivo:f.e.arquivo,linha:f.e.linha,erro:f.e.msg,nota:f.x.c.nota,estrategia:f.x.c.estrategia,opcoes:f.bons.length})),difs,recibo:recibo&&recibo.id,testados,segundos:Math.round((Date.now()-t0)/100)/10,avisos:r0.avisos,suspeitas:r0.suspeitas.map(enxuto).slice(0,20),reabrir:!!abertoAinda,lingua:t.rotulo,
  resumo:{'sem-erro':'Testei e não achei erro.','nao-consegui':'Achei '+antes.length+' problema(s), mas nenhum conserto passou nas provas. Não mudei nada.',parcial:'Consertei '+feitos.length+' e ainda ficaram '+depois.length+'.',consertado:'Consertado: '+feitos.length+' correção(ões), todas as provas passaram.'}[situacao]}
}
function desfazer(id,{base,redeArq}){const r=TX.desfazer(base,id),m=A.abrir(redeArq);for(const g of r.grupos||[])if(g.vs.length>1&&g.certo>=0)A.aprender(m.rede,g.vs,-1,.02,g.certo);m.rede.acertos=Math.max(0,(m.rede.acertos||0)-(r.grupos||[]).length);m.salvar();return {id:r.id,raiz:r.raiz}}
module.exports={ajustar,desfazer,abrirAlvo,executar,mudancas,diferenca,ETAPAS}
