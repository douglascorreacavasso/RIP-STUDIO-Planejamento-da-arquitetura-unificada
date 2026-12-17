# RIP Studio — arquitetura oficial proposta e base alpha

Autor: Douglas Corrêa Cavasso · versão 0.1.0-alpha.1 · 15/12/2026

## 1. Visão e invariantes
A plataforma funde automação orientada a eventos, lógica visual, engenharia de software, reconstrução autorizada de interfaces e ensino. Os quatro pilares não podem ser removidos: foto/vídeo; pasta/programa/navegador com seletor; construção do zero; academia dos programas do autor com VS Code. A versão anterior é referência separada e não foi modificada. Não confundir observação com acesso ao código oculto.

## 2. Camadas e contratos
Interface desktop → representação intermediária versionada → motores/serviços → adaptadores externos. A alpha implementa o formato rip-project/1 (graph.nodes, graph.edges, cells, code), nós com id/kind/value, arestas from/to/port, células x/y/w/h em porcentagem, texto e cor. As portas a/b são obrigatórias por tipo de nó, um produtor por porta. Execução DAG topológica determinística; ciclos, tipos errados, resultados não finitos e excesso de nós são rejeitados. O projeto aceita rascunhos incompletos; execução exige todas as entradas. Não há conversão automática bidirecional código↔blocos ainda. O exportador de HTML é estático e escapa texto. Imagens de referência não integram o JSON nesta versão.

## 3. Arquitetura alvo
Evoluir IR com tipos, AST, eventos, estados, interfaces, credenciais por referência, permissões, versionamento e migrações. Editor Monaco/LSP/DAP, Blockly, editor de grafo, runtime com workers isolados, conectores versionados e execução persistente com retry/checkpoint/idempotência. Fazer avaliação técnica e de licenças antes de incorporar dependências: n8n como referência e integração opcional; Activepieces, Node-RED, React Flow, Blockly, Monaco, Playwright, Temporal, Langflow/Flowise, PyTorch e demais componentes como candidatos, não como integrações instaladas. Comparar com versões fixadas e fixtures equivalentes, não presumir paridade.

## 4. Estúdios e motores
- E01 Automação: 14 células; consultar inventário individual.
- E02 Lógica: 13 células; consultar inventário individual.
- E03 Código: 9 células; consultar inventário individual.
- E04 Interfaces: 9 células; consultar inventário individual.
- E05 Mimetismo fotográfico: 7 células; consultar inventário individual.
- E06 Mimetismo de vídeo: 5 células; consultar inventário individual.
- E07 Inspeção web: 8 células; consultar inventário individual.
- E08 Engenharia reversa: 7 células; consultar inventário individual.
- E09 Componentes: 7 células; consultar inventário individual.
- E10 Aplicações: 8 células; consultar inventário individual.
- E11 Inteligências artificiais: 8 células; consultar inventário individual.
- E12 Redes neurais: 8 células; consultar inventário individual.
- E13 Grafos: 8 células; consultar inventário individual.
- E14 Dados: 8 células; consultar inventário individual.
- E15 Integrações: 9 células; consultar inventário individual.
- E16 Matemática: 6 células; consultar inventário individual.
- E17 Simulações: 7 células; consultar inventário individual.
- E18 Testes: 8 células; consultar inventário individual.
- E19 Depuração: 6 células; consultar inventário individual.
- E20 Arquitetura: 6 células; consultar inventário individual.
- E21 Segurança: 8 células; consultar inventário individual.
- E22 Otimização: 7 células; consultar inventário individual.
- E23 Documentação: 6 células; consultar inventário individual.
- E24 Ensino: 7 células; consultar inventário individual.
- E25 Distribuição: 9 células; consultar inventário individual.

Motores alvo (24): visual, geométrico, semântico, lógico, matemático, temporal, código, execução, automação, compilação, neural, cognitivo, memória, hipóteses, autoquestionamento, experimental, comparação, validação, reconstrução, pedagógico, integração, segurança, versionamento, otimização. A existência de uma entrada no catálogo não significa que o motor foi implementado. Os estúdios compartilham projeto e núcleo; não criam 25 runtimes independentes.

## 5. Assistente e aprendizado
Alpha: registro de ações local em memória (desligável), resultado por nó e heurística de nós sem consumidor. Futuro: grafo tipado com entidades, relações, confiança, evidência e versão; memória por projeto; autovarredura, hipóteses concorrentes, sandbox, testes e promoção somente com evidência. Experimentos negativos preservados; aprendizado neural separado de memória procedural. Nenhuma alteração autônoma ou coleta fora do aplicativo sem autorização. Planejar orçamento de GPU/RAM, limites de fila e cancelamento; manter trabalho do usuário prioritário. Integrações HIP, MRC, CIS, OTA, CROTA/OCROTA, VOTRA, NERAEL e outros por adaptadores versionados e testes reais; nenhuma integração alegada nesta alpha.

## 6. Aquisição
Foto: referência local, marcação manual, células editáveis, exportação visual. Futuro: OCR/segmentação, correção e comparação. Pasta: inventário de metadados com filtro básico, sem execução/cópia; análise fonte e migração por etapas. Navegador: extensão MV3, activeTab, seleção explícita, captura apenas tipo e retângulo/viewport, JSON transferido manualmente. Futuro: estilos sanitizados, múltiplos elementos, árvore, estados observáveis. Nunca capturar segredos, sessões, valores de campos ou lógica de backend indisponível. Respeitar licenças e autorização.

## 7. Ensino
O catálogo foi extraído do índice oficial de 14/12/2026, 56 entradas. Cada ficha guarda link de repositório e documento. Roteiro comum de estudo com VS Code, sem alegar curso específico validado. Futuro: sincronizar catálogo, obter código por commit, extrair objetivos e instruções reais, preparar sandbox de exercícios, testes e avaliações. Não executar repositório desconhecido por padrão.

## 8. Segurança e persistência
Renderer com contextIsolation, sandbox, nodeIntegration desativado, CSP e navegação bloqueada; sem backend remoto. Limites de entrada; HTML exportado sem script. Arquivos de projeto exportados manualmente, sem banco persistente. Não há cofre, RBAC, isolamento de código arbitrário, revisão de dependências ou auditoria completa; antes de habilitar execução real, implementar essas barreiras. Extensão requer inspeção em ambiente real e não envia dados a servidor. Filtros de inventário são defesa parcial, não detector de segredos.

## 9. Distribuição e qualidade
Electron + receita electron-builder; alvo Windows, Linux, macOS. Vitrine raiz separada do app. Sem build, prints, binários ou testes de instalação neste ambiente. Requisitos finais de hardware ainda não medidos. Aplicar Protocolo universal/PTSA; cada recurso passa por testes unitários, integração, E2E, regressão, segurança e evidências. Status core_testado = teste de função isolada, experimental = interface/receita ainda sem homologação, planejado = requisito. Nenhum estado implica homologação do produto.

## 10. Incremento alpha.2 (0.1.1)
O formato rip-project/1 acrescenta layout opcional indexado por nó, retrocompatível. Editor DOM/SVG sem dependência nova; conectores bloqueiam ciclos na edição; a validação final continua obrigatória. 21 tipos de nós escalares, incluindo seleção de valor condicional com avaliação ansiosa de ambos os ramos, não ramificação de controle. Exportador JS gera código apenas para vocabulário permitido; não executa texto do usuário. Bancada executa cópias com constantes substituídas e expectativas explícitas. Memória local opt-in armazena apenas kind/pass/fail, máximo 200 registros, sem aprendizado neural. Desempenho UI, extensão, compatibilidade multiplataforma e segurança completa pendentes. Não substitui os motores planejados.

## 11. Alpha.3
advanced.js é um motor independente: executeDemand valida o DAG e resolve recursivamente somente dependências de saídas, com memoização. Choose resolve condição e ramo selecionado; outros operadores reutilizam núcleo. Modo integral mantém semântica e exportador JS anteriores; JS gerado não representa modo sob demanda. Não há efeitos externos ou gatilhos. Comparador registra equivalência apenas para uma entrada, ou inconclusão em erros. Grafo tipado por fluxo contém componentes, relações feeds, experimentos e evidências, sem valores; exportação manual JSON, sem persistência automática ou ML. Detector RGBA usa contraste contra fundo estimado de cantos, componentes conexos 4-vizinhos e caixas; hipóteses, não OCR ou detecção semântica. Limite 1 megapixel; escala em UI, confirmação e deduplicação IoU. Inventário classifica nomes e extensões sem ler código. Nenhuma integração externa nova.

## 12. Alpha.4
runtime.js: fila rip-queue/1 de até 20 tarefas puras, 100 registros, orçamento de execução 1–20 por tick, relógio injetável, intervalo 1s–24h, tarefa única e evento manual. Intervalos perdidos são consolidados em uma execução, não recuperados individualmente. Histórico não armazena resultados, mas snapshots contêm constantes em claro: não guardar segredos. Timer no renderer somente quando ativado e enquanto aberto; restauração manual pausada. Não é cron, webhook, execução durável distribuída ou garantia exactly-once para efeitos externos. knowledge.js: rip-knowledge/1, chave de topologia ordenada por IDs e convertida em índices, sem valores; até 40 topologias e 30 rodadas por topologia, até 25 variações por rodada. A equivalência é comparada empiricamente, sem generalização ou treinamento; repetições não são amostras independentes. Persistência voluntária em localStorage, exportação/importação validada. Não sincroniza com outros repositórios.

## 13. Alpha.5
library.js: schema rip-library/1, até 30 componentes e 10 versões por ID, limite serializado 2 milhões de caracteres. Snapshot de DAG válido com saída e/ou células; código livre e imagem não incluídos. Inserção de cópia remapeia IDs/arestas, desloca layout abaixo do existente, mantém código do destino; não cria subfluxo com portas externas. Posições muito grandes podem coincidir no limite, células visuais mantêm posição original e podem sobrepor. Persistência manual sem criptografia: não incluir segredos. source.js: inspeção package.json por lista de nomes de dependências e scripts, sem executar ou resolver pacotes; índice heurístico de declarações JS/TS/Python, sem AST, com falsos positivos/negativos possíveis. Importação de fonte textual individual, sem alteração original ou execução. Não há clonagem integral automática.

## 14. Alpha.6
Academia: cursos em tutoriais/cursos-alpha6.json e cópia JS local, módulos com passos, exercícios, quiz e hash do README. Progresso rip-academy/1 guarda ID, índice e hash; invalida registros quando a fonte muda. Persistência manual, sem execução de código importado. Workflow Windows smoke proposto, resultados pendentes.

## 15. Alpha.7
Tabela rip-table/1 com colunas únicas, valores escalares, limites de tamanho. CSV parser com máquina de estados, aspas e separadores; exportação neutraliza prefixos de fórmula em texto, não equivale a roundtrip textual (use JSON). Transformações puras, estatística descritiva Welford, variância populacional. Tabela fica em memória e exporta separadamente do projeto. Workflow candidato NSIS Windows: smoke, build sem assinatura/publicação automática, instalação/reparo/remoção silenciosos, SHA-256 e artefato somente após sucesso. Ainda não comprova atualização entre versões, migração, rollback, assinatura ou homologação física.

## 16. Alpha.8
Depurador: sessão sobre cópia validada do DAG, ordem topológica integral, cálculo de cada nó usando núcleo original, trace, pausa antes de breakpoint, retomada a partir do nó atual, diagnóstico do nó e reinício. Não é DAP nem depuração de código livre/sob demanda. Fórmulas: parser descendente com precedência, potência associativa à direita, sinal unário, limites de tokens e profundidade, funções numéricas em allowlist, variáveis escalares e comparação de tolerância absoluta. Sem eval, sem álgebra simbólica. Vitrine aponta para candidato anterior aprovado em CI, sem afirmar que binário corresponde ao código novo.

## 17. Alpha.9
vision.js: quadro RGBA limitado a 1 MP, diferença absoluta média RGB sobre fundo preto, limiar, caixa de mudanças, mapa de calor e linha temporal. Mesma dimensão e alinhamento exigidos. A UI amostra 2–12 instantes internos do vídeo via decoder Electron/HTMLVideoElement e canvas, resolução máxima 640 no lado maior, arquivos locais até 250 MB, duração até 4h. Cancelamento cooperativo e timeout por seek. Exportação PNG/JSON, reutilização do detector de contraste anterior; não OCR, rastreamento, reconhecimento de ações ou áudio. Quadros ficam em memória, não no projeto. Demonstração sintética explícita. Não se presume reprodução de codecs reais sem teste.

## 18. Alpha.10
webcapture.js valida rip-web-group/1: até 60 retângulos, pais selecionados acíclicos, lista de estilos numéricos e hex, viewport fixa; recorta geometria e preserva importação v1. Somente cor de fundo e tag entram nas células v1; restante fica no relatório. Extensão ativa por clique, exporta sem textos, valores, HTML, URL, seletores CSS ou scripts. Não captura iframe interno, ações ou comportamento. history.js: rip-history/1, 12 snapshots explícitos, limite 2 milhões de caracteres, rejeição sem descarte automático, ponto de segurança antes de restaurar. Inclui somente dados do projeto v1; não é undo universal, backup transacional ou cofre criptografado. Não modifica originais. Persistência manual.

## 19. Alpha.11
n8n.js: análise de topologia JSON (200 nós, 400 arestas, 1 milhão de caracteres) com IDs locais e sem parâmetros/nomes originais. Conversor independente restrito a Manual Trigger v1 e Edit Fields 3.3–3.5, conexão main 0→0, valores fixos escalares planos, sem opções, expressões, credenciais, pinData ou execução de scripts. Gera DAG de constantes e saídas e mapeamento de campos, não o runtime de itens n8n. Prévia em memória, confirmação e checkpoint antes de substituir fluxo/layout. Referências: https://docs.n8n.io/workflows/export-import/ e https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.set/ . Implementação própria, sem copiar código do n8n. Teste de equivalência com instância n8n e fluxos reais pendente.

## 20. Alpha.12
neural.js: MLP binário com tanh oculta, sigmoide, entropia cruzada estável, retropropagação SGD, embaralhamento determinístico xorshift32. Limites de entradas/ocultos 16, épocas 500 e orçamento 5 milhões de produtos aproximados; execução síncrona CPU local. Dataset rip-neural-dataset/1 tem partições explícitas, rejeita entradas idênticas entre treino e validação, não garante ausência de vazamento indireto. Validação monitorada não é teste independente. Modelo rip-neural-model/1 com pesos validados, exportação/importação, rollback em sessão. Sem LLM, aprendizado autônomo do Companion, GPU, seleção automática de arquitetura ou integração a fluxo. Métricas sintéticas não generalizam.

## 21. Alpha.13
companion.js: analisa alcançabilidade reversa a partir de todas as saídas de DAG válido; remove somente nós fora dessa região; compara saídas com Object.is antes/depois de cada executor (integral e sob demanda). Qualquer erro impede poda. Assinatura em memória inclui valores e distingue zero negativo; recalcula candidato, não confia em proposta adulterada. A interface exige confirmação, checkpoint e registro antes de mudar fluxo. Não prova equivalência em todas entradas nem mede tempo de CPU. Memória rip-companion/1 limitada a 60 registros/1,5 milhão de caracteres, topologia indexada sem IDs originais ou constantes, métricas de perturbação, proveniência declarada, data e decisão. Topologias agrupadas pela ordenação de IDs, não isomorfismo geral. Grafo reconstruído com relações tipadas; importações não reexecutadas e marcadas importadas. Persistência explícita em claro. Não integra pesos neurais, modelos externos ou autonomia em background.

## Alpha.15
batch.js: contrato rip-subflow/1 sobre DAG puro validado, 32 portas de entrada/saída, nomes e tipos escalares, mapeamento de todas as saídas. Entradas substituem constantes sem alterar original. Execução integral/sob demanda, validação de saída. Lote vincula colunas a portas e permite conversão explícita decimal e booleano textual, sem coerção implícita ou vazio→zero. Até 1000 linhas, orçamento estimado 100000 visitas e 1,5 milhão de caracteres de resultados. Resultado inclui índice relativo à tabela atual, status, erro e colunas de saída; política parar/continuar, contagens de não processados. Execução síncrona e local, sem recursão, estado entre linhas, composição aninhada ou efeitos externos. Limite global rejeita lote sem retornar parcial. Não é engine n8n completo. Contratos e resultados ficam em memória/exportáveis, sem cofre de dados.

## Alpha.16
SQLite via node:sqlite DatabaseSync no processo principal, banco :memory: descartado após consulta. Preload sandbox expõe somente query; IPC verifica origem e frame principal. Gerador usa identificadores cN/oN/rid internos, parâmetros posicionais e allowlist de operadores, sem SQL arbitrário. Até 200000 células e 2 milhões de caracteres de entrada, projeção 32, 16 filtros, 8 grupos/ordens, limite 1000 linhas e 1,5 milhão de caracteres de resultado. Booleanos são 0/1; número e texto não são convertidos automaticamente; agregados numéricos ignoram texto e NULL. Consulta executada sincronamente no main, não worker. Não conecta banco externo, não persiste ou executa scripts. Testes do gerador aprovados V8; testes nativos Node e Electron configurados e pendentes.

## Alpha.17
 tables.js: junção por índice de chaves compostas escalares (até 8), igualdade tipada, NULL não corresponde, modos inner/left/full. Prefixos A./B. preservam origem de coluna; linhagem por índice 1-based e null para lado ausente. Ordem estável A e B; limite 10000 linhas, 100 colunas, 3,5 milhões de caracteres aproximados de saída. Backup rip-data-backup/1 valida cópias de A/B, label e instante; exportação compacta, sem criptografia, sem histórico automático. Corrigido limite de JSON de tabela para 4 milhões de caracteres e importação de até 12MB; não altera limite CSV. Junção JS independente do SQLite; não SQL JOIN nativo, não persistência em banco, não linhagem universal.

## Alpha.18
ast.js usa Acorn 8.15.0 (MIT, https://github.com/acornjs/acorn) via IPC restrita ao frame principal local. Parse ES2024, modos script/module, 100000 caracteres. Inspeção iterativa limita 20000 nós e profundidade 256; lista declarações, imports e chamadas sem valores literais. Conversão aceita const simples em ordem e expressão final/export default, literais escalares, referência anterior, operações numéricas + - * / % > <, concatenação de dois textos, igualdade estrita e sinal de literal numérico. Não aceita coerções JS, short circuit, funções, propriedades, arrays, objetos, loops, efeitos, nem resultados não finitos. Produz DAG validado, mapa de origem e executa somente IR puro para prévia. Não executa fonte. Processamento síncrono e sem análise de escopo completa; não é descompilador ou conversão geral. Acorn é dependência de produção fixada; Core CI instala dependências sem scripts. Testes de árvore V8 aprovados; integração do parser, IPC, interface e empacotamento pendentes.

## Alpha.19
architecture.js: mapa virtual de até 60 fontes JS/MJS, total 500000 caracteres, 600 dependências. Parse ES module, imports, reexports e imports dinâmicos literais; caminhos relativos explícitos resolvidos apenas no conjunto recebido, sem filesystem, pacotes, extensão inferida, aliases ou CommonJS. Ciclos estáticos por alcançabilidade mútua; erros parciais identificados. Renomeação de const restrita ao subconjunto aceito pelo conversor AST; altera apenas posições de Identifier, bloqueia conflito, escapes e fonte fora do subconjunto, reanalisa e exige igualdade de nós, arestas e saídas, inclusive Object.is. Não executa JavaScript original. IPC restrita, confirmação e checkpoint antes da edição do código; fluxo não alterado. CSP permite mídia blob local, sem liberar rede; decodificação real não testada nesta rodada.

## Alpha.20
vault.js: política de até 40 credenciais, identificadores ASCII 64, valores até 4000 caracteres, confirmação de substituição, validação de cifras e roundtrip antes de persistir. vault-store.cjs grava JSON de cifras em userData/credentials/vault-v1.json via temporário exclusivo, fsync e rename; não é backup nem garantia de durabilidade contra perda de energia. safeStorage Electron no main: bloqueia indisponibilidade e backend Linux basic_text/unknown. IPC restrita ao frame principal local; preload expõe list/save/remove, sem leitura do valor. readSecret somente API interna main para futuros adaptadores. Identificadores/datas em claro; segredo digitado passa temporariamente pelo renderer e IPC, não há proteção contra comprometimento do processo, conta do SO ou memória. Não usar logs/exportação para chaves; não há sincronização, RBAC, rotação automática, OAuth, API REST, ou integração com fluxos. Instância única no aplicativo principal. Testes de política com criptografia simulada aprovados, disco e safeStorage Windows pendentes.

## Alpha.21
qa.js: suíte rip-regression/1 de 1–100 casos, identificadores únicos, mapas de escalares de entrada e saída, 1 milhão de caracteres. Executa cópias do DAG nos modos integral e sob demanda; igualdade estrita escalar (zero e zero negativo equivalentes), conjunto exato de saídas; erros nunca passam. Limite de relatório 1,5 milhão de caracteres, execução síncrona e sem efeitos externos. Documentação rip-structural-doc/1 sobre rascunho validado no schema: inventário por tipo, portas ausentes, estado estrutural, IDs N1..N200, Mermaid e Markdown. Não inclui conteúdo de constantes/código/células; ainda revela metadados. Não renderiza Mermaid nem comprova comportamento. Suítes e resultados explícitos exportáveis em claro; sem execução arbitrária, sem persistência automática. UI e smoke pendentes. Alpha.20 cofre confirmado em CI Windows, não auditoria independente.

## Alpha.22
benchmark.js: benchmark local dos executores, 1–500 pares, 0–20 aquecimentos, orçamento 100000 visitas estimadas e grafo até 1 milhão de caracteres. Alterna ordem, mede performance.now (tempo de parede incluindo validação), exclui aquecimento e falhas das latências, registra falhas e equivalência Object.is por saída. Mediana e p95 nearest-rank; cancelamento cooperativo a cada par, cede ao event loop a cada cinco pares. Não é worker nem limite de recursos do SO, não mede memória/CPU exclusiva, não compara n8n. Reporta última contagem de nós bem-sucedida; não exporta valores de saídas, mas mensagens de erro podem conter IDs. Teste de relógio real Node e UI pendentes.

## Alpha.23
jobs.js coordena um benchmark por vez com proprietário IPC, finalização única, prazo 100–30000 ms (padrão 15000), cancelamento e descarte de eventos atrasados. benchmark-worker.cjs executa somente o DAG puro prevalidado em worker_threads, sem eval ou código do usuário. Limites de heap V8 128 MB old/32 MB young e stack 4 MB não são limites de memória total do processo nem sandbox de segurança. Cancelamento e prazo encerram worker e descartam resultado parcial. Interface desktop usa IPC restrita ao frame local; fallback cooperativo apenas sem bridge. Smoke com logs de cada ação e watchdog de 180 segundos. Não se conhece causa do cancelamento externo das CI anteriores; diagnóstico não prova correção. Testes de controle simulados aprovados; Node real e Electron/empacotamento pendentes.
