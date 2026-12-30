(()=>{
'use strict'
// As aulas usam um subconjunto fechado. Nenhuma string vira código do navegador.
const modes=[
 ['DroneFarm','Colheita seletiva','maturidade',[92,44,85,35,65,98],['examinar','colher','recarregar'],'>= 80','< 30','Duas aeronaves alternam fileiras. Cada colheita custa 40% da bateria e ocupa uma caixa. A recarga envia as caixas ao silo.'],
 ['MarsCode','Travessia de Jezero','distancia',[8,2,6,1,7,3],['medir','desviar','avancar'],'< 4','>= 4','O LiDAR mede a distância em metros. Abaixo de 4 m, desvie lateralmente. Nos demais pontos, avance para coletar hematita.'],
 ['CyberGrid','Rede de emergência','carga',[95,35,92,40,85,30],['monitorar','redistribuir','proteger'],'> 80','> 80','A rede é um anel. Transfira 20 unidades do nó sobrecarregado ao vizinho menos ocupado. Ative o escudo antes da transferência.'],
 ['EcoCode','Reserva de polinizadores','polen',[2,0,3,0,1,0],['visitar','coletar','polinizar'],'> 0','== 0','As flores com pólen doam uma porção. Leve uma porção a cada flor sem pólen. Na última fase crie uma abelha que herda os movimentos de Agente.'],
 ['Terminal','Prática guiada','valor',[1,2,3,4,5,6],['mostrar','mostrar','mostrar'],'> 3','> 3','O terminal simula a saída do programa. Compare cada linha com o valor atual da lista.']
]
const languages=['Python','JavaScript','TypeScript','C++','C#']
const tasks=[
 ['Examine as seis fileiras.','Colha só as fileiras com maturidade a partir de 80%.','Colha as maduras e recarregue cada drone abaixo de 30%.'],
 ['Meça os seis pontos da rota.','Desvie das três rochas a menos de 4 m.','Desvie das rochas e recolha as três amostras nos trechos livres.'],
 ['Monitore as seis subestações.','Reduza todas as cargas a 80 ou menos.','Proteja os três pontos críticos antes de redistribuir.'],
 ['Visite as seis flores.','Colete pólen nas três flores doadoras.','Use uma subclasse para coletar e polinizar três flores.'],
 ['Imprima os seis números na ordem.','Mostre apenas 4, 5 e 6.','Mostre o dobro dos valores acima de 3.']
]
function template(m,k,l){
 const [, ,v,data,[scan,act,extra],cond,cond2]=modes[m], py=l===0,js=l===1||l===2,cpp=l===3,cs=l===4,eco=m===3&&k===2
 const end=py?'':';',P=py?'print':js?'console.log':cpp?'std::cout << ':'Console.WriteLine'
 const arr=data.join(', '),list=py?'dados = ['+arr+']':js?'const dados = ['+arr+'];':'int dados[] = {'+arr+'};'
 const lines=[cs?list.replace('dados[]','[] dados'):list]
 const block=(head,body)=>[head+(py?':':' {'),...body.map(x=>'    '+x),...py?[]:['}']]
 const test=(check,cmd)=>block(py?'if '+check:'if ('+check+')',[cmd])
 const call=fn=>fn+'()'+end
 let body=[call(scan)]
 if(m===4){
  const exp=v+(k===2?' * 2':'')
  const log=cpp?P+exp+' << std::endl;':P+'('+exp+')'+end
  body=k?test(cond.replace(/^/,v+' '),log):[log]
 }else if(k){
  const action=test(v+' '+cond,call(act))
  if(k===2&&m===2)body.push(...test(v+' '+cond2,call(extra)))
  body.push(...action)
  if(k===2&&m!==2)body.push(...test((m===0?'bateria':v)+' '+cond2,call(extra)))
 }
 if(eco){
  const head=py?'class Abelha(Agente)':js?'class Abelha extends Agente':cpp?'class Abelha : public Agente':'class Abelha : Agente'
  const method=py?'def agir(self, polen)':js?'agir(polen'+(l===2?': number':'')+')':cpp?'public: void agir(int polen)':'public void agir(int polen)'
  const definition=block(head,block(method,body))
  if(cpp)definition[definition.length-1]='};'
  lines.push(...definition,py?'abelha = Abelha()':js?'const abelha = new Abelha();':cpp?'Abelha abelha;':'Abelha abelha = new Abelha();')
  body=['abelha.agir(polen)'+end]
 }
 const loop=py?'for '+v+' in dados':js?'for (const '+v+' of dados)':cpp?'for (int '+v+' : dados)':'foreach (int '+v+' in dados)'
 lines.push(...block(loop,body))
 return lines.join('\n').replace('int []','int[]')
}
function lesson(m,k,l){
 const solution=template(m,k,l)
 let start=solution.replace(m===4?'1, 2, 3, 4, 5, 6':modes[m][3].join(', '),modes[m][3].slice(0,3).join(', '))
 let hint='Complete a lista dados com '+modes[m][3].slice(3).join(', ')+'. O laço percorre um valor por vez.'
 if(k){
  const test=modes[m][k===2?6:5]
  start=solution.replace(test,test.includes('==')?'== 9':test.replace(/\d+/,'100'))
  hint='Ajuste a comparação para '+test+'. A condição decide quando o bloco interno roda.'
  if(m===2&&k===2){start=solution.replace('proteger()','monitorar()');hint='Troque o segundo monitorar() por proteger() antes da transferência.'}
  if(m===3&&k===2){start=solution.replace('Agente','Base').replace('== 0','== 2');hint='Herde de Agente. No método agir, polinize quando polen == 0.'}
  if(m===4&&k===2){start=solution.replace('* 2','* 1');hint='Dentro do bloco condicional, multiplique valor por 2.'}
 }
 return {solution,start,hint,goal:tasks[m][k]}
}
function run(m,k,l,code){
 const [, ,v,data,[scan,act,extra]]=modes[m],py=l===0
 if(code.length>5000)throw Error('Limite de 5.000 caracteres.')
 let rows=code.split('\n').map((s,i)=>({n:i+1,s:s.replace(py?/#.*/:/\/\/.*/,'').replace(/\t/g,'    ').trimEnd()})).filter(x=>x.s.trim())
 const fail=(n,msg)=>{throw Error('Linha '+n+' · '+msg)}
 if(!rows.length)fail(1,'Escreva a lista e o laço.')
 const norm=s=>s.trim().replace(/\s+/g,' ')
 const model=template(m,k,l).split('\n')
 const numbers=rows[0].s.match(/[\[{]([\d, ]+)[\]}]/)?.[1]
 if(!numbers||norm(rows[0].s).replace(numbers,'@')!==model[0].replace(data.join(', '),'@'))fail(rows[0].n,'Revise a declaração de dados.')
 const vals=numbers.split(',').map(x=>x.trim()?Number(x):NaN)
 if(vals.length>12||vals.some(x=>!Number.isInteger(x)||x>999))fail(1,'Use até 12 números de 0 a 999.')
 rows.shift()
 const eco=m===3&&k===2
 const loop=model.find(s=>s.startsWith('for'))
 function take(expected){
  const row=rows.shift()
  if(!row||norm(row.s)!==norm(expected))fail(row?.n||1,'Esperado '+expected.trim())
 }
 if(eco){take(model[1]);take(model[2])}else take(loop)
 function parse(depth){
  if(depth>6)fail(rows[0]?.n,'Reduza os blocos aninhados.')
  const list=[]
  while(rows.length){
   const {n,s}=rows[0],t=norm(s),indent=s.length-s.trimStart().length
   if(py&&indent<depth*4)break
   if(py&&indent!==depth*4)fail(n,'Use quatro espaços por nível.')
   rows.shift()
   if(!py&&t==='}'){if(!list.length)fail(n,'Bloco vazio.');return list}
   const branch=t.match(py?/^(if|while) (\w+) *(>=|<=|==|!=|>|<) *(\d+):$/:/^(if|while) *\( *(\w+) *(>=|<=|==|!=|>|<) *(\d+) *\) *\{$/)
   if(branch){
    const [,type,key,op,num]=branch
    if(key!==v&&!(m===0&&key==='bateria'))fail(n,'Leia '+v+(m===0?' ou bateria':'')+'.')
    list.push({type,key,op,num:+num,n,body:parse(depth+1)})
   }else if(m===4){
    const log=t.match([/^print\((.+)\)$/, /^console\.log\((.+)\);$/, /^console\.log\((.+)\);$/, /^std::cout << (.+) << std::endl;$/, /^Console\.WriteLine\((.+)\);$/][l])
    const expr=log?.[1].match(/^valor(?: *([*+-]) *(\d+))?$/)
    if(!expr)fail(n,'Imprima valor ou uma conta simples com valor.')
    list.push({n,fn:'mostrar',op:expr[1],num:+expr[2]})
   }else{
    const fn=t.match(py?/^(\w+)\(\)$/:/^(\w+)\(\);$/)?.[1]
    if(![scan,act,extra].includes(fn))fail(n,'Use '+[scan,act,extra].join(', ')+' com parênteses ou revise a condição.')
    list.push({n,fn})
   }
  }
  if(!py||!list.length)fail(rows[0]?.n||1,py?'Indente o corpo.':'Feche o bloco com }.')
  return list
 }
 const body=parse(eco?2:1)
 if(eco)for(const line of model.slice(model.indexOf(loop)-(py?1:2)))take(line)
 if(rows.length)fail(rows[0].n,'Comando fora do bloco.')
 const states=[],seen=new Set(),done=new Set(),guard=new Set(),battery=k===2?[60,60]:[100,100],grid=data.slice(),output=[],boxes=[0,0]
 let pollen=0,budget=180,error=''
 function execute(commands,i,x){
  for(const c of commands){
   if(--budget<0)fail(c.n,'Limite de passos. A condição do while precisa mudar.')
   const d=i%2
   if(c.body){
    const check=()=>{const a=c.key==='bateria'?battery[d]:x,b=c.num;return {'>':a>b,'<':a<b,'==':a===b,'!=':a!==b,'>=':a>=b,'<=':a<=b}[c.op]}
    while(check()){execute(c.body,i,x);if(c.type!=='while')break}
    continue
   }
   let msg=c.fn+' · '+x
   const bad=t=>{if(!error)error='Linha '+c.n+' · '+t}
   if(m===4){const y=c.op==='*'?x*c.num:c.op==='+'?x+c.num:c.op==='-'?x-c.num:x;output.push(y);msg=String(y)}
   else if(c.fn===scan)seen.add(i)
   else if(!seen.has(i))bad('Leia o ponto antes de agir.')
   else if(m===0){
    if(c.fn===extra){if(battery[d]>=30)bad('Ainda há carga.');battery[d]=100;boxes[d]=0}
    else if(x<80||battery[d]<40||done.has(i))bad('Colha uma vez, com carga e maturidade suficientes.')
    else{battery[d]-=40;boxes[d]++;done.add(i)}
    msg+=' · drone '+(d+1)+' · '+battery[d]+'% · caixas '+boxes[d]
   }else if(m===1){
    if((x<4)!==(c.fn===act)||done.has(i))bad('Use um único movimento seguro por ponto.')
    else done.add(i)
    msg+=c.fn===act?' · vetor (1, 1)':' · vetor (1, 0)'
   }else if(m===2){
    if(x<=80)bad('Priorize apenas os nós acima de 80.')
    else if(c.fn===extra)guard.add(i)
    else{
     if(k===2&&!guard.has(i))bad('Ative o escudo primeiro.')
     const a=(i+5)%6,b=(i+1)%6,to=grid[a]<grid[b]?a:b
     if(done.has(i))bad('Transferência duplicada.')
     grid[i]-=20;grid[to]+=20;done.add(i);msg+=' → nó '+(to+1)
    }
   }else{
    if(done.has(i)||(c.fn===act?x===0:x!==0||!pollen))bad('Colete nas doadoras e polinize flores vazias.')
    else{pollen+=c.fn===act?1:-1;done.add(i)}
    msg+=' · reserva '+pollen
   }
   states.push({i,msg,n:c.n,done:[...done],guard:[...guard],grid:grid.slice(),battery:battery.slice(),output:output.slice(),seen:[...seen]})
  }
 }
 vals.forEach((x,i)=>execute(body,i,x))
 const expected=k?[4,5,6].map(n=>k===2?n*2:n):data
 const checks=[vals.join()===data.join(),m===4?output.join()===expected.join():seen.size===6,
 !error&&(m===4||!k||done.size===[3,k===2?6:3,3,k===2?6:3][m]&&(m!==0||k<2||Math.min(...battery)>=30)&&(m!==2||Math.max(...grid)<=80))]
 return {states,checks,error,pass:checks.every(Boolean)}
}
Object.assign(window.RIPLab,{modes,languages,lessonGame:lesson,run})
})()
