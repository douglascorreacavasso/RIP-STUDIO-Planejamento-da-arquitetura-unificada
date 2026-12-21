# RIP Studio • 0.2.0-alpha.10 (21/12/2026) — desafios do Doug
Base: alpha 9 (Mimetismo, VSIX, bancada A/B, Hub n8n). Ramo `rip-desafios-alpha10-20261221`.

## Novo
- **Comparar motores de extensões** (Clone → Navegador ou plugin → dossiê → *Comparar com*; ou
  `node ext-run.js comparar <original> <minha>`). Diz por que uma extensão acha o vídeo e a outra não, com peso,
  efeito e correção. Caso real: Video Hunter × BAIXAR VIDEOS → `documentos/dossies/video-hunter-x-baixar-videos.md`.
- **Mimetismo de extensões do VS Code** (`node ext-run.js mimetismo <programa-alvo> <ext1> <ext2> ...`). Lê todo o
  código empacotado (dist, media, webview, worker, readme), reconhece funcionalidades por pacote de domínio
  (G-code: 20) e lista o que o alvo não tem. Caso real: 5 extensões de G-code × Mesa3D: antes 15/20 faltando,
  depois 1/20 (STEP/IGES) → `documentos/dossies/mimetismo-gcode-mesa3d*.md`.
- **Grafo de conhecimento alimentado pelo que o RIP estudou**: ao abrir, junta os grafos dos dossiês, comparações,
  mimetismo, mods e um nó por repositório em Documentos\GitHub (com tecnologia e ligação ao estudo).
  Antes só entrava o que era clicado na sessão (por isso 12 nós). Temas e arquivos agora têm nome legível.
- **Espelhar no NERAEL** (Grafo → *Espelhar no NERAEL*): grava um pacote de intercâmbio em
  `Downloads\ARCH-NEURAL 3D-MNLS v3\ENTRADA_RIP\`. Não mexe no cérebro .ngb (vários escritores; quem importa é o NERAEL quando você mandar).

## Validação
`npm test` (inclui `testes/desafios10.test.cjs`, 13 testes) passou na VM. `testes/ui-smoke.cjs` precisa do Electron no Windows.
Histórico dos clones trazido para este ramo: Atividade recente no formato da tela de referência (barra %, linguagem, GitHub, tipo e **Abrir pasta** da versão clonada), Histórico passo a passo e *Continuar até terminar*. Conferido na tela real: o botão do Video Hunter abriu `BAIXAR-VIDEOS\extensao-navegadores`; grafo subiu de 12 para 124 nós.
