// Windows • empacota os dois motores antes de executar electron-builder.
const fs=require('fs'),{execFileSync}=require('child_process')
if(process.platform==='win32'&&!fs.existsSync('vision-bin/observar/observar.exe')){
 const run=args=>execFileSync('python',args,{stdio:'inherit',windowsHide:true})
 if(process.env.GITHUB_ACTIONS==='true')run(['-m','pip','install','numpy','opencv-python-headless','pyinstaller'])
 run(['-m','PyInstaller','--onedir','--noupx','--noconfirm','--exclude-module','torch','--exclude-module','matplotlib','--exclude-module','pandas','--exclude-module','scipy','--exclude-module','tkinter','--distpath','vision-bin','motores/observar.py'])
}
