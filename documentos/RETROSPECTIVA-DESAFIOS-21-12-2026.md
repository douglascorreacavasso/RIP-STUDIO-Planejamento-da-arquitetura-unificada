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
