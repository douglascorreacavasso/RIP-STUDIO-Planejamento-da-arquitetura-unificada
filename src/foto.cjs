'use strict'
const fs=require('fs'),p=require('path'),{execFileSync}=require('child_process')
function png(url){
 if(typeof url!=='string'||url.length>32000000||!url.startsWith('data:image/png;base64,'))throw Error('PNG inválido')
 const b=Buffer.from(url.split(',')[1],'base64')
 if(b.toString('hex',0,8)!=='89504e470d0a1a0a'||Math.max(b.readUInt32BE(16),b.readUInt32BE(20))>4096)throw Error('PNG até 4096 px')
 return b
}
function source({boxes,lang}){
 if(!Array.isArray(boxes)||boxes.length>100)throw Error('Até 100 áreas')
 const vb=lang==='VB',q=t=>{
 if(typeof t!=='string'||t.length>160||/[\x00-\x1f\u2028\u2029\u0085]/.test(t))throw Error('Use uma linha de até 160 caracteres')
 return vb?'"'+t.replaceAll('"','""')+'"':JSON.stringify(t)}
 const lines=boxes.map(({rect,text,action})=>{
 if(!Array.isArray(rect)||rect.length!==4||!rect.every(n=>Number.isInteger(n)&&n>=0&&n<=4096))throw Error('Área inválida')
 let region='New Rectangle('+rect.join(',')+')'
 return vb?'If ('+region+').Contains(e.Location) Then\nMessageBox.Show('+q(action)+','+q(text)+')\nReturn\nEnd If':'if('+region.replace('New','new')+'.Contains(e.Location)){MessageBox.Show('+q(action)+','+q(text)+');return;}'
 }).join('\n')
 return vb?'Imports System.Windows.Forms\nImports System.Drawing\nModule Replica\n<STAThread> Sub Main()\nDim f As New Form()\nf.Text="RIP • Réplica"\nf.BackgroundImage=Image.FromStream(GetType(Replica).Assembly.GetManifestResourceStream("tela"))\nf.ClientSize=f.BackgroundImage.Size\nf.FormBorderStyle=FormBorderStyle.FixedSingle\nf.MaximizeBox=False\nAddHandler f.MouseClick, AddressOf Clique\nApplication.Run(f)\nEnd Sub\nSub Clique(sender As Object,e As MouseEventArgs)\n'+lines+'\nEnd Sub\nEnd Module':
 'using System;using System.Drawing;using System.Windows.Forms;\nclass Replica{[STAThread] static void Main(){var f=new Form();f.Text="RIP • Réplica";f.BackgroundImage=Image.FromStream(typeof(Replica).Assembly.GetManifestResourceStream("tela"));f.ClientSize=f.BackgroundImage.Size;f.FormBorderStyle=FormBorderStyle.FixedSingle;f.MaximizeBox=false;f.MouseClick+=(s,e)=>{\n'+lines+'\n};Application.Run(f);}}'
}
function build(dir,data){
 const original=source(data)
 if(data.edited!==undefined&&(typeof data.edited!=='string'||Buffer.byteLength(data.edited)>1000000))throw Error('Código inválido')
 const code=data.edited??original,vb=data.lang==='VB',file=vb?'Replica.vb':'Replica.cs',b=png(data.logo),ico=Buffer.alloc(22)
 if(b.readUInt32BE(16)!==256||b.readUInt32BE(20)!==256)throw Error('Ícone 256 px')
 ico.writeUInt16LE(1,2);ico.writeUInt16LE(1,4);ico.writeUInt16LE(1,10);ico.writeUInt16LE(32,12);ico.writeUInt32LE(b.length,14);ico.writeUInt32LE(22,18)
 fs.mkdirSync(dir)
 for(const [n,v] of Object.entries({'icone.ico':Buffer.concat([ico,b]),'tela.png':png(data.img),[file]:'\uFEFF'+code,'fluxo.json':JSON.stringify(data.boxes,null,2),'LEIA-ME.md':'# RIP • Protótipo visual\nTela de referência com áreas clicáveis e mensagens. Fonte e ícone incluídos. Não reproduz a lógica interna.'}))fs.writeFileSync(p.join(dir,n),v)
 execFileSync(p.join(process.env.SystemRoot,'Microsoft.NET/Framework64/v4.0.30319',vb?'vbc.exe':'csc.exe'),['/nologo','/target:winexe','/r:System.Drawing.dll','/r:System.Windows.Forms.dll','/resource:tela.png,tela','/win32icon:icone.ico','/out:Replica.exe',file],{stdio:"ignore",cwd:dir,windowsHide:true,timeout:30000})
}
module.exports={png,source,build}

