# Reconciliação de candidatos BIM/RIP — revisão → QA segregada (R1)

**Candidato público separado, não instalado, não é alteração da aplicação
Windows ou conclusão de objetivo.** A árvore combina sem sobreposição
indevida os seguintes commits públicos, preservando seus pais e funções:

- RIP PR12/15: revisão de patch somente leitura, recibo nativo e recuperação
  auditável do terminal de autorização (79c25c90acd1630494929ab24f8a5c02e3dc3f33).
- RIP PR13: barra de progresso de estudo com prova, não confundir USB/capacidade
  com estudo completo (61ffc500ed57a10dc1f8f620f86c1674d9ac6945).
- RIP PR14: contrato funcional e verificador separado (7c70fc657f822341debbdd66c26b48780d71343f).
- RIP PR16/17: dois provedores QA de fixture e host compartilhado
  (afcaba7d532bf9b3a2d893f7c70de6b223d05f94).
- BIM PR21/27: verificador de proposta e recibo, acrescido da intenção
  QA tipada no BIM PR28, commit `1c72b347c448a73311810e33eaa4f49924207bbd`.

A base pública comum RIP é `86cbb133da7321803ea3219cf6614b8de62d0de8`;
as três linhas foram preservadas no merge. Nenhum módulo nativo instalado
ou pacote privado foi reconstruído. A correção de estudo permanece idêntica
à PR13; critério estudado não vira aprovação funcional e a capacidade USB
isolada não altera progresso do estudo. PR14 continua independente,
não se alimenta com provas falsas de GUI a partir da fixture.

## Transição de fixture comprovada

1. Proposta BIM → confirmação de revisão nativa → grant de revisão de
   sessão → inspeção real do ZIP → recibo somente leitura.
2. BIM verifica a cadeia e o recibo de forma independente. Se houve
   interrupção após commit, a recuperação PR15 apenas acrescenta o terminal
   de auditoria, nunca reexecuta revisão.
3. BIM produz uma intenção tipada com ID do projeto/pedido, recibo,
   hashes do escopo e da base, provedor e commit pinado; nenhuma autorização.
4. O host de fixture verifica novamente o recibo e terminal nativos
   sob a cerca existente e revalida a proposta atual, projeto, base e ZIP.
   Só admite o provedor compilado se a união exata das fontes candidatas
   e dependências corresponder à lista de SHA-256 do provedor e se o
   manifesto candidato corresponder literalmente. Revisão válida de
   projeto diferente ou pacote não correlacionado não autoriza QA.
5. O escopo QA assinado de fixture vincula os hashes/ID nativos
   originais. A autorização QA é separada da revisão, emitida somente pela
   autoridade sintética explícita do teste. Espera por recurso não cria
   claim; retomada é feita apenas com grant válido. Recibo existente
   não repete a execução. O host revalida a revisão após a prova antes de
   devolver um resultado correlacionado, sem alterar o recibo original.
6. PLAYER e ROBO executam apenas suas fontes públicas pinadas em
   fixtures; o primeiro prova lógica Go, o segundo geometria sintética
   R75/Manifold/Three. Resultado registra sete grupos de provas em cada
   adaptador, mas `executionConfirmed=false` no sentido de produção,
   sem objetivo completo, critérios de release ou promoção.

## HOLD de produção e manutenção Windows

Não existe binding de produção para novo QA do projeto selecionado
nem autorização nativa para disparar estes testes automaticamente.
O construtor de staging é deliberadamente fixture-only
(`production_provider_unavailable`). Nenhuma rota IPC/renderer,
PowerShell, comanda de shell, arquivo escolhido pelo BIM ou grant
de produção fica disponível.

A integração privada anterior de 25 arquivos (R11 + ponte + RIP R1)
continua separada e depende de verificar todos os preimages na
instalação Windows e a revisão de renderer já reconciliada. Esta árvore
pública não substitui `mesas.js`, perfil, mineração, trabalhadores
MOTRIZ, fonte de projetos, políticas privadas ou programa instalado.

Antes de qualquer instalação: verificar pins privados e divergências
com a versão atualmente aberta; preservar progresso e comportamento
nativo; portar manualmente os módulos exatos com análise de diff;
obter confirmação específica da política do provedor e grant QA do
host; validar interface nativa/visualmente, reinício, espera/retomada,
registros, revogação e não regressão de mineração. O gerente BIM
continua sem autoridade de execução de produção enquanto esses fatos
não estiverem comprovados. Não há promoção automática.
