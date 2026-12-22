'use strict';
/* RIP · janelas de confirmação no estilo do RIP (no lugar da caixa branca do Windows).
   ripDialogo({titulo, mensagem, detalhe, botoes:['Cancelar','Continuar'], padrao:1, cancelar:0, tipo:'pergunta'|'aviso'|'perigo'}) → Promise<índice>
   ripConfirmar(texto) → Promise<true|false>. O processo principal também pede por aqui (RIPDialogo). */
(()=>{
const css=`.ripDlg{border:1px solid #449b99;border-radius:14px;background:#102732;color:#d6edf7;padding:0;width:min(520px,92vw);box-shadow:0 18px 60px #000a;font:14px/1.5 system-ui,Segoe UI,sans-serif}
.ripDlg::backdrop{background:#050c14b8;backdrop-filter:blur(2px)}
.ripDlg .ripDlgTopo{display:flex;align-items:center;gap:10px;padding:14px 18px 6px}.ripDlg .ripDlgIcone{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-weight:700;background:#163f46;color:#58dac8;flex:none}
.ripDlg.aviso .ripDlgIcone{background:#46391a;color:#ffb22e}.ripDlg.perigo .ripDlgIcone{background:#4a1d22;color:#ff6b6b}
.ripDlg h2{margin:0;font-size:16px;color:#e9f7ff}.ripDlg .ripDlgCorpo{padding:4px 18px 4px 58px;white-space:pre-wrap;overflow-wrap:anywhere}.ripDlg .ripDlgDetalhe{color:#9fb9c9;font-size:13px;margin-top:6px}
.ripDlg .ripDlgBotoes{display:flex;justify-content:flex-end;gap:8px;padding:14px 18px 16px}.ripDlg button{min-width:96px;padding:7px 14px;border-radius:9px;border:1px solid #2f5563;background:#16313f;color:#d6edf7;cursor:pointer;font:inherit}
.ripDlg button:hover{border-color:#58dac8}.ripDlg button.ripDlgPrincipal{background:#1f6f68;border-color:#58dac8;color:#fff;font-weight:600}.ripDlg.perigo button.ripDlgPrincipal{background:#8a2a33;border-color:#ff6b6b}
.ripDlg button:focus-visible{outline:2px solid #ffb22e;outline-offset:2px}`;
function estilo(){if(document.getElementById('ripDlgCss'))return;const s=document.createElement('style');s.id='ripDlgCss';s.textContent=css;document.head.append(s);}
const fila=[];let aberto=false;
function ripDialogo(o={}){return new Promise(res=>{fila.push([o,res]);proximo();});}
function proximo(){
 if(aberto||!fila.length)return;aberto=true;estilo();
 const [o,res]=fila.shift(),botoes=(o.botoes&&o.botoes.length?o.botoes:['Cancelar','OK']).map(String);
 const cancelar=Number.isInteger(o.cancelar)?o.cancelar:0,padrao=Number.isInteger(o.padrao)?o.padrao:botoes.length-1;
 const tipo=o.tipo||(/excluir|apagar|remover|descartar|esquecer|substituir/i.test(String(o.mensagem)+botoes.join(' '))?'perigo':'pergunta');
 const d=document.createElement('dialog');d.className='ripDlg '+tipo;d.setAttribute('aria-modal','true');
 const topo=document.createElement('div');topo.className='ripDlgTopo';const ic=document.createElement('span');ic.className='ripDlgIcone';ic.textContent=tipo==='pergunta'?'?':'!';
 const h=document.createElement('h2');h.textContent=o.titulo||'RIP';topo.append(ic,h);
 const corpo=document.createElement('div');corpo.className='ripDlgCorpo';corpo.textContent=o.mensagem||'';
 if(o.detalhe){const p=document.createElement('div');p.className='ripDlgDetalhe';p.textContent=o.detalhe;corpo.append(p);}
 const barra=document.createElement('div');barra.className='ripDlgBotoes';let resp=cancelar;
 botoes.forEach((t,i)=>{const b=document.createElement('button');b.type='button';b.textContent=t;if(i===padrao)b.className='ripDlgPrincipal';b.onclick=()=>{resp=i;d.close();};barra.append(b);});
 d.append(topo,corpo,barra);document.body.append(d);
 d.addEventListener('cancel',e=>{resp=cancelar;});
 d.addEventListener('close',()=>{d.remove();aberto=false;res(resp);proximo();});
 d.showModal();(barra.children[padrao]||barra.lastChild).focus();
}
async function ripConfirmar(texto,o={}){const partes=String(texto).split('\n');return (await ripDialogo({titulo:o.titulo||'Confirmar',mensagem:partes[0],detalhe:partes.slice(1).join('\n')||o.detalhe,botoes:['Cancelar',o.ok||'OK'],padrao:1,cancelar:0,tipo:o.tipo}))===1;}
globalThis.ripDialogo=ripDialogo;globalThis.ripConfirmar=ripConfirmar;
/* pedidos do processo principal (Continuar até terminar, Subir para o GitHub, etc.) */
if(globalThis.RIPDialogo){RIPDialogo.ouvir(async p=>{RIPDialogo.recebido(p.id);const i=await ripDialogo(p);RIPDialogo.responder(p.id,i);});}
})();
