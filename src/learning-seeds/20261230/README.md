# Seed reutilizável RIP Studio — 2026-12-30
Aprendizado versionado, não modelo neural. OctoPrint (fonte pública AGPL-3.0 no commit 7bcf9431e3d9fa06484fcebc24dda7fb41ac2c5e) e SDK RoboDK público (commit 333a69d961ac2b439b580abf2b87c57308a71fa9). Nenhum código de terceiros, binário ou estação proprietária incluído. Os símbolos e rotas são índices de nomes, caminhos relativos e linhas; valide licenças antes de reutilizar implementações.
- Biblioteca antes 548, depois do primeiro estudo 1088, depois do segundo 1118; +570 entradas locais, 300 Skills únicas deduplicadas (270 OctoPrint, 20 SDK RoboDK, 10 fixtures próprias).
- 21 contratos de arquitetura adicionais; seed nativo 321 registros com documentação consultiva.
- Índice de 5712 definições/86 rotas OctoPrint e 577 símbolos SDK RoboDK. Estudos testados em 28 e 23 casos sintéticos.
- Grafo heurístico original de 14 nós/25 arestas/1 evento foi triagem para VS Code/G-code, não validação de comportamento. Falso positivo STEP/IGES rejeitado. O grafo curado novo tem 25 nós/23 arestas/2 eventos, mesclado pelo mecanismo nativo usando IDs estáveis.
- Native IPC importa automaticamente ao iniciar e abrir Biblioteca, em perfil limpo ou anterior. Mantém conteúdo/ordem anterior, evita duplicar origens locais ainda acessíveis, registra versão aplicada, respeita remoção manual na mesma versão e relocaliza somente registros do próprio seed; JSON corrompido fica intocado.
- A distribuição inclui src/** (instaladores/builder.json) e portanto o seed ficará disponível ao construir este candidato. Nenhum instalador pré-existente foi alterado.
- QA: `node testes/learning-seed.test.cjs` (10 casos, inclusive IPC de Biblioteca/Grafo com Electron mock; sem hardware e sem perfil real).


## R1.1 — validação de proveniência da distribuição (31/12/2026)

Antes da migração, o índice deve apontar para a entrada exata do Markdown (nome, escopo, caminho, linha da origem e descrição), com identificadores e linhas únicos, arquivo regular e limite de tamanho. Um ID reservado pelo seed que conflite com outra origem local interrompe a importação sem sobrescrever a biblioteca nem avançar o recibo. O grafo distribuído passa pela validação estrutural do motor nativo, inclusive referências e IDs de eventos. Os 321 registros e o grafo original permanecem byte-exatos. QA: 14 casos, incluindo dois handlers IPC nativos com Electron simulado, e regressão do grafo; nenhuma instalação real, treinamento ou teste físico.
