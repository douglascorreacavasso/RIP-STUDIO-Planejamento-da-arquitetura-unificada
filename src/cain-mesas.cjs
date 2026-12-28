'use strict';
const crypto=require('node:crypto'),zlib=require('node:zlib');
const Cain=require('./vendor/cain-r19/R19/engine/contract');
const Core=require('./core/core'),Photo=require('./foto.cjs'),Icon=require('./project-icon.cjs');
const digest=data=>crypto.createHash('sha256').update(typeof data==='string'||Buffer.isBuffer(data)?data:JSON.stringify(data)).digest('hex');
const requireThat=(x,m)=>{if(!x)throw Error(m)};
const rows=Array.from({length:8},(_,row)=>row);
const observation=table=>rows.filter(i=>table[i]!=='?').map(row=>({row,value:Number(table[row])}));
const all='00000001';
const clone=x=>JSON.parse(JSON.stringify(x));
function buildGraph(ast,row){
 const nodes=[],edges=[];let count=0;
 function n(kind,value){const id='c'+nodes.length;nodes.push({id,kind,...(kind==='constant'?{value}:{})});return id}
 function link(from,to,port){edges.push({from,to,port})}
 function walk(a,depth=0){
  requireThat(a&&depth<=31&&++count<=31,'AST fora do limite');
  if(a.op==='var'){requireThat(Number.isInteger(a.i)&&a.i>=0&&a.i<3,'variavel invalida');return n('constant',Boolean(row&(1<<a.i)))}
  if(a.op==='const'){requireThat(a.v===0||a.v===1,'constante invalida');return n('constant',Boolean(a.v))}
  requireThat(a.op==='nand','operador bloqueado');
  const left=walk(a.a,depth+1),right=walk(a.b,depth+1),and=n('and'),not=n('not');link(left,and,'a');link(right,and,'b');link(and,not,'a');return not;
 }
 const source=walk(ast),out=n('output');link(source,out,'a');return {nodes,edges};
}
function prove(ast,table){
 const traces=rows.map(row=>{const g=buildGraph(ast,row),r=Core.execute(g);return {row,value:Number(r.outputs[0].value),nodes:g.nodes.length,edges:g.edges.length}});
 return {rows:traces,exact:traces.every(x=>String(x.value)===table[x.row]),digest:digest(traces)};
}
function expression(ast){if(ast.op==='var')return ['a','b','c'][ast.i];if(ast.op==='const')return ast.v?'true':'false';return '(!('+expression(ast.a)+' && '+expression(ast.b)+'))'}
function crc32(buf){let c=0xffffffff;for(const byte of buf){c^=byte;for(let k=0;k<8;k++)c=(c>>>1)^((c&1)?0xedb88320:0)}return (c^0xffffffff)>>>0}
function chunk(name,data){const t=Buffer.from(name),len=Buffer.alloc(4),crc=Buffer.alloc(4);len.writeUInt32BE(data.length);crc.writeUInt32BE(crc32(Buffer.concat([t,data])));return Buffer.concat([len,t,data,crc])}
function png(rgb){const hdr=Buffer.alloc(13);hdr.writeUInt32BE(256);hdr.writeUInt32BE(256,4);hdr[8]=8;hdr[9]=2;const raw=Buffer.alloc(256*769);for(let y=0;y<256;y++)rgb.copy(raw,y*769+1,y*768,(y+1)*768);return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',hdr),chunk('IDAT',zlib.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))])}
const palettes={oceano:[[11,36,58],[85,234,204]],terra:[[51,28,25],[255,207,118]],noite:[[26,23,53],[194,192,255]]};
const motifs={orbita:'Circulo com centro destacado',farol:'Losango com faixa central',ponte:'Arco geometrico com pilar',limite:'Anel amplo (teste de margem)'};
function lum(rgb){return rgb.map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0)}
function render(motif,palette){
 const [bg,fg]=palettes[palette],pixels=Buffer.alloc(256*256*3),mask=new Uint8Array(65536);
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){
  const a=x-127.5,b=y-127.5,d=Math.hypot(a,b);
  const on=motif==='limite'?(d<120&&d>100):motif==='orbita'?(d<79&&d>61)||d<27:motif==='farol'?(Math.abs(a)+Math.abs(b)<99&&(Math.abs(a)+Math.abs(b)>74||Math.abs(b)<12)):((d<82&&d>62&&b<12)||(Math.abs(a)<17&&b>=0&&b<78));
  mask[y*256+x]=Number(on);pixels.set(on?fg:bg,(y*256+x)*3);
 }
 let minX=256,minY=256,maxX=-1,maxY=-1,occupied=0,visible=0;
 for(let y=0;y<256;y++)for(let x=0;x<256;x++)if(mask[y*256+x]){occupied++;minX=Math.min(x,minX);minY=Math.min(y,minY);maxX=Math.max(x,maxX);maxY=Math.max(y,maxY)}
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){let n=0;for(let dy=0;dy<16;dy++)for(let dx=0;dx<16;dx++)n+=mask[(16*y+dy)*256+16*x+dx];if(n>=64)visible++}
 const contrast=(Math.max(lum(bg),lum(fg))+.05)/(Math.min(lum(bg),lum(fg))+.05),margin=Math.min(minX,minY,255-maxX,255-maxY);
 const buffer=png(pixels),url='data:image/png;base64,'+buffer.toString('base64'),ico=Icon.toICO(Photo.png(url));
 requireThat(ico.subarray(22).equals(buffer),'RIP conversao ICO divergiu');
 return {id:motif,title:motifs[motif],palette,preview:url,pngSha:digest(buffer),icoSha:digest(ico),metrics:{contrast:+contrast.toFixed(3),margin,visible16:visible,occupied},flags:[contrast>=4.5,margin>=24,visible>=16&&visible<=180]};
}
function safeInput(d){
 requireThat(d&&typeof d==='object'&&!Array.isArray(d),'Pedido invalido');
 const allowed=d.desk==='software'?['desk','table','labels']:d.desk==='logo'?['desk','palette','authorized']:[];requireThat(allowed.length&&Object.keys(d).every(x=>allowed.includes(x)),'Campos ou mesa invalidos');
 if(d.desk==='software'){
  requireThat(typeof d.table==='string'&&/^[01?]{8}$/.test(d.table),'Use exatamente 8 resultados 0, 1 ou ?');
  requireThat(Array.isArray(d.labels)&&d.labels.length===3&&d.labels.every(x=>typeof x==='string'&&x.trim().length>=1&&x.length<=45&&!/[\x00-\x1f]/.test(x)),'Tres nomes de entradas, ate 45 caracteres');
  return clone(d);
 }
 requireThat(Object.hasOwn(palettes,d.palette),'Paleta invalida');
 requireThat(d.authorized===true,'Somente design original, sem copiar marca');
 return clone(d);
}
function create(){
 const agents=new Map(),pending=new Map();
 function get(scope,desk){
  const key=scope+'|'+desk;if(!agents.has(key)){if(agents.size>=32){const oldest=agents.keys().next().value;agents.delete(oldest);pending.delete(oldest)}agents.set(key,Cain.create())}return {key,agent:agents.get(key)}
 }
 function suggest(scope,input){
  const d=safeInput(input),{key,agent}=get(scope,d.desk);
  // A new request invalidates previous pending ticket for this exact scope.
  pending.delete(key);
  const table=d.desk==='software'?d.table:all;
  const id=crypto.randomUUID(),q={version:2,id,goal:'metacriar',context:{n:3,examples:observation(table)},constraints:{budget:100000,maxNodes:31}};
  const r=agent.request(q);
  if(table.includes('?'))return {id,status:'abstencao',reason:'Preencha as oito combinacoes para verificar a regra inteira. Nenhuma alternativa pode ser aceita ainda.',cainStatus:r.status,used:r.used,question:r.question??null};
  const alt=r.alternatives.find(x=>x.ast&&prove(x.ast,table).exact);
  if(!alt)return {id,status:'abstencao',reason:'CAIN nao produziu uma regra integralmente validada pelo motor RIP.',cainStatus:r.status,used:r.used};
  const proof=prove(alt.ast,table),receipt=digest({id,desk:d.desk,table,ast:alt.ast,proof});
  const base={id,status:'validado-tecnicamente',desk:d.desk,used:r.used,method:r.method,strategy:r.strategy??r.selected_strategy??null,methodProgram:r.method_program??[],receipt,proof,baseline:{sameInput:true,kind:'tabela direta',rows:8,exact:true,claim:'Sem superioridade demonstrada; tabela e CAIN recebem as mesmas oito linhas.'},ast:alt.ast};
  let result;
  if(d.desk==='software')result={...base,labels:d.labels,code:'function regra(a,b,c) {\n  return '+expression(alt.ast)+';\n}',reason:'Regra sintetizada a partir das oito combinacoes e executada no grafo booleano do RIP. Codigo apenas para revisar/copiar.'};
  else{
   const candidates=Object.keys(motifs).map(m=>render(m,d.palette)).map(m=>{const row=m.flags.reduce((v,f,i)=>v+(f?1<<i:0),0),output=Core.execute(buildGraph(alt.ast,row)).outputs[0].value;return {...m,selected:output,baselineSelected:m.flags.every(Boolean)}});
   requireThat(candidates.every(x=>x.selected===x.baselineSelected),'Selecao divergiu da regra independente');
   result={...base,candidates,reason:'RIP gerou formas geometricas originais; CAIN compoe a regra de selecao de contraste, margem e visibilidade reduzida. Estetica requer aprovacao humana; nenhum arquivo aplicado.'};
  }
  pending.set(key,{id,ticket:r.ticket,alt,receipt,proof,table,result});
  return clone(result);
 }
 function feedback(scope,{desk,id,accept,candidateId}){
  requireThat(desk==='software'||desk==='logo','Mesa invalida');requireThat(typeof accept==='boolean'&&typeof id==='string','Feedback invalido');
  const {key,agent}=get(scope,desk),p=pending.get(key);
  requireThat(p?.id===id,'Pedido expirado, substituido ou de outra mesa/projeto');
  if(desk==='logo')requireThat(p.result.candidates.some(x=>x.id===candidateId&&x.selected),'Candidato nao validado');
  requireThat(p.proof.exact,'Prova incompleta');
  // Feedback records only CAIN rule, scoped to this project/desk; human choice never modifies artwork or source.
  const humanReceipt=digest({id,technical:p.receipt,accept,candidateId:candidateId??null});
  agent.feedback(p.ticket,[{id:p.alt.id,ok:accept,receipt:humanReceipt,...(accept?{proof:{domain:'finite_boolean',rows:observation(p.table)}}:{})}]);
  pending.delete(key);
  const memory=agent.memory();
  return {id,status:accept?'feedback-positivo':'feedback-negativo',receipt:humanReceipt,technicalReceipt:p.receipt,ruleRecords:memory.accepted?.length??0,feedbackRecords:memory.metaPlans?.length??0,scope:'memoria CAIN dedicada e temporaria; sem alteracao de projeto, grafo ou icone'};
 }
 return {suggest,feedback};
}
module.exports={create,buildGraph,prove,render,digest};
