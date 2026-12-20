"use strict";
function createCurriculum(catalog,base=[]){
 const existing=new Map(base.map(c=>[c.id,c]));
 const phases=[
  ["1 · Orientação e licença","Leia README, licença e estado atual; identifique o objetivo e o limite autorizado.","Abra o repositório em uma pasta de estudo no VS Code.","Registre o que foi comprovado e o que ainda é hipótese."],
  ["2 · Arquitetura","Mapeie entrada, processamento, estado e saída do projeto.","Use busca de símbolos e siga imports até o núcleo.","Desenhe o fluxo e compare com a documentação."],
  ["3 · Ambiente e dependências","Liste runtime, pacotes, modelos e ferramentas externas.","Abra package.json, requirements, scripts ou equivalente.","Separe dependências obrigatórias, opcionais e ausentes."],
  ["4 · Ponto de entrada","Localize o comando, tela ou módulo que inicia o programa.","Abra o arquivo de entrada e acompanhe a primeira chamada.","Explique o caminho até a primeira saída observável."],
  ["5 · Dados e contratos","Identifique formatos, schemas, validações e limites.","Procure JSON, tipos, fixtures e mensagens de erro.","Crie uma tabela entrada → transformação → saída."],
  ["6 · Interface","Mapeie telas, comandos, componentes e estados visíveis.","Use busca textual e navegação por referências no VS Code.","Descreva uma melhoria de UX sem alterar a cópia original."],
  ["7 · Motor principal","Separe regras de negócio, física, visualização ou análise.","Leia o módulo central sem executar código desconhecido.","Explique uma função central em linguagem simples."],
  ["8 · Persistência","Localize arquivos, banco, checkpoints, cache e histórico.","Verifique o que é salvo, quando e com quais limites.","Proponha uma migração reversível."],
  ["9 · Testes existentes","Encontre testes unitários, integração, fixtures e CI.","Execute somente testes documentados em cópia autorizada.","Registre comando, resultado e lacunas."],
  ["10 · Exercício guiado","Reproduza um fluxo pequeno usando dados fictícios.","Faça uma alteração isolada e salve um checkpoint.","Compare resultado esperado e observado."],
  ["11 · Depuração","Escolha uma falha reproduzível e siga o caminho dos dados.","Use breakpoints, logs controlados ou testes direcionados.","Escreva causa, correção e evidência."],
  ["12 · Edição segura","Selecione um arquivo e uma mudança de baixo risco.","Edite no VS Code, revise o diff e rode a regressão.","Não sobrescreva a fonte original nem publique segredos."],
  ["13 · Nova funcionalidade","Transforme uma necessidade em contrato, implementação e teste.","Crie primeiro a fixture ou caso de aceitação.","Implemente em uma branch ou cópia com rollback."],
  ["14 · Refatoração","Escolha duplicação ou acoplamento observável.","Refatore sem mudar o contrato externo.","Compare testes, saída e diff antes de aceitar."],
  ["15 · Mimetizar referência","Escolha uma referência autorizada e defina critérios visuais ou funcionais.","Compare telas, estados, geometria, texto e comportamento permitido.","Registre diferenças; sem copiar conteúdo protegido sem autorização."],
  ["16 · Clonar componente","Isole um componente pequeno e suas entradas.","Recrie somente o comportamento autorizado em uma fixture.","Valide equivalência no escopo declarado."],
  ["17 · Criar do zero","Comece pelo objetivo, usuários, entradas e saídas.","Monte um esboço no fluxo e depois escolha a implementação.","Mantenha o primeiro protótipo pequeno e testável."],
  ["18 · Fluxograma","Converta o processo em nós, decisões, dados e saídas.","Gere o fluxograma antes de codificar a etapa seguinte.","Confira caminhos de erro e casos limites."],
  ["19 · Integrações","Liste APIs, arquivos, modelos ou conectores necessários.","Defina adaptador, timeout, cancelamento e fallback local.","Nunca envie dados sem autorização explícita."],
  ["20 · Segurança e licenças","Revise segredos, permissões, dependências e licença.","Teste rejeição de entrada perigosa e descarte de dados.","Documente o que o projeto não pode fazer."],
  ["21 · Desempenho","Escolha uma métrica e uma fixture fixa.","Compare antes/depois no mesmo ambiente.","Não declare superioridade sem benchmark reproduzível."],
  ["22 · Empacotamento","Localize build, instalador, assets, ícone e versão.","Gere candidato apenas em ambiente autorizado.","Valide instalação, reparo, atualização e rollback separadamente."],
  ["23 · Documentação","Atualize README, arquitetura, manual e changelog.","Inclua comando de reprodução e evidência real.","Marque pendências em vez de inventar resultados."],
  ["24 · Grafo de conhecimento","Relacione projeto, conceito, aula, arquivo, pergunta e evidência.","Registre a origem de cada afirmação e sua versão.","Use o grafo para escolher a próxima lacuna de estudo."],
  ["25 · Desafio final","Resolva uma tarefa pequena do projeto com objetivo mensurável.","Entregue fluxograma, diff, testes e explicação.","Faça revisão final e preserve ponto de recuperação."]
 ];
 const theme=name=>/sql|dados|mega|mrc|bolsa|pesquisador|marketron|new-api/i.test(name)?"dados":/jogo|game|player|backrooms|supertrunfo|nerael/i.test(name)?"jogos":/origami|xodo|3d|robo|votra|scan|mimesis|studio/i.test(name)?"3d":/orfeu|video|grava|ocrota|cis|artezao/i.test(name)?"multimidia":/cain|arquiteto|neural|emotion|astral|metacogn/i.test(name)?"ia":"software";
 const hash=x=>{let h=2166136261;for(const c of x){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}let out="";for(let i=0;i<5;i++){h=Math.imul(h^i,16777619);out+=("00000000"+(h>>>0).toString(16)).slice(-8);}return out;};
 const lesson=(p,phase,i,extra)=>{
  const [title,detail,step,exercise]=phase, themeName=theme(p.name);
  return {id:p.id+"-"+(i+1),title:title+" · "+p.name,steps:["Projeto: "+p.name+" · trilha "+themeName+".",detail+" Releia a documentação oficial antes de alterar.",step+" Use uma cópia autorizada no VS Code e registre a revisão usada."],exercise:exercise+" Para este projeto, anote arquivo, comando ou tela observada.",question:"Qual é a regra de segurança desta etapa?",options:["Executar tudo automaticamente","Trabalhar em cópia, revisar e registrar evidência","Publicar sem testes"],answer:1,explanation:"A trilha exige cópia autorizada, revisão e evidência reproduzível.",phase:i+1,sourceIndex:0};
 };
 const out=[];
 for(const p of catalog){
  const old=existing.get(p.id), lessons=[];
  if(old) for(const l of old.lessons||[]){lessons.push({...l,id:p.id+"-"+(lessons.length+1),title:"Atualização · "+l.title,steps:[...(l.steps||[]),"Atualização RIP: compare a revisão atual do repositório com a versão usada nesta aula."],exercise:(l.exercise||"Exercício guiado.")+" Registre também o que mudou na implementação atual.",phase:lessons.length+1});}
  for(const phase of phases){if(lessons.length>=25)break;if(!lessons.some(l=>l.title.endsWith(" · "+p.name)&&l.title.startsWith(phase[0])))lessons.push(lesson(p,phase,lessons.length));}
  while(lessons.length<25)lessons.push(lesson(p,phases[lessons.length%phases.length],lessons.length));
  const source=p.repository+"/blob/main/README.md";
  out.push({id:p.id,sha:hash(JSON.stringify({id:p.id,name:p.name,lessons})),version:"Currículo detalhado RIP 0.2 · atualização 20/12/2026",lessons:lessons.slice(0,25),name:p.name,repository:p.repository,source,documentation:p.documentation,status:"currículo detalhado gerado a partir do catálogo; auditoria prática por projeto continua necessária"});
 }
 return out;
}
const RIPCurriculum={create:createCurriculum};
if(typeof module!=="undefined"&&module.exports)module.exports=createCurriculum;else globalThis.RIPCurriculum=RIPCurriculum;
