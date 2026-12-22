# Retrospectiva honesta dos desafios de 21/12/2026 — como o RIP foi usado de verdade

## Como eu (Claude) trabalhei
- **Eu não "pedi" nada ao RIP.** O RIP não tem uma entrada de comando que receba "clone X em Y e confira" e faça sozinho.
  Em todas as rodadas eu escrevi código **dentro** do RIP (comparador, arena, visão, aula ao vivo, gerador de modelos 3D)
  e depois rodei essas funções pela linha de comando (`node ext-run.js arena|visao|comparar`, `node mod-run.js`).
  A interface do RIP só entrou para conferir na sua tela.
- **O RIP nunca achou um erro antes de você.** A ordem foi sempre: você testa → acha o erro → eu crio no RIP a verificação
  que teria achado → conserto o programa → a verificação nova passa.
  | rodada | o que o RIP verificava | o que você achou | o que entrou no RIP |
  |---|---|---|---|
  | 0.6.0 | comparação de CÓDIGO (dossiê) | não detecta na Rocketseat | arena: tráfego real reproduzido + gabarito do Opera |
  | 0.6.1 | motor (arena) | contador zerado, sem botões | arena abre o popup (jsdom) |
  | 0.6.2 | motor + popup em texto | sem pausar no reprodutor | visão: tela real num Chromium, aperta botões, mede efeito |
  | 0.6.3 | tela + comportamento | (aguardando seu teste) | OTA/OCROTA em cada tela |
- **Causa raiz:** as verificações eram desenhadas a partir do que EU achava importante. Por isso cada uma só via
  o que eu já tinha pensado. A visão (abrir a original de verdade e copiar TUDO o que ela mostra e faz) é o
  primeiro método que não depende do meu palpite.

## Nível de dificuldade (o que custou mais)
1. **Ver a tela da original** foi o mais difícil: sem navegador na máquina de trabalho (achei um Chromium dentro de
   um pacote npm), dados do Video Hunter dentro do LevelDB do Opera (escrevi um leitor), webviews do VS Code só abrem
   dentro do VS Code (escrevi um "VS Code mínimo").
2. **Testar a interface do próprio RIP**: o Electron não roda onde eu trabalho; só consegui pela sua tela. Resultado:
   o erro "bar is not defined" da Aula ao vivo só apareceu no teste real.
3. **Vocabulário das ações** (pausar, mudo, avançar...) é uma lista escrita à mão. Errou duas vezes
   ("play-progress" virou reproduzir; "Avançar 10 s" virou próximo).
4. **Trabalho duplicado**: várias ferramentas nasceram como script solto e depois foram copiadas para dentro do RIP.
5. **OCR fraco**: o Tesseract só tem inglês aqui e lê mal telas escuras; o texto vindo da própria página foi mais útil.

## O que falta no RIP (backlog, em ordem de impacto)
1. **Comando único de desafio** na interface: "clonar ORIGINAL → MEU" que roda sozinho
   dossiê → comparador → arena → VISÃO → lista de lacunas → plano, sem eu montar linha de comando.
2. **Laço automático lacuna → conserto → reverificar**: cada lacuna vira item da Fila de trabalho com o teste que
   falha; o RIP reroda até 0 e só então diz "concluído".
3. **Visão como botão** nas telas Navegador/Mimetismo, com as capturas lado a lado (original × minha) dentro do app.
4. **Roteiros de visão para outros tipos**: programa desktop do Windows (UI Automation) — o WinHTTrack × CIS ficou
   sem visão por isso —, site, jogo.
5. **Usar as lições do grafo antes de começar** (hoje elas só são gravadas): virar lista de checagem obrigatória.
6. **Autoteste da interface do RIP** pelo próprio RIP no seu PC (abrir cada tela e acusar erro de script).
7. **Vocabulário aprendido da original** (rótulos dos `_locales`, `aria-label`, nomes de ícones) em vez de lista fixa.
8. **Conversor de modelos 3D na interface** (arrastar .gltf/.glb/.blend) — hoje é script em `ferramentas/modelo3d`.
9. **Painel de honestidade**: o que não foi possível verificar em cada rodada (ex.: teste no seu Opera, rodar no jogo).
10. Janelas de confirmação no estilo do RIP — **feito em 22/12** (sem caixa branca do Windows).

## Adendo 22/12 · autocura e bancada de estresse (depois do erro do BepInEx)

**O que aconteceu:** no "Continuar", o passo do BepInEx parou porque o zip tinha sumido (ele só estava versionado em outro branch e se perdeu na troca de branch). O RIP só sabia lançar o erro.

**O que entrou:**
- `src/bancada/autocura.cjs`: classifica o erro (12 tipos) e tenta consertos em ordem aprendida: procurar uma cópia nos locais conhecidos, restaurar do histórico do git, baixar a versão oficial conferindo o SHA-256, tirar lock velho do git, achar a ferramenta instalada, tirar somente-leitura, limpar temporários, regenerar o que é gerado, esperar e repetir. Quando não dá, explica tudo o que tentou.
- O "Continuar até terminar" (`src/casos.cjs`) roda todos os passos dentro da autocura. Cada conserto que deu certo ou errado vai para `userData/autocura-politica.json`.
- `src/bancada/bancada.cjs`: bancada de estresse com worker_threads (~75% dos núcleos), confere a RAM livre, detecta GPU, mostra % concluído e tempo estimado, e grava o relatório de pontos fracos. Os atacantes distorcem as mensagens (cortadas, em maiúsculas, com pilha, via IPC, com aspas e barras trocadas…), e os pesos se adaptam ao que mais derruba.
- Fuzz com vigia: entradas hostis em qualquer função. Se um laço infinito travar o trabalhador, a bancada mata, registra a entrada e continua.
- Tela "Bancada de estresse" (menu lateral e aba Melhorias): rodar N testes, parar, ver % e tempo estimado, e abrir o relatório.

**Números honestos (50.000 cenários, 5 ciclos, 3 núcleos):**
- antes das correções: 65,7% consertados;
- depois: 97,5–99,0% dos consertáveis consertados, 99,9% classificados e 100% dos impossíveis explicados;
- a ordem aprendida não ganhou da ordem fixa nos cenários novos (99,1% × 99,1%), porque a ordem fixa já ficou boa.

**Pontos fracos que a própria bancada achou:**
- regex de "espaço suficiente", "não registrou", mensagens cortadas;
- caminho com `\` × `/` e maiúsculas;
- caminho UNC `\\servidor`;
- lock do git preso atrás do "esperar";
- "regenerar" dizendo que consertou sem consertar;
- a bancada travava com laço síncrono;
- `cloner.classifyStrings` quebrava com item que não é texto.

Todos foram corrigidos e cobertos em `testes/autocura.test.cjs`.

**Limites:**
- a GPU não acelera esses alvos, que são lógicos e de CPU;
- a bancada conserta a ordem dos consertos e acha bugs, mas não reescreve código sozinha;
- o mundo dos cenários é simulado, então o real (internet, Windows) só é provado no PC do Doug.
