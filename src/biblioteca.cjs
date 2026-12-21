'use strict'
const fs=require('node:fs'),p=require('node:path'),o=require('./oficina.cjs')
function catalog(root,map){
 const found=[],seen=new Set()
 let budget=18000000
 function record(type,name,file,line,why){
  const id=o.hash([root,file,type,name].join('|'))
  if(!seen.has(id)&&found.length<300){seen.add(id);found.push({id,type,name,file,line,why,root,origin:p.basename(root)})}
 }
 for(const f of ['manifest.json','package.json']){
  try{const a=JSON.parse(o.read(root,f))
   if(f==='manifest.json'&&a.manifest_version)record('Extensões',String(a.name||'Navegador'),f,1,'Manifest V'+a.manifest_version+' • '+(a.permissions||[]).length+' permissões • '+(a.content_scripts||[]).length+' scripts de conteúdo')
   if(a.engines?.vscode){
    const c=a.contributes||{}
    for(const [kind,entries] of Object.entries({Comando:c.commands,Atalho:c.keybindings,Tema:c.themes,Snippet:c.snippets,Painel:Object.values(c.views||{}).flat(),Menu:Object.values(c.menus||{}).flat()})){
     if(!Array.isArray(entries))continue
     const src=o.read(root,f)
     for(const item of entries.slice(0,30)){
      const label=String(item.title||item.label||item.name||item.command||item.path||item.id||'').slice(0,100)
      const index=src.indexOf(JSON.stringify(item.command||item.path||item.id||label))
      if(label)record('Extensões',kind+' · '+label,f,index<0?1:src.slice(0,index).split('\n').length,[item.command,item.key,item.path,item.when].filter(Boolean).join('  ·  ').slice(0,350)||'Contribuição no manifesto.')
     }
    }
   }
   if(a.engines?.vscode)record('Extensões',String(a.displayName||a.name),f,1,'VS Code '+a.engines.vscode+' • '+(a.contributes?.commands||[]).length+' comandos')
  }catch{}
 }
 const rules=[
 ['Extensões','Webview VS Code',/createWebviewPanel\(|resolveWebviewView\(/,'Painel localizado no Extension Host.'],
 ['Ferramentas','Mapa de eventos',/\.onclick\s*=|addEventListener\s*\(/,'Associa uma ação da interface ao código que responde a ela.'],
 ['Efeitos','Sombra',/(?:box-shadow|text-shadow)\s*:|drop-shadow\(/,'Sombra aplicada ao componente.'],
 ['Efeitos','Gradiente',/(?:radial|linear)-gradient\(|createLinearGradient\(/,'Transição de cor identificada no desenho.'],
 ['Técnicas','Curva Bézier',/bezierCurveTo\(|cubic-bezier\(/,'Interpolação por pontos de controle.'],
 ['Técnicas','Persistência local',/localStorage\.setItem\(/,'Gravação de estado no navegador.'],
 ['Receitas','Animação por quadro',/requestAnimationFrame\(/,'Agenda uma atualização antes do próximo quadro.'],
 ['Ferramentas','Leitura de imagem',/getImageData\(|createImageBitmap\(/,'Acesso aos pixels ou à representação da imagem.'],
 ['Receitas','Validação de formulário',/checkValidity\(|reportValidity\(/,'Consulta as restrições do formulário.']]
 for(const file of map.files.slice(0,800)){
  if(budget<=0||found.length>=270)break
  try{
   const path=o.resolve(root,file),bytes=fs.statSync(path).size
   if(bytes>budget)continue
   budget-=bytes
   const src=fs.readFileSync(path,'utf8')
   const line=i=>src.slice(0,i).split('\n').length
   for(const [type,name,re,why] of rules){const m=re.exec(src);if(m)record(type,name,file,line(m.index),why)}
   let count=0
   for(const m of src.matchAll(/(?:^|\n)[\t ]*(?:export\s+)?(?:async\s+)?(?:class|function|def|func|fn)\s+([a-zA-Z_$][\w$]{2,60})/g)){
    if(++count>5)break
    const motor=/engine|motor|renderer|parser|solver|pipeline|compiler/i.test(m[1])
    record(motor?'Motores':'Skills',m[1],file,line(m.index+m[0].length),'Definição localizada por análise estática. Confira dependências e licença antes de reutilizar.')
   }
  }catch{}
 }
 return found
}
function generate(target,items){
 if(!Array.isArray(items)||items.length>500)throw Error('Limite de 500 componentes')
 const controls=items.map((a,i)=>({id:'item'+(i+1),label:String(a.text||a.label||'Item').slice(0,150),action:String(a.action||a.text||a.label||'Item').slice(0,180),kind:String(a.kind||'Button').slice(0,30)}))
 const files={},json=x=>JSON.stringify(x,null,2)
 files['projeto.rip.json']=json({version:1,target,controls})
 if(target==='vscode'){
  files['package.json']=json({name:'rip-painel',displayName:'RIP • Painel',version:'0.1.0',publisher:'local',engines:{vscode:'^1.85.0'},main:'./extension.js',contributes:{commands:controls.map(n=>({command:'rip.'+n.id,title:n.label}))}})
  files['extension.js']="const vscode = require('vscode')\nexports.activate = context => {\n    for (const c of require('./projeto.rip.json').controls) {\n        context.subscriptions.push(vscode.commands.registerCommand('rip.' + c.id, () => vscode.window.showInformationMessage(c.action)))\n    }\n}\n"
 }else if(['browser','mobile'].includes(target)){
  const web=target==='mobile'
  if(web)files['app.webmanifest']=json({name:'Painel RIP',short_name:'RIP',start_url:'./index.html',display:'standalone',background_color:'#0e1e2b',theme_color:'#59daca'})
  else files['manifest.json']=json({manifest_version:3,name:'Painel RIP',version:'1.0.0',action:{default_popup:'index.html'}})
  files['index.html']='<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Painel RIP</title>'+(web?'<link rel="manifest" href="app.webmanifest">':'')+'<link rel="stylesheet" href="app.css"><main></main><output></output><script src="app.js"></script></html>'
  files['app.css']='body{background:#0e1e2b;color:white;min-width:280px;max-width:480px;margin:auto;padding:16px;font:15px system-ui}main{display:grid;gap:10px}main>*{box-sizing:border-box;padding:12px;border:0;border-radius:7px}button{background:#59daca;color:#071623}output{display:block;margin-top:16px}'
  files['app.js']='const controls = '+json(controls)+'\n'+
   "for (const c of controls) {\n    const node = document.createElement(c.kind === 'TextBox' ? 'input' : c.kind === 'Label' ? 'label' : 'button')\n    node.textContent = node.placeholder = c.label\n    node.onclick = () => document.querySelector('output').textContent = c.action\n    document.querySelector('main').append(node)\n}\n"
 }else throw Error('Alvo desconhecido')
 return files
}
module.exports={catalog,generate}
