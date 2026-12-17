# Inventário alpha.28

## 1. Automação

| ID | Capacidade | Estado | Aceitação |
|---|---|---|---|
| E01-C01 | gatilho manual | experimental | Demonstrar gatilho manual com entrada válida, erro controlado e evidência reproduzível no estúdio Automação. |
| E01-C02 | cron | planejado | Demonstrar cron com entrada válida, erro controlado e evidência reproduzível no estúdio Automação. |
| E01-C03 | webhook | planejado | Demonstrar webhook com entrada válida, erro controlado e evidência reproduzível no estúdio Automação. |
| E01-C04 | HTTP | planejado | Demonstrar HTTP com entrada válida, erro controlado e evidência reproduzível no estúdio Automação. |
| E01-C05 | fila | experimental | Fila local serializável de tarefas puras, restaurada mediante ação explícita; timer e armazenamento exigem E2E. |
| E01-C06 | espera | planejado | Demonstrar espera com entrada válida, erro controlado e evidência reproduzível no estúdio Automação. |
| E01-C07 | ramificação | planejado | Demonstrar ramificação com entrada válida, erro controlado e evidência reproduzível no estúdio Automação. |
| E01-C08 | subfluxo | experimental | Contrato executável isolado com entradas e saídas nomeadas; composição de subfluxos dentro de DAG ainda pendente. |
| E01-C09 | repetição | core_testado | Repetição finita por linha de tabela, sem laço geral, estado acumulado ou efeitos externos. |
| E01-C10 | merge | planejado | Demonstrar merge com entrada válida, erro controlado e evidência reproduzível no estúdio Automação. |
| E01-C11 | tratamento de erros | core_testado | Políticas de continuar/parar em lote, contagem de falhas e linhas não processadas; não try/catch visual geral. |
| E01-C12 | histórico | planejado | Demonstrar histórico com entrada válida, erro controlado e evidência reproduzível no estúdio Automação. |
| E01-C13 | conectores | planejado | Demonstrar conectores com entrada válida, erro controlado e evidência reproduzível no estúdio Automação. |
| E01-C14 | importação n8n | experimental | Importação JSON local e conversão restrita a Manual Trigger → Edit Fields fixo; compatibilidade ampla não comprovada. |
| E01-C15 | editor gráfico com nós e conexões | experimental | Arrastar nó e ligar portas; preservar posição após reabrir; E2E pendente. |
| E01-C16 | ramificação sob demanda | core_testado | Executar somente dependências das saídas e ramo escolhido; validar todos os vínculos. |
| E01-C17 | agendamento por intervalo e execução única | core_testado | Relógio injetado, orçamento e retomada sem cascata de períodos perdidos. |
| E01-C18 | evento manual local | core_testado | Disparar tarefa habilitada explicitamente, sem serviço externo. |
| E01-C19 | persistência opcional da fila | experimental | Guardar e restaurar snapshots locais com consentimento; sem criptografia ou E2E. |
| E01-C20 | auditoria topológica n8n | core_testado | Validar nós, conexões e ciclos; relatório sem parâmetros, nomes ou credenciais. |
| E01-C21 | conversão de atribuições fixas n8n | core_testado | Converter subconjunto escalar permitido em DAG RIP e executar sem efeitos externos. |
| E01-C22 | prévia e restauração antes de importar fluxo | experimental | Mostrar topologia, simular e criar checkpoint antes de substituir o fluxo. |
| E01-C23 | execução reutilizável de contrato | core_testado | Executar DAG com entradas obrigatórias e saídas verificadas em ambos os modos. |
| E01-C24 | bancada subfluxos e lotes | experimental | Criar/importar/exportar contrato, executar individual/lote e transferir resultados; smoke pendente. |

## 2. Lógica

| ID | Capacidade | Estado | Aceitação |
|---|---|---|---|
| E02-C01 | constante | core_testado | Demonstrar constante com entrada válida, erro controlado e evidência reproduzível no estúdio Lógica. |
| E02-C02 | soma | core_testado | Demonstrar soma com entrada válida, erro controlado e evidência reproduzível no estúdio Lógica. |
| E02-C03 | multiplicação | core_testado | Demonstrar multiplicação com entrada válida, erro controlado e evidência reproduzível no estúdio Lógica. |
| E02-C04 | concatenação | core_testado | Demonstrar concatenação com entrada válida, erro controlado e evidência reproduzível no estúdio Lógica. |
| E02-C05 | maiúsculas | core_testado | Demonstrar maiúsculas com entrada válida, erro controlado e evidência reproduzível no estúdio Lógica. |
| E02-C06 | comparação | core_testado | Demonstrar comparação com entrada válida, erro controlado e evidência reproduzível no estúdio Lógica. |
| E02-C07 | saída | core_testado | Demonstrar saída com entrada válida, erro controlado e evidência reproduzível no estúdio Lógica. |
| E02-C08 | variáveis | planejado | Demonstrar variáveis com entrada válida, erro controlado e evidência reproduzível no estúdio Lógica. |
| E02-C09 | funções | planejado | Demonstrar funções com entrada válida, erro controlado e evidência reproduzível no estúdio Lógica. |
| E02-C10 | tipos | planejado | Demonstrar tipos com entrada válida, erro controlado e evidência reproduzível no estúdio Lógica. |
| E02-C11 | classes | planejado | Demonstrar classes com entrada válida, erro controlado e evidência reproduzível no estúdio Lógica. |
| E02-C12 | laços | planejado | Demonstrar laços com entrada válida, erro controlado e evidência reproduzível no estúdio Lógica. |
| E02-C13 | exceções | planejado | Demonstrar exceções com entrada válida, erro controlado e evidência reproduzível no estúdio Lógica. |
| E02-C14 | subtração | core_testado | Execução escalar e teste de resultado, com limites e tipos do núcleo. |
| E02-C15 | divisão | core_testado | Execução escalar e teste de resultado, com limites e tipos do núcleo. |
| E02-C16 | módulo | core_testado | Execução escalar e teste de resultado, com limites e tipos do núcleo. |
| E02-C17 | maior | core_testado | Execução escalar e teste de resultado, com limites e tipos do núcleo. |
| E02-C18 | menor | core_testado | Execução escalar e teste de resultado, com limites e tipos do núcleo. |
| E02-C19 | AND | core_testado | Execução escalar e teste de resultado, com limites e tipos do núcleo. |
| E02-C20 | OR | core_testado | Execução escalar e teste de resultado, com limites e tipos do núcleo. |
| E02-C21 | NOT | core_testado | Execução escalar e teste de resultado, com limites e tipos do núcleo. |
| E02-C22 | minúsculas | core_testado | Execução escalar e teste de resultado, com limites e tipos do núcleo. |
| E02-C23 | trim | core_testado | Execução escalar e teste de resultado, com limites e tipos do núcleo. |
| E02-C24 | comprimento Unicode | core_testado | Execução escalar e teste de resultado, com limites e tipos do núcleo. |
| E02-C25 | seleção condicional de valor | core_testado | Execução escalar e teste de resultado, com limites e tipos do núcleo. |
| E02-C26 | conversão decimal | core_testado | Execução escalar e teste de resultado, com limites e tipos do núcleo. |
| E02-C27 | conversão texto | core_testado | Execução escalar e teste de resultado, com limites e tipos do núcleo. |

## 3. Código

| ID | Capacidade | Estado | Aceitação |
|---|---|---|---|
| E03-C01 | editor textual | experimental | Demonstrar editor textual com entrada válida, erro controlado e evidência reproduzível no estúdio Código. |
| E03-C02 | Monaco | experimental | Editor ESM Monaco local, fontes e múltiplas abas; build e Electron reais em CI pendentes. |
| E03-C03 | LSP | planejado | Demonstrar LSP com entrada válida, erro controlado e evidência reproduzível no estúdio Código. |
| E03-C04 | DAP | planejado | Demonstrar DAP com entrada válida, erro controlado e evidência reproduzível no estúdio Código. |
| E03-C05 | terminal isolado | planejado | Demonstrar terminal isolado com entrada válida, erro controlado e evidência reproduzível no estúdio Código. |
| E03-C06 | Git | planejado | Demonstrar Git com entrada válida, erro controlado e evidência reproduzível no estúdio Código. |
| E03-C07 | refatoração | core_testado | Renomeação restrita de const; testes Acorn e smoke Alpha.19 aprovados. |
| E03-C08 | conversão AST | core_testado | Subconjunto const/expressões escalares com parser Acorn real aprovado na Alpha.18. |
| E03-C09 | bloco de código livre | planejado | Demonstrar bloco de código livre com entrada válida, erro controlado e evidência reproduzível no estúdio Código. |
| E03-C10 | exportação JavaScript de DAG | core_testado | Comparar saída do código gerado com executor; não converter JS arbitrário. |
| E03-C11 | importação de arquivo fonte para edição | experimental | Leitura de cópia autorizada com confirmação de substituição; E2E pendente. |
| E03-C12 | conversor de árvore escalar para DAG | core_testado | Const simples, operações escalares, referências e mapa de origem; rejeição de efeitos e tipos incompatíveis. |
| E03-C13 | bancada AST e aprovação de conversão | experimental | Análise local com IPC restrita e checkpoint antes de alterar fluxo; smoke pendente. |
| E03-C14 | prévia de renomeação e checkpoint | experimental | Aplicação explícita ao código após verificação, sem modificar arquivo original; smoke pendente. |
| E03-C15 | estado de múltiplas abas de fonte | core_testado | Abrir, selecionar, editar, limites e descarte explícito testados em V8. |

## 4. Interfaces

| ID | Capacidade | Estado | Aceitação |
|---|---|---|---|
| E04-C01 | célula manual | experimental | Demonstrar célula manual com entrada válida, erro controlado e evidência reproduzível no estúdio Interfaces. |
| E04-C02 | edição de geometria | experimental | Demonstrar edição de geometria com entrada válida, erro controlado e evidência reproduzível no estúdio Interfaces. |
| E04-C03 | edição de texto | experimental | Demonstrar edição de texto com entrada válida, erro controlado e evidência reproduzível no estúdio Interfaces. |
| E04-C04 | cor | experimental | Demonstrar cor com entrada válida, erro controlado e evidência reproduzível no estúdio Interfaces. |
| E04-C05 | exportar HTML estático | experimental | Demonstrar exportar HTML estático com entrada válida, erro controlado e evidência reproduzível no estúdio Interfaces. |
| E04-C06 | layout responsivo | planejado | Demonstrar layout responsivo com entrada válida, erro controlado e evidência reproduzível no estúdio Interfaces. |
| E04-C07 | eventos | planejado | Demonstrar eventos com entrada válida, erro controlado e evidência reproduzível no estúdio Interfaces. |
| E04-C08 | acessibilidade | planejado | Demonstrar acessibilidade com entrada válida, erro controlado e evidência reproduzível no estúdio Interfaces. |
| E04-C09 | componentes | planejado | Demonstrar componentes com entrada válida, erro controlado e evidência reproduzível no estúdio Interfaces. |

## 5. Mimetismo fotográfico

| ID | Capacidade | Estado | Aceitação |
|---|---|---|---|
| E05-C01 | importação de imagem | experimental | Demonstrar importação de imagem com entrada válida, erro controlado e evidência reproduzível no estúdio Mimetismo fotográfico. |
| E05-C02 | seleção de região manual | experimental | Demonstrar seleção de região manual com entrada válida, erro controlado e evidência reproduzível no estúdio Mimetismo fotográfico. |
| E05-C03 | segmentação automática | experimental | Segmentação por contraste em fundo uniforme; validar fotos reais e condições variadas. |
| E05-C04 | OCR | planejado | Demonstrar OCR com entrada válida, erro controlado e evidência reproduzível no estúdio Mimetismo fotográfico. |
| E05-C05 | detecção de componentes | planejado | Demonstrar detecção de componentes com entrada válida, erro controlado e evidência reproduzível no estúdio Mimetismo fotográfico. |
| E05-C06 | comparação visual | core_testado | Comparar RGBA de dimensões iguais sobre fundo preto, limiar e área alterada; não equivalência semântica. |
| E05-C07 | reconstrução funcional | planejado | Demonstrar reconstrução funcional com entrada válida, erro controlado e evidência reproduzível no estúdio Mimetismo fotográfico. |
| E05-C08 | detecção de regiões contrastantes RGBA | core_testado | Testar geometria em imagens sintéticas de fundo uniforme; não equivale a OCR. |

## 6. Mimetismo de vídeo

| ID | Capacidade | Estado | Aceitação |
|---|---|---|---|
| E06-C01 | importar vídeo | core_testado | WebM VP8 real decodificado na CI Electron Alpha.25; MP4/OGV ainda não verificados. |
| E06-C02 | extrair frames | core_testado | Quatro quadros WebM reais e mudança visual comprovados no smoke Alpha.25. |
| E06-C03 | rastrear objetos | experimental | Associação de regiões consecutivas por geometria, cor e tamanho, sem identidade semântica; testes sintéticos aprovados. |
| E06-C04 | inferir transições | experimental | Hipóteses de nova região, ausência e deslocamento em quadros amostrados; não inferência de eventos reais. |
| E06-C05 | comparar estados | core_testado | Diferença pixel a pixel em quadros alinhados, fração alterada, caixa e mapa de calor. |
| E06-C06 | planejamento de amostragem temporal | core_testado | Distribuir 2–12 instantes internos à duração, validar limites. |
| E06-C07 | linha temporal de mudanças visuais | core_testado | Comparar quadros consecutivos e registrar fração de mudança sem inferir ações. |
| E06-C08 | exportação de quadros e regiões para células | experimental | PNG, JSON e propostas de regiões; homologação de mídia real pendente. |
| E06-C09 | associação mútua sem ambiguidade | core_testado | Correspondência um a um, limiares de distância/tamanho/cor, empates e ausência. |
| E06-C10 | trajetórias e sobreposição gráfica | experimental | Rastreamento sintético e sobreposição aprovados no smoke Alpha.25; exportação e robustez real pendentes. |

## 7. Inspeção web

| ID | Capacidade | Estado | Aceitação |
|---|---|---|---|
| E07-C01 | seletor por cursor | experimental | Demonstrar seletor por cursor com entrada válida, erro controlado e evidência reproduzível no estúdio Inspeção web. |
| E07-C02 | captura DOM limitada | experimental | Demonstrar captura DOM limitada com entrada válida, erro controlado e evidência reproduzível no estúdio Inspeção web. |
| E07-C03 | importar célula web | core_testado | Importar v1 e grupo v1 com recorte, validação, limites e operação atômica. |
| E07-C04 | seleção múltipla | experimental | Extensão captura até 60 elementos com seleção explícita; Chrome/Edge real pendente. |
| E07-C05 | hierarquia | core_testado | Validar pais selecionados, rejeitar ciclos e referências inexistentes. |
| E07-C06 | estilos responsivos | planejado | Demonstrar estilos responsivos com entrada válida, erro controlado e evidência reproduzível no estúdio Inspeção web. |
| E07-C07 | gravar interações | planejado | Demonstrar gravar interações com entrada válida, erro controlado e evidência reproduzível no estúdio Inspeção web. |
| E07-C08 | mapa de navegação | planejado | Demonstrar mapa de navegação com entrada válida, erro controlado e evidência reproduzível no estúdio Inspeção web. |
| E07-C09 | estilos básicos sanitizados | core_testado | Cor, fonte, raio, borda e display limitados; não incorpora CSS arbitrário. |
| E07-C10 | prévia de grupo web | experimental | Prévia e relatório antes de confirmar inclusão; smoke pendente. |

## 8. Engenharia reversa

| ID | Capacidade | Estado | Aceitação |
|---|---|---|---|
| E08-C01 | inventário de pasta | experimental | Demonstrar inventário de pasta com entrada válida, erro controlado e evidência reproduzível no estúdio Engenharia reversa. |
| E08-C02 | detecção de linguagem | planejado | Demonstrar detecção de linguagem com entrada válida, erro controlado e evidência reproduzível no estúdio Engenharia reversa. |
| E08-C03 | análise AST | core_testado | Acorn ES2024 integrado, testes reais do parser e smoke da Alpha.18 aprovados. |
| E08-C04 | dependências | experimental | Inspeção estática de package.json; sem resolução de versões ou auditoria. |
| E08-C05 | recursos binários autorizados | planejado | Demonstrar recursos binários autorizados com entrada válida, erro controlado e evidência reproduzível no estúdio Engenharia reversa. |
| E08-C06 | observação de comportamento | planejado | Demonstrar observação de comportamento com entrada válida, erro controlado e evidência reproduzível no estúdio Engenharia reversa. |
| E08-C07 | migração | planejado | Demonstrar migração com entrada válida, erro controlado e evidência reproduzível no estúdio Engenharia reversa. |
| E08-C08 | classificação de arquivos por extensão | core_testado | Contabilizar linguagens e categorias sem ler nem executar arquivos. |
| E08-C09 | inventário de manifesto Node | core_testado | Extrair nomes de dependências e scripts, sem comandos/URLs ou execução. |
| E08-C10 | índice heurístico de declarações JS/TS/Python | core_testado | Identificar declarações de linha nos casos suportados; não AST. |
| E08-C11 | inventário de árvore sintática | core_testado | Contagem, declarações, chamadas e imports sobre AST, limites e omissão de valores literais. |

## 9. Componentes

| ID | Capacidade | Estado | Aceitação |
|---|---|---|---|
| E09-C01 | criar célula | experimental | Demonstrar criar célula com entrada válida, erro controlado e evidência reproduzível no estúdio Componentes. |
| E09-C02 | editar propriedades | experimental | Demonstrar editar propriedades com entrada válida, erro controlado e evidência reproduzível no estúdio Componentes. |
| E09-C03 | biblioteca versionada | core_testado | Snapshots de DAG e células, versões imutáveis por API, roundtrip, sem código textual. |
| E09-C04 | contratos | core_testado | rip-subflow/1 com mapeamento tipado de constantes e saídas, validação e execução pura. |
| E09-C05 | dependências | planejado | Demonstrar dependências com entrada válida, erro controlado e evidência reproduzível no estúdio Componentes. |
| E09-C06 | reuso | core_testado | Inserção independente com remapeamento de IDs, preservação do projeto e testes de saídas. |
| E09-C07 | publicação | planejado | Demonstrar publicação com entrada válida, erro controlado e evidência reproduzível no estúdio Componentes. |
| E09-C08 | mesclagem sem duplicar células | core_testado | Preservar células manuais e rejeitar regiões com IoU maior que 0,75. |
| E09-C09 | inserção de componente sem colisões | core_testado | Remapear nós, arestas e layout; manter limites e dados de destino. |
| E09-C10 | persistência voluntária de biblioteca | experimental | Guardar, restaurar, exportar e excluir localmente; sem criptografia, E2E pendente. |

## 10. Aplicações

| ID | Capacidade | Estado | Aceitação |
|---|---|---|---|
| E10-C01 | projeto local | experimental | Demonstrar projeto local com entrada válida, erro controlado e evidência reproduzível no estúdio Aplicações. |
| E10-C02 | salvar projeto JSON | experimental | Demonstrar salvar projeto JSON com entrada válida, erro controlado e evidência reproduzível no estúdio Aplicações. |
| E10-C03 | carregar projeto JSON | experimental | Demonstrar carregar projeto JSON com entrada válida, erro controlado e evidência reproduzível no estúdio Aplicações. |
| E10-C04 | templates | planejado | Demonstrar templates com entrada válida, erro controlado e evidência reproduzível no estúdio Aplicações. |
| E10-C05 | gerar aplicação web | planejado | Demonstrar gerar aplicação web com entrada válida, erro controlado e evidência reproduzível no estúdio Aplicações. |
| E10-C06 | desktop | planejado | Demonstrar desktop com entrada válida, erro controlado e evidência reproduzível no estúdio Aplicações. |
| E10-C07 | mobile | planejado | Demonstrar mobile com entrada válida, erro controlado e evidência reproduzível no estúdio Aplicações. |
| E10-C08 | migração | planejado | Demonstrar migração com entrada válida, erro controlado e evidência reproduzível no estúdio Aplicações. |
| E10-C09 | pontos de restauração do projeto | core_testado | Snapshots independentes, limite sem eliminação automática, backup antes da restauração. |
| E10-C10 | histórico local opcional | experimental | Exportação, importação, persistência voluntária e exclusão; E2E pendente. |

## 11. Inteligências artificiais

| ID | Capacidade | Estado | Aceitação |
|---|---|---|---|
| E11-C01 | modelos locais | experimental | Ollama loopback, listagem e chat sem ferramentas; servidor real com modelo baixado ainda não validado. |
| E11-C02 | modelos externos | planejado | Demonstrar modelos externos com entrada válida, erro controlado e evidência reproduzível no estúdio Inteligências artificiais. |
| E11-C03 | agentes | planejado | Demonstrar agentes com entrada válida, erro controlado e evidência reproduzível no estúdio Inteligências artificiais. |
| E11-C04 | ferramentas | planejado | Demonstrar ferramentas com entrada válida, erro controlado e evidência reproduzível no estúdio Inteligências artificiais. |
| E11-C05 | RAG | experimental | Índice neural via /api/embed, busca cosseno e resposta com fontes; inferência real pendente. |
| E11-C06 | memória | experimental | Memória documental local por sessão, importação/exportação explícitas; sem armazenamento automático. |
| E11-C07 | avaliação | core_testado | Avaliar uma hipótese de poda em dois executores e bloquear resultados não comparáveis. |
| E11-C08 | aprovação humana | experimental | Proposta de otimização depende de confirmação explícita, comparação e checkpoint; E2E de aprovação pendente. |
| E11-C09 | regressão obrigatória para proposta protegida | core_testado | Validação antes/depois nos dois motores, rejeição de proposta obsoleta ou adulterada. |
| E11-C10 | ciclo protegido com checkpoint e experiência | core_testado | Resultado transacional em memória, preservação do projeto original e rollback; UI pendente. |
| E11-C11 | recuperação de contexto com origem | core_testado | Trechos literais com documento e posições UTF-16, score lexical, sem geração ou execução. |
| E11-C12 | contrato de contexto e referências RAG | core_testado | Valida fontes e offsets, prepara mensagem sem ferramentas, sinaliza referências desconhecidas; testes simulados. |
| E11-C13 | bancada RAG neural com revisão | experimental | Indexação e consulta via modelo de embeddings Ollama; teste de inferência real separado. |

## 12. Redes neurais

| ID | Capacidade | Estado | Aceitação |
|---|---|---|---|
| E12-C01 | dataset | core_testado | Validação de dados binários, dimensões, duas classes e separação exata entre partições. |
| E12-C02 | arquitetura neural | core_testado | MLP 1–16 entradas, 1–16 ocultos, saída sigmoide. |
| E12-C03 | treinamento | core_testado | Retropropagação SGD determinística e orçamento de operações. |
| E12-C04 | validação | core_testado | Entropia cruzada e acurácia em partições separadas; sem teste final independente. |
| E12-C05 | checkpoint | core_testado | Serialização e validação de pesos com limites. |
| E12-C06 | inferência | core_testado | Probabilidade e classe em entrada numérica validada. |
| E12-C07 | otimização | experimental | SGD com taxa ajustável; sem comparação de otimizadores ou GPU. |
| E12-C08 | rollback | experimental | Restaurar pesos anteriores em sessão e exportar checkpoint; E2E pendente. |
| E12-C09 | bancada neural interativa | experimental | Dataset local, parâmetros, treino, métricas, inferência e checkpoint; smoke pendente. |

## 13. Grafos

| ID | Capacidade | Estado | Aceitação |
|---|---|---|---|
| E13-C01 | registro de eventos | experimental | Demonstrar registro de eventos com entrada válida, erro controlado e evidência reproduzível no estúdio Grafos. |
| E13-C02 | relações tipadas | core_testado | Vértices de topologia, hipótese, experiência, evidência e proposta com arestas íntegras. |
| E13-C03 | proveniência | core_testado | IDs sequenciais, instante, origem local/importada, decisão e contagens; importações não reexecutadas. |
| E13-C04 | contradições | core_testado | Arestas distintas para apoio, divergência e inconclusão observados. |
| E13-C05 | grafo cognitivo persistente | experimental | Memória de até 60 experiências exportável, reconstrução do grafo e persistência manual; não grafo geral de todos os domínios. |
| E13-C06 | autovarredura | core_testado | Recalcular relações e resumo por topologia quando memória é analisada; não processo autônomo em background. |
| E13-C07 | confiança | experimental | Proporção observada em casos comparáveis, sem interpretação probabilística ou confiança estatística. |
| E13-C08 | índice vetorial | core_testado | TF-IDF esparso/cosseno lexical, limites, ordenação, offsets e rejeição sem evidências; não embeddings neurais. |
| E13-C09 | memória local de métricas (opcional) | experimental | Persistir somente totais; apagar; teste UI pendente. |
| E13-C10 | grafo de evidências por fluxo | core_testado | Entidades tipadas, relações íntegras, proveniência e hipótese restrita à entrada. |
| E13-C11 | memória de evidências por topologia | core_testado | Serializar topologias indexadas e contagens, sem constantes; validar importação. |
| E13-C12 | varredura de divergências e inconclusões | core_testado | Consolidar resultados e distinguir ausência de divergência de prova geral. |
| E13-C13 | persistência local de conhecimento | experimental | Salvar/restaurar voluntariamente e apagar memória; E2E pendente. |
| E13-C14 | bancada de hipóteses e proveniência | experimental | Memória, relatório de relações, exportação e aprovação manual; smoke pendente. |
| E13-C15 | bancada de memória documental | experimental | Importar texto autorizado, pesquisar, excluir e exportar; smoke pendente. |
| E13-C16 | validação e ranqueamento de embeddings densos | core_testado | Vetores normalizados, dimensão, digest, proveniência e cancelamento; testes de contrato com vetores simulados. |

## 14. Dados

| ID | Capacidade | Estado | Aceitação |
|---|---|---|---|
| E14-C01 | schema | core_testado | Tabela rip-table/1: colunas únicas, valores escalares, limites e JSON validado. |
| E14-C02 | consultas | core_testado | SQLite estruturado: testes nativos e smoke Alpha.16 aprovados. |
| E14-C03 | SQLite | core_testado | Banco temporário SQLite real; CI Core e Electron Alpha.16 aprovadas; não persistente. |
| E14-C04 | PostgreSQL | planejado | Demonstrar PostgreSQL com entrada válida, erro controlado e evidência reproduzível no estúdio Dados. |
| E14-C05 | importação CSV | core_testado | CSV com aspas, campos multilinha, BOM, CRLF, separador configurável e rejeição de malformados. |
| E14-C06 | transformação | core_testado | Filtrar, ordenar e projetar colunas sem mutar entrada; fixtures isoladas. |
| E14-C07 | linhagem | core_testado | Junção retorna índices de origem A/B por linha, não linhagem global. |
| E14-C08 | backup | core_testado | Backup JSON das duas tabelas, validação e restauração independente; UI experimental. |
| E14-C09 | inventário de metadados categorizado | core_testado | Classificar arquivos autorizados sem ler conteúdo. |
| E14-C10 | exportação CSV protegida e JSON fiel | core_testado | Neutralizar textos com prefixos de fórmula; JSON preserva valores e tipos. |
| E14-C11 | mesa de dados com prévia e filtros | experimental | Testar controles e prévia no Electron; persistência de tabela ainda manual. |
| E14-C12 | processar tabela por fluxo | core_testado | Mapeamento explícito de coluna, conversão restrita, resultados tabulares tipados por índice de linha. |
| E14-C13 | gerador parametrizado de consultas | core_testado | Projeção, filtros, agrupamento e ordenação validados; identificadores internos e valores vinculados. |
| E14-C14 | bancada SQLite temporária | experimental | Consulta de tabela local, resultado e SQL gerado, transferência e exportação; smoke pendente. |
| E14-C15 | junções de tabelas | core_testado | Inner/left/full com chaves compostas, tipos estritos, NULL e limites; núcleo JS não SQL JOIN nativo. |
| E14-C16 | bancada de junção e backup | experimental | Prévia, exportação e confirmação para substituir tabelas; smoke pendente. |

## 15. Integrações

| ID | Capacidade | Estado | Aceitação |
|---|---|---|---|
| E15-C01 | REST | experimental | Adaptador HTTP fixo para duas rotas Ollama; não conector REST genérico. |
| E15-C02 | OpenAPI | planejado | Demonstrar OpenAPI com entrada válida, erro controlado e evidência reproduzível no estúdio Integrações. |
| E15-C03 | MCP | planejado | Demonstrar MCP com entrada válida, erro controlado e evidência reproduzível no estúdio Integrações. |
| E15-C04 | OAuth | planejado | Demonstrar OAuth com entrada válida, erro controlado e evidência reproduzível no estúdio Integrações. |
| E15-C05 | credenciais | experimental | Cofre local com safeStorage; conectores ainda não utilizam credenciais; teste OS pendente. |
| E15-C06 | plugins | planejado | Demonstrar plugins com entrada válida, erro controlado e evidência reproduzível no estúdio Integrações. |
| E15-C07 | MQTT | planejado | Demonstrar MQTT com entrada válida, erro controlado e evidência reproduzível no estúdio Integrações. |
| E15-C08 | WebSocket | planejado | Demonstrar WebSocket com entrada válida, erro controlado e evidência reproduzível no estúdio Integrações. |
| E15-C09 | adaptadores ecossistema | planejado | Demonstrar adaptadores ecossistema com entrada válida, erro controlado e evidência reproduzível no estúdio Integrações. |
| E15-C10 | transporte Ollama loopback restrito | core_testado | HTTP loopback real com servidor fixture, limite de corpo/resposta e rotas autorizadas aprovados CI Alpha.27; inferência real pendente. |
| E15-C11 | cancelamento de consulta local | core_testado | Abort HTTP real e pré-cancelamento aprovados CI Alpha.27; não comprova parada da inferência interna. |

## 16. Matemática

| ID | Capacidade | Estado | Aceitação |
|---|---|---|---|
| E16-C01 | expressões | core_testado | Parser de operadores, funções permitidas e variáveis numéricas sem eval. |
| E16-C02 | álgebra | planejado | Demonstrar álgebra com entrada válida, erro controlado e evidência reproduzível no estúdio Matemática. |
| E16-C03 | estatística | core_testado | Contagem, soma, média, mínimo/máximo, mediana, variância populacional e rejeição de overflow. |
| E16-C04 | unidades | planejado | Demonstrar unidades com entrada válida, erro controlado e evidência reproduzível no estúdio Matemática. |
| E16-C05 | otimização | planejado | Demonstrar otimização com entrada válida, erro controlado e evidência reproduzível no estúdio Matemática. |
| E16-C06 | validação de fórmulas | core_testado | Comparar até 100 casos esperados com tolerância absoluta e erros controlados. |
| E16-C07 | mesa de estatística descritiva | experimental | Calcular coluna atual e mostrar resultados; E2E pendente. |
| E16-C08 | bancada de fórmulas e casos | experimental | Avaliar expressão e casos JSON em interface; smoke da rodada pendente. |

## 17. Simulações

| ID | Capacidade | Estado | Aceitação |
|---|---|---|---|
| E17-C01 | execução pura de fluxo | core_testado | Demonstrar execução pura de fluxo com entrada válida, erro controlado e evidência reproduzível no estúdio Simulações. |
| E17-C02 | cenários | planejado | Demonstrar cenários com entrada válida, erro controlado e evidência reproduzível no estúdio Simulações. |
| E17-C03 | sementes | planejado | Demonstrar sementes com entrada válida, erro controlado e evidência reproduzível no estúdio Simulações. |
| E17-C04 | workers | core_testado | Worker Node dedicado, integração Electron e instalador Alpha.23 aprovados; pool geral pendente. |
| E17-C05 | sandbox | planejado | Demonstrar sandbox com entrada válida, erro controlado e evidência reproduzível no estúdio Simulações. |
| E17-C06 | comparação de alternativas | core_testado | Compara os dois modos por saídas e contagem de nós; não seleção automática de arquitetura. |
| E17-C07 | limites de recursos | core_testado | Orçamento de visitas, iterações e tamanho do grafo para benchmark; não limite de RAM/CPU do SO. |
| E17-C08 | comparação de cenários com expectativas | core_testado | Executar sem mutar original e classificar passou/falhou/observado/erro. |
| E17-C09 | comparação integral versus sob demanda | core_testado | Comparar saídas por ID, distinguir erro e inconclusão. |
| E17-C10 | geração de cenários por perturbação | core_testado | Variações limitadas de uma constante, comparação sem mutação. |
| E17-C11 | controle de tarefas e cancelamento | core_testado | Um job por vez, dono, timeout, finalização única, eventos atrasados e erros; adaptadores simulados. |

## 18. Testes

| ID | Capacidade | Estado | Aceitação |
|---|---|---|---|
| E18-C01 | validação de grafo | core_testado | Demonstrar validação de grafo com entrada válida, erro controlado e evidência reproduzível no estúdio Testes. |
| E18-C02 | teste unitário | experimental | Demonstrar teste unitário com entrada válida, erro controlado e evidência reproduzível no estúdio Testes. |
| E18-C03 | regressão | core_testado | Suítes de expectativas explícitas; validação e execução nos dois modos, detecção de falhas e erros. |
| E18-C04 | E2E | planejado | Demonstrar E2E com entrada válida, erro controlado e evidência reproduzível no estúdio Testes. |
| E18-C05 | visual | planejado | Demonstrar visual com entrada válida, erro controlado e evidência reproduzível no estúdio Testes. |
| E18-C06 | carga | core_testado | Execução repetida limitada, contagens de sucesso/erro, equivalência e cancelamento cooperativo; não carga distribuída. |
| E18-C07 | segurança | planejado | Demonstrar segurança com entrada válida, erro controlado e evidência reproduzível no estúdio Testes. |
| E18-C08 | benchmark n8n | planejado | Demonstrar benchmark n8n com entrada válida, erro controlado e evidência reproduzível no estúdio Testes. |
| E18-C09 | regressão determinística com semente | core_testado | Reproduzir 1000 casos matemáticos de seed 42. |
| E18-C10 | fixtures visuais sintéticas | core_testado | Reproduzir imagens RGBA e comparar caixas detectadas. |
| E18-C11 | suíte de regressão portátil | experimental | Execução gráfica aprovada Alpha.23; importação/exportação ainda não homologadas. |

## 19. Depuração

| ID | Capacidade | Estado | Aceitação |
|---|---|---|---|
| E19-C01 | resultado por nó | core_testado | Rastrear resultado no executor; UI pendente. |
| E19-C02 | breakpoints | core_testado | Pausa antes de nó selecionado, retomada e alteração de paradas. |
| E19-C03 | step | core_testado | Executar um nó por passo, com snapshot independente. |
| E19-C04 | trace | core_testado | Registrar valores calculados em ordem integral. |
| E19-C05 | replay | core_testado | Reiniciar sessão a partir da cópia original sem mutação. |
| E19-C06 | diagnóstico de falhas | core_testado | Identificar nó e mensagem de erro sem prosseguir após falha. |
| E19-C07 | bancada de depuração interativa | experimental | Executar passo/continuar/reiniciar e visualizar trace; smoke da rodada pendente. |

## 20. Arquitetura

| ID | Capacidade | Estado | Aceitação |
|---|---|---|---|
| E20-C01 | representação JSON inicial | experimental | Demonstrar representação JSON inicial com entrada válida, erro controlado e evidência reproduzível no estúdio Arquitetura. |
| E20-C02 | contratos de tipos | planejado | Demonstrar contratos de tipos com entrada válida, erro controlado e evidência reproduzível no estúdio Arquitetura. |
| E20-C03 | dependências | core_testado | Mapa relativo de ES modules; testes reais Acorn Alpha.19 aprovados. |
| E20-C04 | ADR | planejado | Demonstrar ADR com entrada válida, erro controlado e evidência reproduzível no estúdio Arquitetura. |
| E20-C05 | mapa de módulos | core_testado | Mapa limitado e ciclos estáticos; smoke Alpha.19 aprovado. |
| E20-C06 | migrações | planejado | Demonstrar migrações com entrada válida, erro controlado e evidência reproduzível no estúdio Arquitetura. |
| E20-C07 | layout persistente compatível v1 | core_testado | Roundtrip de posições e descarte de posições inválidas. |
| E20-C08 | resolução relativa e ciclos estáticos | core_testado | Fixtures AST, caminhos virtuais, estados de resolução e grupos mutuamente alcançáveis. |

## 21. Segurança

| ID | Capacidade | Estado | Aceitação |
|---|---|---|---|
| E21-C01 | isolamento do renderer | experimental | Demonstrar isolamento do renderer com entrada válida, erro controlado e evidência reproduzível no estúdio Segurança. |
| E21-C02 | seleção autorizada | experimental | Demonstrar seleção autorizada com entrada válida, erro controlado e evidência reproduzível no estúdio Segurança. |
| E21-C03 | limite de entrada | experimental | Demonstrar limite de entrada com entrada válida, erro controlado e evidência reproduzível no estúdio Segurança. |
| E21-C04 | cofre de segredos | core_testado | Política, safeStorage Windows, IPC e leitura interna sintética aprovados em CI Alpha.20; auditoria independente pendente. |
| E21-C05 | RBAC | planejado | Demonstrar RBAC com entrada válida, erro controlado e evidência reproduzível no estúdio Segurança. |
| E21-C06 | auditoria | planejado | Demonstrar auditoria com entrada válida, erro controlado e evidência reproduzível no estúdio Segurança. |
| E21-C07 | proteção de dados | planejado | Demonstrar proteção de dados com entrada válida, erro controlado e evidência reproduzível no estúdio Segurança. |
| E21-C08 | sandbox de código | planejado | Demonstrar sandbox de código com entrada válida, erro controlado e evidência reproduzível no estúdio Segurança. |
| E21-C09 | política de credenciais e validação | core_testado | Rejeitar gravação sem criptografia, conflito, corrupção, limites e falha de roundtrip; testes com adaptadores simulados. |
| E21-C10 | persistência criptografada local | core_testado | Disco e safeStorage Windows aprovados em CI Alpha.20; sem homologação física. |

## 22. Otimização

| ID | Capacidade | Estado | Aceitação |
|---|---|---|---|
| E22-C01 | sugestão de nó desconectado | core_testado | Poda de nós sem caminho para saída; verificar saídas por modo, bloquear falhas e rejeitar proposta obsoleta. |
| E22-C02 | perfil CPU | planejado | Demonstrar perfil CPU com entrada válida, erro controlado e evidência reproduzível no estúdio Otimização. |
| E22-C03 | perfil memória | planejado | Demonstrar perfil memória com entrada válida, erro controlado e evidência reproduzível no estúdio Otimização. |
| E22-C04 | cache | planejado | Demonstrar cache com entrada válida, erro controlado e evidência reproduzível no estúdio Otimização. |
| E22-C05 | análise de gargalo | planejado | Demonstrar análise de gargalo com entrada válida, erro controlado e evidência reproduzível no estúdio Otimização. |
| E22-C06 | benchmark | core_testado | Comparação integral/sob demanda, estatística de tempo, aquecimento e ordem alternada; testes determinísticos de relógio. |
| E22-C07 | scheduler | planejado | Demonstrar scheduler com entrada válida, erro controlado e evidência reproduzível no estúdio Otimização. |
| E22-C08 | poda verificada com checkpoint | core_testado | Recalcular proposta antes de aplicar, comparar valores inclusive zero negativo; checkpoint integrado experimental. |
| E22-C09 | estatísticas de latência local | core_testado | Mínimo, máximo, média, mediana, p95 e total de amostras bem-sucedidas. |
| E22-C10 | bancada de benchmark cooperativo | core_testado | Benchmark worker e relógio real aprovados em CI Alpha.23; fallback cooperativo. |

## 23. Documentação

| ID | Capacidade | Estado | Aceitação |
|---|---|---|---|
| E23-C01 | manual | experimental | Demonstrar manual com entrada válida, erro controlado e evidência reproduzível no estúdio Documentação. |
| E23-C02 | catálogo de células | experimental | Demonstrar catálogo de células com entrada válida, erro controlado e evidência reproduzível no estúdio Documentação. |
| E23-C03 | changelog | experimental | Demonstrar changelog com entrada válida, erro controlado e evidência reproduzível no estúdio Documentação. |
| E23-C04 | evidências | experimental | Demonstrar evidências com entrada válida, erro controlado e evidência reproduzível no estúdio Documentação. |
| E23-C05 | documentação automática | core_testado | Inventário estrutural e Markdown gerados sem executar ou divulgar conteúdo do projeto. |
| E23-C06 | diagramas | core_testado | Fonte Mermaid determinística, IDs anonimizados, conexões e portas; renderização interativa pendente. |
| E23-C07 | exportação estrutural em três formatos | experimental | Markdown, Mermaid e JSON; smoke pendente. |
| E23-C08 | evidência estrutural de alteração supervisionada | core_testado | Relatório sem assinaturas com valores; inventário após poda, métricas e IDs removidos. |

## 24. Ensino

| ID | Capacidade | Estado | Aceitação |
|---|---|---|---|
| E24-C01 | catálogo oficial | experimental | Demonstrar catálogo oficial com entrada válida, erro controlado e evidência reproduzível no estúdio Ensino. |
| E24-C02 | roteiro VS Code | experimental | Demonstrar roteiro VS Code com entrada válida, erro controlado e evidência reproduzível no estúdio Ensino. |
| E24-C03 | aulas específicas verificadas | planejado | Demonstrar aulas específicas verificadas com entrada válida, erro controlado e evidência reproduzível no estúdio Ensino. |
| E24-C04 | execução guiada | planejado | Demonstrar execução guiada com entrada válida, erro controlado e evidência reproduzível no estúdio Ensino. |
| E24-C05 | exercícios | planejado | Demonstrar exercícios com entrada válida, erro controlado e evidência reproduzível no estúdio Ensino. |
| E24-C06 | avaliação | planejado | Demonstrar avaliação com entrada válida, erro controlado e evidência reproduzível no estúdio Ensino. |
| E24-C07 | sincronização | planejado | Demonstrar sincronização com entrada válida, erro controlado e evidência reproduzível no estúdio Ensino. |
| E24-C08 | cursos iniciais com fonte identificada | experimental | 10 programas com 50 unidades documentais; 46 cursos iniciais restantes; não equivale a curso completo. |
| E24-C09 | quiz e progresso por versão | core_testado | Resposta, deduplicação, invalidação por revisão e roundtrip. |
| E24-C10 | navegação entre módulos | experimental | Interface e persistência voluntária; E2E pendente. |
| E24-C11 | filtro e portabilidade de progresso | experimental | Busca, filtro por disponibilidade e importação/exportação validada de progresso; teste gráfico pendente. |

## 25. Distribuição

| ID | Capacidade | Estado | Aceitação |
|---|---|---|---|
| E25-C01 | receita Windows | experimental | Demonstrar receita Windows com entrada válida, erro controlado e evidência reproduzível no estúdio Distribuição. |
| E25-C02 | receita Linux | experimental | Demonstrar receita Linux com entrada válida, erro controlado e evidência reproduzível no estúdio Distribuição. |
| E25-C03 | receita macOS | experimental | Demonstrar receita macOS com entrada válida, erro controlado e evidência reproduzível no estúdio Distribuição. |
| E25-C04 | ícone | experimental | Demonstrar ícone com entrada válida, erro controlado e evidência reproduzível no estúdio Distribuição. |
| E25-C05 | vitrine | experimental | Demonstrar vitrine com entrada válida, erro controlado e evidência reproduzível no estúdio Distribuição. |
| E25-C06 | assinatura | planejado | Demonstrar assinatura com entrada válida, erro controlado e evidência reproduzível no estúdio Distribuição. |
| E25-C07 | instalador homologado | planejado | Demonstrar instalador homologado com entrada válida, erro controlado e evidência reproduzível no estúdio Distribuição. |
| E25-C08 | atualização | planejado | Demonstrar atualização com entrada válida, erro controlado e evidência reproduzível no estúdio Distribuição. |
| E25-C09 | rollback | planejado | Demonstrar rollback com entrada válida, erro controlado e evidência reproduzível no estúdio Distribuição. |