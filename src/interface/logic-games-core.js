(function(root,factory){"use strict"; const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.RIPLogicLab=api;})(globalThis,function(){"use strict";
const LIMITS=Object.freeze({source:8000,lines:200,steps:512,depth:12,range:100});
const COMMANDS=new Set(["move","harvest","plant","water","collect","sort"]);
const PREDICATES=new Set(["ready","free","star","item","remaining"]);
const RESERVED=new Set(["for","while","if","else","def","range","True","False",...COMMANDS,...PREDICATES]);
function bad(line,msg){throw new Error("Linha "+line+": "+msg)}
function name(v,line){if(!/^[a-z][a-z0-9_]{0,23}$/.test(v)||RESERVED.has(v))bad(line,"nome inválido ou reservado");return v;}
function args(v,line){if(v==="")return [];return v.split(",").map(x=>x.trim()).map(x=>atom(x,line));}
function atom(v,line){if(/^-?\d{1,4}$/.test(v))return {t:"lit",v:Number(v)};
 if(v==="True"||v==="False")return {t:"lit",v:v==="True"};
 if(/^("[NESWAB]"|'[NESWAB]')$/.test(v))return {t:"lit",v:v[1]};
 let m=v.match(/^([a-z][a-z0-9_]{0,23})\(([^()]*)\)$/);
 if(m&&PREDICATES.has(m[1]))return {t:"pred",n:m[1],a:args(m[2],line)};
 if(/^[a-z][a-z0-9_]{0,23}$/.test(v))return {t:"var",v:name(v,line)};
 bad(line,"expressão não permitida");}
function expression(v,line){let m=v.match(/^(.+?)\s*(==|!=|<=|>=|<|>|\+|-)\s*(.+)$/);if(m&&!/^-[0-9]+$/.test(v))return {t:"bin",op:m[2],a:atom(m[1].trim(),line),b:atom(m[3].trim(),line)};return atom(v.trim(),line);}
function parse(src){
 if(typeof src!=="string"||src.length>LIMITS.source)throw Error("Código excede o limite.");
 const raw=src.replace(/\r\n?/g,"\n").split("\n");if(raw.length>LIMITS.lines)throw Error("Muitas linhas.");
 const rows=raw.map((s,i)=>{if(s.includes("\t"))bad(i+1,"use quatro espaços, sem tabulações");let p=s.trim();if(!p||p.startsWith("#"))return null;let num=s.length-s.trimStart().length;if(num%4)bad(i+1,"indentação em múltiplos de quatro espaços");return {d:num/4,t:p,line:i+1};}).filter(Boolean);
 let cursor=0;function block(d){if(d>LIMITS.depth)throw Error("Blocos demais.");let out=[];while(cursor<rows.length){let r=rows[cursor];if(r.d<d)break;if(r.d>d)bad(r.line,"indentação inesperada");if(r.t==="else:")break;cursor++;let m,n;
  function child(){if(rows[cursor]?.d!==d+1)bad(r.line,"bloco deve ter quatro espaços e pelo menos uma instrução");return block(d+1);}
  if((m=r.t.match(/^for ([a-z][a-z0-9_]{0,23}) in range\(([^()]*)\):$/)))n={k:"for",var:name(m[1],r.line),expr:expression(m[2],r.line),body:child()};
  else if((m=r.t.match(/^while (.+):$/)))n={k:"while",expr:expression(m[1],r.line),body:child()};
  else if((m=r.t.match(/^if (.+):$/))){n={k:"if",expr:expression(m[1],r.line),body:child(),other:[]};if(rows[cursor]?.d===d&&rows[cursor].t==="else:"){cursor++;n.other=child();}}
  else if((m=r.t.match(/^def ([a-z][a-z0-9_]{0,23})\(\):$/))){if(d!==0)bad(r.line,"def apenas no topo");n={k:"def",fn:name(m[1],r.line),body:child()};}
  else if((m=r.t.match(/^([a-z][a-z0-9_]{0,23})\s*=\s*(.+)$/)))n={k:"set",var:name(m[1],r.line),expr:expression(m[2],r.line)};
  else if((m=r.t.match(/^([a-z][a-z0-9_]{0,23})\(([^()]*)\)$/)))n=COMMANDS.has(m[1])?{k:"cmd",fn:m[1],args:args(m[2],r.line)}:{k:"call",fn:name(m[1],r.line),args:args(m[2],r.line)};
  else bad(r.line,"instrução fora da linguagem do laboratório");
  out.push({...n,line:r.line});
 }return out;}
 const ast=block(0);if(cursor!==rows.length)bad(rows[cursor].line,"else sem if");if(!ast.length)throw Error("Escreva uma instrução.");return ast;
}
const dir={N:[0,-1],S:[0,1],E:[1,0],W:[-1,0]};
const modes={farm:{label:"Horta de drones",description:"Programe um drone virtual que planta, rega e colhe. A automação nasce do seu código.",commands:['move("E")',"plant()","water()","harvest()","ready()"]},maze:{label:"Robô labirinto",description:"Resolva rotas e encontre estrelas sem atravessar paredes. Controle o robô por código.",commands:['move("E")',"collect()",'free("E")',"star()"]},factory:{label:"Fábrica de algoritmos",description:"Organize uma esteira de peças A/B com testes, variáveis e decisões. A ordem das peças muda.",commands:['sort("A")','sort("B")',"item()","remaining()"]}};
const levels=[
 {id:"f1",mode:"farm",topic:"Sequência",title:"Primeira colheita",goal:"Colha a cultura madura sob o drone.",hint:"harvest() colhe a cultura madura da casa atual.",map:["R."],target:1,need:[],solution:"harvest()"},
 {id:"f2",mode:"farm",topic:"Sequência",title:"Plantar e regar",goal:"Plante, regue e colha a casa vazia.",hint:"Cada ação depende do estado deixado pela anterior.",map:["."],target:1,need:[],solution:"plant()\nwater()\nharvest()"},
 {id:"f3",mode:"farm",topic:"Laço for",title:"Canteiro em linha",goal:"Colha três casas maduras; use um for.",hint:"O laço pode repetir colheita e deslocamento. A última casa é uma margem vazia.",map:["RRR."],target:3,need:["for"],solution:'for i in range(3):\n    harvest()\n    move("E")'},
 {id:"f4",mode:"farm",topic:"Condicional",title:"Somente maduras",goal:"Colha os dois frutos maduros sem tentar colher casas vazias. Use if.",hint:"ready() devolve True somente para cultura madura.",map:["R.R."],target:2,need:["if"],solution:'for i in range(3):\n    if ready():\n        harvest()\n    move("E")'},
 {id:"f5",mode:"farm",topic:"Variáveis",title:"Número de culturas",goal:"Colha quatro casas, com a quantidade guardada em variável e repetição.",hint:"O nome n pode guardar o tamanho do canteiro e aparecer dentro de range(n).",map:["RRRR."],target:4,need:["set","for"],solution:'n = 4\nfor i in range(n):\n    harvest()\n    move("E")'},
 {id:"f6",mode:"farm",topic:"Funções",title:"Rotina de cultivo",goal:"Colha três casas inicialmente vazias, usando uma função chamada três vezes.",hint:"Defina uma função com def para a rotina de cultivo; faça três chamadas ou um laço.",map:["...."],target:3,need:["call","def"],solution:'def cultivar():\n    plant()\n    water()\n    harvest()\n    move("E")\nfor i in range(3):\n    cultivar()'},
 {id:"m1",mode:"maze",topic:"Sequência",title:"Chegar à saída",goal:"Vá até a bandeira G.",hint:"E é leste (direita).",map:["..G"],need:[],solution:'move("E")\nmove("E")'},
 {id:"m2",mode:"maze",topic:"Sequência",title:"Contornar muro",goal:"Contorne a parede #; chegue à bandeira.",hint:"Desça primeiro (S) e volte à linha superior (N).",map:[".#G","..."],need:[],solution:'move("S")\nmove("E")\nmove("E")\nmove("N")'},
 {id:"m3",mode:"maze",topic:"Laço for",title:"Corredor longo",goal:"Percorra quatro casas com for e chegue à saída.",hint:"range(4) permite repetir o mesmo passo quatro vezes.",map:["....G"],need:["for"],solution:'for i in range(4):\n    move("E")'},
 {id:"m4",mode:"maze",topic:"Condicional",title:"Decidir a rota",goal:"Use if com free() para contornar a parede e chegar à bandeira.",hint:"free(\"E\") testa se a célula à direita está livre; else escolhe alternativa.",map:[".#G","..."],need:["if"],solution:'if free("E"):\n    move("E")\nelse:\n    move("S")\nmove("E")\nmove("E")\nmove("N")'},
 {id:"m5",mode:"maze",topic:"Enquanto",title:"Coletar durante percurso",goal:"Colete três estrelas com while e chegue à bandeira.",hint:"Use enquanto o caminho para E estiver livre e teste star() antes ou depois do movimento.",map:[".***G"],need:["while"],solution:'while free("E"):\n    move("E")\n    if star():\n        collect()'},
 {id:"m6",mode:"maze",topic:"Funções",title:"Comando reutilizável",goal:"Use função para coletar duas estrelas e alcançar saída.",hint:"Agrupe passos em uma função; uma função pode realizar move() e collect().",map:[".*.*G"],need:["def","call"],solution:'def pegar():\n    move("E")\n    collect()\n    move("E")\nfor i in range(2):\n    pegar()'},
 {id:"a1",mode:"factory",topic:"Sequência",title:"Primeira peça",goal:"Separe a peça A no contêiner A.",hint:'sort("A") coloca a próxima peça no contêiner A.',queue:"A",need:[],solution:'sort("A")'},
 {id:"a2",mode:"factory",topic:"Sequência",title:"Duas categorias",goal:"Classifique A, depois B, na ordem da esteira.",hint:"O primeiro comando atua sobre a primeira peça.",queue:"AB",need:[],solution:'sort("A")\nsort("B")'},
 {id:"a3",mode:"factory",topic:"Laço for",title:"Lote uniforme",goal:"Separe quatro peças A usando repetição for.",hint:"Uma única ação pode ser repetida quatro vezes.",queue:"AAAA",need:["for"],solution:'for i in range(4):\n    sort("A")'},
 {id:"a4",mode:"factory",topic:"Condicional",title:"Lote misto",goal:"Separe cinco peças usando teste do tipo e if.",hint:"item() devolve A ou B; use comparação == com aspas.",queue:"ABBAA",need:["if"],solution:'for i in range(5):\n    if item() == "A":\n        sort("A")\n    else:\n        sort("B")'},
 {id:"a5",mode:"factory",topic:"Variáveis",title:"Contagem dinâmica",goal:"Conte as peças restantes em uma variável e programe a classificação inteira.",hint:"remaining() dá a quantidade restante. Guarde em n e repita n vezes.",queue:"BABABA",need:["set","for"],solution:'n = remaining()\nfor i in range(n):\n    if item() == "A":\n        sort("A")\n    else:\n        sort("B")'},
 {id:"a6",mode:"factory",topic:"Funções e while",title:"Esteira autônoma",goal:"Classifique todas as sete peças usando uma função e while.",hint:"Crie uma função que decide a categoria atual; enquanto remaining() > 0, chame-a.",queue:"BAABABB",need:["def","call","while"],solution:'def classificar():\n    if item() == "A":\n        sort("A")\n    else:\n        sort("B")\nwhile remaining() > 0:\n    classificar()'}
];
function lesson(id){const x=levels.find(x=>x.id===id);if(!x)throw Error("Aula inexistente");return x;}
function start(id,src){const l=lesson(id),ast=parse(src),state={x:0,y:0,map:l.map?l.map.map(s=>s.split("")):[],queue:l.queue?[...l.queue]:[],harvested:0,stars:0,bins:{A:0,B:0},used:[],steps:0,line:0,message:"Pronto",status:"ready"},vars=new Map(),fns=new Map(),used=new Set();let active=true;
 const tile=()=>state.map[state.y]?.[state.x];
 function free(d){if(!Object.hasOwn(dir,d))throw Error('Direção inválida: use N, E, S ou W.');let [a,b]=dir[d],c=state.map[state.y+b]?.[state.x+a];return c!==undefined&&c!=="#";}
 function pred(n,a){if(n==="free"){if(a.length!==1||l.mode==="factory")throw Error("free(direção) é da grade.");return free(a[0]);}if(a.length)throw Error(n+" não recebe argumentos.");if(n==="ready"&&l.mode==="farm")return tile()==="R";if(n==="star"&&l.mode==="maze")return tile()==="*";if(n==="item"&&l.mode==="factory")return state.queue[0]||null;if(n==="remaining"&&l.mode==="factory")return state.queue.length;throw Error("Sensor não disponível neste mundo.");}
 function ev(e){if(e.t==="lit")return e.v;if(e.t==="var"){if(!vars.has(e.v))throw Error("Variável não definida: "+e.v);return vars.get(e.v);}if(e.t==="pred")return pred(e.n,e.a.map(ev));let a=ev(e.a),b=ev(e.b);if(e.op==="==")return a===b;if(e.op==="!=")return a!==b;if(typeof a!=="number"||typeof b!=="number")throw Error("Operador exige números.");switch(e.op){case "<":return a<b;case ">":return a>b;case "<=":return a<=b;case ">=":return a>=b;case "+":case "-":{let v=e.op==="+"?a+b:a-b;if(!Number.isSafeInteger(v)||Math.abs(v)>10000)throw Error("Número além do limite.");return v;}default:throw Error("Operador inválido.");}}
 function test(e){let v=ev(e);if(typeof v!=="boolean")throw Error("Condição deve ser True/False.");return v;}
 function runCmd(n,args){if(n==="move"){if(l.mode==="factory"||args.length!==1||!free(args[0]))throw Error("Movimento bloqueado ou inválido.");let [x,y]=dir[args[0]];state.x+=x;state.y+=y;return "Moveu "+args[0];}
 if(n==="sort"&&l.mode==="factory"){if(args.length!==1||!["A","B"].includes(args[0])||!state.queue.length)throw Error("sort() precisa de uma peça e um destino A/B.");if(state.queue[0]!==args[0])throw Error("Peça "+state.queue[0]+" não pertence ao contêiner "+args[0]+".");state.queue.shift();state.bins[args[0]]++;return "Peça enviada a "+args[0];}
 if(args.length)throw Error("Esta ação não recebe argumentos.");
 if(n==="collect"&&l.mode==="maze"){if(tile()!=="*")throw Error("Não há estrela aqui.");state.map[state.y][state.x]=".";state.stars++;return "Estrela coletada";}
 if(l.mode==="farm"){let t=tile();if(n==="plant"&&t==="."){state.map[state.y][state.x]="P";return "Semente plantada";}if(n==="water"&&t==="P"){state.map[state.y][state.x]="R";return "Cultura regada e madura";}if(n==="harvest"&&t==="R"){state.map[state.y][state.x]=".";state.harvested++;return "Colheita +1";}}
 throw Error("Ação "+n+" indisponível para a célula/estado atual.");
 }
 function tick(n){if(++state.steps>LIMITS.steps){state.steps=LIMITS.steps;throw Error("Limite de instruções do simulador atingido. Revise o laço.");}state.line=n.line;used.add(n.k);state.used=[...used];}
 function* exec(nodes,depth=0){if(depth>LIMITS.depth)throw Error("Limite de chamadas atingido.");for(let n of nodes){
  if(n.k==="while"){while(true){tick(n);let go=test(n.expr);state.message="while: "+(go?"verdadeiro":"falso");yield; if(!go)break;yield* exec(n.body,depth+1);}continue;}
  tick(n);
  if(n.k==="for"){let k=ev(n.expr);if(!Number.isInteger(k)||k<0||k>LIMITS.range)throw Error("range() aceita inteiro entre 0 e "+LIMITS.range+".");state.message="for: "+k+" iterações";yield;for(let i=0;i<k;i++){tick(n);vars.set(n.var,i);state.message=n.var+" = "+i;yield;yield* exec(n.body,depth+1);}continue;}
  if(n.k==="if"){let t=test(n.expr);state.message="if: "+(t?"verdadeiro":"falso");yield;yield* exec(t?n.body:n.other,depth+1);continue;}
  if(n.k==="def"){if(fns.has(n.fn))throw Error("Função já definida.");fns.set(n.fn,n.body);state.message="Função definida: "+n.fn;yield;continue;}
  if(n.k==="call"){if(n.args.length||!fns.has(n.fn))throw Error("Função desconhecida ou com argumentos.");state.message="Chamando "+n.fn;yield;yield* exec(fns.get(n.fn),depth+1);continue;}
  if(n.k==="set"){let v=ev(n.expr);vars.set(n.var,v);state.message=n.var+" = "+String(v);yield;continue;}
  state.message=runCmd(n.fn,n.args.map(ev));yield;
 }}
 const it=exec(ast);
 function goal(){return (l.mode==="farm"?state.harvested===l.target:l.mode==="maze"?tile()==="G"&&!state.map.flat().includes("*"):state.queue.length===0)&&l.need.every(k=>used.has(k));}
 function step(){if(!active)return state;state.status="running";try{let r=it.next();if(r.done){active=false;state.status=goal()?"passed":"failed";state.message=goal()?"Objetivo concluído!":"O objetivo ou conceito obrigatório não foi demonstrado.";}}catch(e){active=false;state.status="error";state.message="Linha "+state.line+": "+e.message;}return state;}
 return {state,step,run(){while(active)step();return state;},lesson:l};
}
function progress(storage){const key="rip-logic-games-progress-v1";let data={};try{let x=JSON.parse(storage.getItem(key)||"{}");for(let l of levels)if(x?.[l.id]===true)data[l.id]=true;}catch{}return {get(id){return data[id]===true;},count(mode){return levels.filter(x=>x.mode===mode&&data[x.id]).length;},mark(id){lesson(id);data[id]=true;try{storage.setItem(key,JSON.stringify(data));}catch{}},snapshot(){return {...data};}};}
return {LIMITS,modes,levels,lesson,parse,start,progress};
});
