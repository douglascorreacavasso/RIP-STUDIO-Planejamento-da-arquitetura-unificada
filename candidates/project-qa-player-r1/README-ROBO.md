# Segunda fixture QA tipada — geometria consultiva do ROBOFICINA

**Candidato aditivo ao piloto PLAYER, não instalado.** A simulação R75 usa
o próprio recorte público autorizado de ROBOFICINA PR28, commit fixo
`3434b645c72563f316aa6a8e2da556a449c7d3dc`. Cinco módulos originais do
scanner incluindo o acesso R75, prévia de abas e vista Three, mais o
Manifold JS/WASM e Three r160 já versionados pelo proprietário, são
fixados por SHA-256. Não se instala dependência nem executa CLI do alvo.
O host grava somente uma cópia temporária dos bytes pinados para resolver
os imports locais, fornece o wasm exato e elimina a cópia ao final.
As únicas malhas de entrada são tetraedros sintéticos gerados pelo teste,
não geometrias proprietárias ou robôs importados.

O mesmo `fixture-host.cjs` atende os dois adaptadores compilados: escopo,
revisão sintética, grant QA independente com operação específica, espera
antes de claim, claim exclusiva, recibo autenticado, prova dos bytes
e reconciliação sem replay. PLAYER continua com seu probe e contexto
browser fixos. A extensão de ROBO usa seu próprio grant
`observe_geometry_fixture`; um grant PLAYER não autoriza ROBO. Nenhum
registro/binding do processo Electron de produção foi adicionado.

## Provas observadas independentemente

- Acesso R75 ao STL sintético, duas leituras GET no adaptador de fixture,
  revalidação da seleção e hash, sem alterar bytes originais.
- Derivada de tetraedro com duas abas removidas (quatro faces retidas),
  seis arestas, incidência dupla orientada e volume independente 8/6 mm³.
- Kernel Manifold real confirma fechamento e volume; duas cascas
  disjuntas confirmam decomposição, volume 16/6 mm³ e interseção 0.
- Three real constrói duas geometrias de prévia (derivada e mapa laranja
  de remoção); não é captura de tela, não é uma sessão WebGL.
- Doador bloqueado antes de leitura e seleção obsoleta bloqueada antes
  de mostrar prévia. A fonte permanece preservada.
- Todas as permissões de salvar, cortar, fabricação, potência, mecânica,
  eletrônica continuam falsas. Auto-interseção independente e volume
  físico original não comprovados. O recibo mantém produção HOLD.

Sete grupos de provas observados, cinco testes do adaptador ROBO e seis
regressões PLAYER (onze testes locais). Inclui concorrência e retomada,
grant de provedor diferente, adulteração de wasm e recibo.
Não prova o tamanho físico, articulação/animação do gato, cão ou Duck,
câmera orbital do projeto real, torque, circuito, fabricação, impressão
ou a aparência/entrega de qualquer projeto do catálogo. O operador
ainda precisa vincular o projeto/pedido/manifesto real, aprovar QA
segregada, conferir o resultado visual e aceitar a etapa nativamente.

## Reprodução
Dois peers em checkouts descartáveis com os commits fixados pelos
adaptadores. Usar `PLAYER_QA_PEER` e `ROBO_QA_PEER` para os diretórios,
executar `node --test candidates/project-qa-player-r1/test-player-qa.cjs candidates/project-qa-player-r1/test-robo-qa.cjs`.
CI materializa bytes originais diretamente dos objetos Git para impedir
conversão CRLF da plataforma; os pins não são relaxados.
