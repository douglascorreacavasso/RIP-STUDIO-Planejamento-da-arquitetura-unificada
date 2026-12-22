'use strict'
/* RIP · o processo principal pede confirmação na janela do RIP (estilo do RIP), não na caixa do Windows.
   perguntar(win, {type, title, message, detail, buttons, defaultId, cancelId}) → Promise<{response}> (mesmo formato do showMessageBox).
   Se a tela não responder em 1,5 s (ainda carregando), cai na caixa do sistema para nunca travar. */
const {ipcMain,dialog}=require('electron')
const espera=new Map(),recebidos=new Set();let seq=0,ligado=false
function ligar(){
 if(ligado)return;ligado=true
 ipcMain.on('rip:dialogo-recebido',(e,id)=>{recebidos.add(id)})
 ipcMain.on('rip:dialogo-resposta',(e,id,i)=>{const f=espera.get(id);if(!f||e.sender!==f.win.webContents)return;espera.delete(id);recebidos.delete(id);f.ok({response:Number.isInteger(i)?i:f.cancelar})})
}
function perguntar(win,o={}){
 ligar()
 const id='d'+(++seq)+'-'+Date.now(),cancelar=Number.isInteger(o.cancelId)?o.cancelId:0
 const p={id,titulo:o.title||(o.type==='warning'?'Atenção':'Confirmar'),mensagem:o.message||'',detalhe:o.detail||'',botoes:o.buttons||['Cancelar','OK'],padrao:Number.isInteger(o.defaultId)?o.defaultId:(o.buttons||[1,1]).length-1,cancelar,tipo:o.type==='warning'?'aviso':o.type==='error'?'perigo':undefined}
 if(!win||win.isDestroyed())return dialog.showMessageBox(o)
 return new Promise(ok=>{
  espera.set(id,{ok,win,cancelar})
  win.webContents.send('rip:dialogo',p)
  setTimeout(()=>{if(espera.has(id)&&!recebidos.has(id)){espera.delete(id);dialog.showMessageBox(win,o).then(ok)}},1500)
 })
}
module.exports={perguntar}
