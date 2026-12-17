const {app,BrowserWindow}=require("electron");
const path=require("node:path");
app.whenReady().then(()=>{require("./sql-ipc.cjs").registerSQL();require("./ast-ipc.cjs").registerAST();const win=new BrowserWindow({width:1440,height:900,minWidth:900,minHeight:650,backgroundColor:"#10182b",icon:path.join(__dirname,"../assets/icone.png"),webPreferences:{preload:path.join(__dirname,"preload.cjs"),contextIsolation:true,nodeIntegration:false,sandbox:true,webSecurity:true}});win.webContents.setWindowOpenHandler(()=>({action:"deny"}));win.webContents.on("will-navigate",e=>e.preventDefault());win.webContents.session.setPermissionRequestHandler((_w,_p,cb)=>cb(false));win.loadFile(path.join(__dirname,"interface/app.html"));});
app.on("window-all-closed",()=>app.quit());
