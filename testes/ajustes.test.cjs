'use strict'
const assert=require('assert'),fs=require('fs'),os=require('os'),p=require('path'),J=require('../src/mesas/ajustes.cjs'),V=require('../src/mesas/provas.cjs'),R=require('../src/mesas/reparo.cjs')
let n=0;const ok=(c,m)=>{assert(c,m);n++},tmp=fs.mkdtempSync(p.join(os.tmpdir(),'rip-aj-')),base=p.join(tmp,'_bk'),redeArq=p.join(tmp,'rede.json')
const pr=(nome,arqs)=>{const d=p.join(tmp,nome);for(const [f,s] of Object.entries(arqs)){fs.mkdirSync(p.dirname(p.join(d,f)),{recursive:true});fs.writeFileSync(p.join(d,f),s)}return d}
const HTML='<!doctype html><html><head><link rel="stylesheet" href="estilo.css"></head><body><h1 id="titulo">Loja</h1><ul id="lista"></ul><button id="somar" onclick="somarTudo()">Somar</button><script src="app.js"></script></body></html>'
const JS=`const produtos=[{nome:'Vaso',preco:20},{nome:'Chaveiro',preco:7}];
let total=0;
function mostrar(){
  const lista=document.getElementById('lista');
  for(const x of produtos){
    const li=document.createElement('li');
    li.textContent=x.nome+' R$ '+x.preco;
    lista.appendChild(li);
  }
}
function somarTudo(){
  total=produtos.reduce((a,x)=>a+x.preco,0);
  document.querySelector('#titulo').textContent='Total '+total;
}
mostrar();
`,CSS='body{margin:0;color:#234}\n#lista{padding:4px}\n@media (max-width:600px){\n  #lista{padding:0}\n}\n'
const caso=async(nome,arqs,espera)=>{const d=pr(nome,arqs),r=await J.ajustar({alvo:d,rodar:false},{base,redeArq});ok(r.situacao==='consertado',nome+': '+r.situacao+' '+JSON.stringify(r.depois)+JSON.stringify(r.feitos));for(const [f,s] of Object.entries(espera||{}))ok(fs.readFileSync(p.join(d,f),'utf8').replace(/\s/g,'')===s.replace(/\s/g,''),nome+' '+f+' ficou diferente do certo:\n'+fs.readFileSync(p.join(d,f),'utf8'));return {d,r}}
;(async()=>{
 const W={'index.html':HTML,'app.js':JS,'estilo.css':CSS}
 { const r=await J.ajustar({alvo:pr('bom',W),rodar:false},{base,redeArq});ok(r.situacao==='sem-erro','programa bom: '+JSON.stringify(r.antes)) }
 const {d,r}=await caso('chave',{...W,'app.js':JS.replace("    lista.appendChild(li);\n  }\n}","    lista.appendChild(li);\n  }\n")},{'app.js':JS})
 J.desfazer(r.recibo,{base,redeArq});ok(!fs.readFileSync(p.join(d,'app.js'),'utf8').includes('li);\n  }\n}'),'desfazer devolve o arquivo antigo')
 assert.throws(()=>J.desfazer(r.recibo,{base,redeArq}),/já foi/);n++
 await caso('paren',{...W,'app.js':JS.replace("x.preco,0);","x.preco,0;")},{'app.js':JS})
 await caso('nome',{...W,'app.js':JS.replace('for(const x of produtos)','for(const x of prodtuos)')},{'app.js':JS})
 await caso('id',{...W,'app.js':JS.replace("ById('lista')","ById('listta')")},{'app.js':JS})
 await caso('membro',{...W,'app.js':JS.replace('createElement','createElemnt').replace("li.textContent",'li.textContnet')},{'app.js':JS})
 await caso('onclick',{...W,'index.html':HTML.replace('somarTudo()','somaTudo()')},{'index.html':HTML})
 await caso('arquivo',{...W,'index.html':HTML.replace('app.js','ap.js').replace('estilo.css','css/estilo.css')},{'index.html':HTML})
 await caso('css',{...W,'estilo.css':CSS.replace('4px}','4px')},{'estilo.css':CSS})
 await caso('const',{...W,'app.js':JS.replace('let total','const total')},{'app.js':JS})
 await caso('varios',{...W,'app.js':JS.replace('for(const x of produtos){','for(const x of prodtos){').replace("{nome:'Chaveiro',preco:7}]","{nome:'Chaveiro',preco:7}").replace('function somarTudo','funtcion somarTudo'),'estilo.css':CSS.replace('0}\n}','0}\n')},{'app.js':JS,'estilo.css':CSS})
 await caso('json',{'dados.json':"{\n  // comentário\n  'nome': 'Vaso',\n  \"preco\": 20,\n}\n"},{'dados.json':'{"nome":"Vaso","preco":20}'})
 await caso('json2',{'dados.json':'{\n "a": 1\n "b": [1, 2],\n "c": {"d": 3}\n}\n'},{'dados.json':'{"a":1,"b":[1,2],"c":{"d":3}}'})
 await caso('node',{'a.js':"'use strict';\nconst x = fs.readFileSync('b.txt','utf8');\nmodule.exports = x;\n"})
 if(await V.python()){
  const PY='import json\n\ndef carregar(caminho):\n    with open(caminho) as f:\n        return json.load(f)\n\ndef somar(itens):\n    total = 0\n    for i in itens:\n        total += i\n    return total\n\nprint(somar([1, 2, 3]))\n'
  await caso('py-dois-pontos',{'main.py':PY.replace('for i in itens:','for i in itens')},{'main.py':PY})
  await caso('py-nome',{'main.py':PY.replace('return total','return totla')},{'main.py':PY})
  await caso('py-import',{'main.py':PY.replace('import json\n\n','')})
  await caso('py-paren',{'main.py':PY.replace('[1, 2, 3]))','[1, 2, 3])')},{'main.py':PY})
  await caso('py-print',{'main.py':PY.replace(/print\((.*)\)\n$/,'print $1\n')},{'main.py':PY})
  const rec=await caso('py-recuo',{'main.py':PY.replace('    return total','     return total')});ok(/\n    return total/.test(fs.readFileSync(p.join(rec.d,'main.py'),'utf8')),'recuo certo')
  const {d:dp}=await caso('py-modulo',{'main.py':'import contas\nprint(contas.soamr(1,2))\n','contas.py':'def somar(a,b):\n    return a+b\n'},{'main.py':'import contas\nprint(contas.somar(1,2))\n'})
  const {d:dx}=await (async()=>{const d=pr('py-roda',{'main.py':'dados = {"nome": "Ana"}\nprint(dados["nmoe"])\n'});const r=await J.ajustar({alvo:d,rodar:true},{base,redeArq});ok(r.situacao==='consertado','erro só ao rodar (python): '+JSON.stringify(r));return {d}})();ok(/\["nome"\]/.test(fs.readFileSync(p.join(dx,'main.py'),'utf8')),'chave certa')
  const fora=p.join(os.tmpdir(),'..','rip-nao-pode.txt');const d3=pr('py-freio',{'main.py':'open(r"'+p.resolve(os.homedir(),'rip-nao-pode.txt')+'","w").write("x")\nimport subprocess\nsubprocess.run(["echo","oi"])\n'});await J.ajustar({alvo:d3,rodar:true},{base,redeArq});ok(!fs.existsSync(p.resolve(os.homedir(),'rip-nao-pode.txt')),'o teste não grava fora da cópia')
 }
 { const d=pr('crlf',{'a.js':'function a(){\r\n  return 1;\r\n}\r\nfunction b({\r\n  return 2;\r\n}\r\n'});const r=await J.ajustar({alvo:d,rodar:false},{base,redeArq});ok(r.situacao==='consertado'&&/function b\(\)\{\r\n/.test(fs.readFileSync(p.join(d,'a.js'),'utf8')),'mantém as quebras de linha do Windows: '+fs.readFileSync(p.join(d,'a.js'),'utf8')) }
 { const d=pr('perdido',{'a.js':'xyzabc();\n'});const r=await J.ajustar({alvo:d,rodar:false},{base,redeArq});ok(r.situacao==='sem-erro'&&r.suspeitas.length===1&&fs.readFileSync(p.join(d,'a.js'),'utf8')==='xyzabc();\n','nome desconhecido vira suspeita, sem mexer') }
 console.log('ajustes: '+n+' verificações aprovadas');fs.rmSync(tmp,{recursive:true,force:true})
})().catch(e=>{console.error(e.message);process.exit(1)})
