const {app,BrowserWindow}=require("electron");
const path=require("node:path");
if(!app.requestSingleInstanceLock()){app.quit();}else app.whenReady().then(()=>{require("./sql-ipc.cjs").registerSQL();require("./ast-ipc.cjs").registerAST();require("./vault-ipc.cjs").registerVault();require("./worker-ipc.cjs").registerWorker();require("./ollama-ipc.cjs").registerOllama();const win=comTopoDesktop({width:1440,height:900,minWidth:900,minHeight:650,backgroundColor:"#10182b",icon:path.join(__dirname,"../assets/icone.png"),webPreferences:{preload:path.join(__dirname,"preload.cjs"),contextIsolation:true,nodeIntegration:false,sandbox:true,webSecurity:true}});win.webContents.setWindowOpenHandler(()=>({action:"deny"}));win.webContents.on("will-navigate",e=>e.preventDefault());win.webContents.session.setPermissionRequestHandler((_w,_p,cb)=>cb(false));win.loadFile(path.join(__dirname,"interface/app.html"));});
app.on("window-all-closed",()=>app.quit());

// Controles nativos do Electron no Windows. O restante do cliente é do projeto.
function comTopoDesktop(options) {
  if (process.platform !== 'win32') return new BrowserWindow(options);
  const color = options.backgroundColor || '#101a26';
  const w = new BrowserWindow({...options, titleBarStyle:'hidden',
    titleBarOverlay:{color, symbolColor:'#f1f5fb', height:30}});
  const shape = () => {
    if (w.isDestroyed() || typeof w.setShape !== 'function' || w.isMinimized()) return;
    if (w.isMaximized() || w.isFullScreen()) { w.setShape([]); return; }
    const [width,height] = w.getSize();
    const radius = Math.min(14,Math.floor(width/2),Math.floor(height/2));
    const rows = [];
    for (let y=0; y<radius; ++y) {
      const x = Math.round(radius-Math.sqrt(radius*radius-(radius-y-.5)**2));
      rows.push({x,y,width:width-2*x,height:1});
    }
    rows.push({x:0,y:radius,width,height:height-radius});
    w.setShape(rows);
  };
  for (const event of ['resize','maximize','unmaximize','restore','enter-full-screen','leave-full-screen','ready-to-show']) w.on(event,shape);
  shape();
  w.webContents.on('dom-ready', () => {
    if (w.isDestroyed()) return;
    w.webContents.insertCSS(`
      @media screen {
        html { box-sizing:border-box!important; padding-top:30px!important }
        body::before { content:""; position:fixed; inset:0 0 auto 0; height:30px; background:${color};
          -webkit-app-region:drag; app-region:drag; z-index:2147483646 }
        html:fullscreen {padding-top:0!important}
        html:fullscreen body::before {display:none!important}
      }`).catch(e=>console.warn('Topo da janela',e.message));
  });
  return w;
}
