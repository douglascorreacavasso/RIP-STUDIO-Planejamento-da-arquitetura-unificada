## Clones: continuar até terminar (21/12/2026)

- Botão "Abrir pasta" sempre abre a VERSÃO CLONADA (CIS, BAIXAR VIDEOS, cópia do jogo com o mod); originais aparecem só como referência.
- Cada caso explica em texto simples o que o RIP fez.
- "Continuar até terminar": o RIP executa sozinho os passos que faltam (testes, instaladores, compilar o mod, criar a cópia do jogo em Documentos\RIP\Clones, instalar BepInEx 5.4.23.3 conferido por SHA-256 e o mod na cópia, abrir o jogo e conferir no registro).
- "Subir no GitHub?" virou decisão Sim/Não (Sim roda git push; Não conta como resolvido).
- Botões no padrão visual do painel (accent / link7 com ícone).

## Histórico dos clones passo a passo (21/12/2026)

- Histórico mostra HTTrack→CIS, Video Hunter→BAIXAR VIDEOS e Dungeon Tycoon→mod com cada passo conferido no disco (clonado, analisado, acrescentado, testado, aprovado, GitHub sim/não, instalador).
- Botão "Abrir pasta" em cada passo e em cada pasta final; o RIP só abre pastas que ele mesmo listou.
- Atividade recente: clicar no caso abre o passo a passo dele; botão 📂 abre direto a pasta final.
- Botões "Gerar instalador" (BAIXAR VIDEOS e CIS) e "Compilar mod" rodam os scripts dos próprios projetos e mostram o log.
- Teste: testes/casos.test.cjs.

## 0.2.0-alpha.3 — 20/12/2026 · integração da versão completa
- Junta o main (Academia com 56 cursos, currículo detalhado, grafo de aprendizado persistente) com a rodada de clonador, GitHub, ficha de observação, melhorias e telas do protótipo do documento. O branch anterior referenciava src/core/curriculum.js e src/core/learning-graph.js sem tê-los: a interface abria vazia.
- Corrige a quebra na carga do app.js (#nav sem botão) e a Tela 01 que apagava o RIP Companion (todo show() seguinte quebrava em #observe).
- Inclui no app.html os módulos core/observacao.js e core/melhorias.js: Nova observação (Tela 02) e Melhorias abriam em branco.
- Perguntas (Tela 06) e Modo instrução (Tela 14) usam ids próprios (perguntas/ajuda); o Companion de hipóteses e a Documentação automática voltam a abrir. F1 abre o Modo instrução.
- Trilho lateral com Melhorias, Clonador, GitHub e Ferramentas (tela com todas as bancadas da versão completa e os 14 estúdios do catálogo); Ctrl+N abre Nova observação.
- Acessibilidade (inventário 19/12): tema claro/escuro, texto maior/menor (Ctrl+ / Ctrl−) salvos localmente, foco visível no teclado.
- Nome conforme inventário 19/12: "RIP — Réplica de Imagem de Programas".
- Testes que eram citados mas não existiam: testes/observacao.test.js (27) e testes/deepclone.test.js (21). npm test: 36 suítes.
- electron.zip fora do git (136 MB passaria do limite do GitHub).
- Clonador dentro do programa: rip:clone-scan percorria a pasta num array descartável e sempre respondia "Nenhum arquivo"; corrigido e conferido no Dungeon Tycoon (847 arquivos, Unity Mono 95%).
- Botões assíncronos mostram o erro na barra de status (antes o erro sumia). Guardas de origem do IPC aceitam a URL com #tela.
- Ícone oficial 08·RIP no cabeçalho (o logo largo ficava espremido); trilho volta ao padrão ao sair do Modo instrução; ABRIR-RIP.bat abre a versão da pasta.

## 0.2.0-alpha.2 — 20/12/2026
- Clonador de código (mimetismo): análise de pasta/executável com detecção de plataforma (Unity Mono/IL2CPP, Electron, Node.js, Python, .NET, Java), extração de identificadores e textos de assemblies .NET (heaps #Strings e #US), rastreio de instalação e geração automática de Modo Aula (BepInEx/Harmony, dnSpy, AssetRipper, asar, VS Code).
- Aba GitHub: conexão (git/gh do sistema), listagem, clone, pull, status/histórico, commit+push, publicação em branch nova e criação de repositório; cada comando é planejado, exibido e executado sem shell (execFile).
- Novos módulos core/cloner.js e core/github.js com testes dedicados (testes/cloner.test.js, testes/github.test.js); IPC rip:clone-* e rip:github-* com guarda de origem, e exposições RIPLocalCloner/RIPLocalGitHub no preload.
- Barreiras mantidas: nada é executado automaticamente, nenhuma credencial é armazenada pelo aplicativo e a rodada não declara homologação visual.

## 0.2.0-alpha.1 — 20/12/2026
- Modo Aula ampliado de 10 para 56 cursos detalhados, com 25 unidades por projeto e 1.400 unidades totais; cursos anteriores preservados e atualizados.
- Grafo persistente rip-learning-graph/1, ativo por padrão, conectado à abertura de aulas, quizzes, exercícios, perguntas, arquivos e checkpoints do editor.
- Testes adicionados para currículo completo e roundtrip/validação do grafo.
- Mantidas as barreiras: nenhum código importado é executado automaticamente e a rodada não declara homologação prática por projeto.

# Changelog

## 0.1.27-alpha.28 — 17/12/2026
- RAG com embeddings Ollama, Monaco ESM local e múltiplas abas. 46 testes V8 aprovados; 2 testes HTTP adicionais e smoke configurados. Alpha.27 revisão aprovada nas três CI.


## 0.1.26-alpha.27 — 17/12/2026
- Integração Ollama loopback, RAG com revisão de contexto e referências. 60 testes de contrato V8 aprovados; 3 testes HTTP e smoke simulando modelo configurados. Alpha.26 CI aprovada.


## 0.1.25-alpha.26 — 17/12/2026
- Memória documental e recuperação TF-IDF/cosseno com proveniência. 82 testes V8 aprovados. Alpha.25 CI aprovada, inclusive vídeo real WebM; Alpha.26 pendente.


## 0.1.24-alpha.25 — 17/12/2026
- Associação de regiões em vídeo, visualização de trajetórias e fixture WebM VP8 para teste real de mídia. 56 testes V8 aprovados; smoke de mídia pendente.


## 0.1.23-alpha.24 — 17/12/2026
- Ciclo protegido Companion + regressão + documentação + checkpoint; 53 testes V8 aprovados.
- Alpha.23 corrigida aprovada nas três CI; Alpha.24 pendente.


## 0.1.22-alpha.23 — 17/12/2026
- Worker dedicado de benchmark, prazo, cancelamento, limites V8 e diagnóstico do smoke. Corrigida confirmação modal sem resposta no segundo carregamento do exemplo.
- 32 testes de controle aprovados; dois testes Node reais configurados. Alpha.22 Core aprovado, Windows cancelado durante smoke.


## 0.1.21-alpha.22 — 17/12/2026
- Benchmark dos dois motores, carga limitada e cancelamento cooperativo; 78 testes V8 aprovados. Teste de relógio real Node configurado. Alpha.21 Core aprovado, Windows cancelado; Alpha.22 pendente.


## 0.1.20-alpha.21 — 17/12/2026
- Suítes portáteis de regressão em dois modos e documentação estrutural Markdown/Mermaid/JSON.
- 101 testes V8 aprovados. Alpha.20 CI aprovada, Alpha.21 pendente. Preservado registro Marketron da revisão intermediária.


## 0.1.19-alpha.20 — 17/12/2026
- Cofre de credenciais local com safeStorage e gravação por arquivo temporário; sem leitura de segredo pelo renderer.
- 20 testes de política aprovados, 4 testes de disco e smoke OS configurados. Alpha.19 CI aprovada; Alpha.20 pendente.


## 0.1.18-alpha.19 — 17/12/2026
- Mapa de dependências ES modules, ciclos estáticos, renomeação supervisionada de const com igualdade de IR; correção CSP para vídeo blob local.
- 80 testes V8 de fixtures e validação aprovados; 10 testes Acorn adicionais configurados. Alpha.18 CI aprovada; Alpha.19 pendente.


## 0.1.17-alpha.18 — 17/12/2026
- Análise AST com Acorn e conversão de expressões escalares em DAG; checkpoint e mapa de origem.
- 104 testes de árvores sintéticas aprovados; 10 testes Acorn configurados. Alpha.17 CI aprovada; Alpha.18 pendente.


## 0.1.16-alpha.17 — 16/12/2026
- Junções inner/left/full, chaves compostas, linhagem por linha e backup de duas tabelas. Ajuste de limite JSON e exportação compacta.
- 103 testes V8 aprovados; Alpha.16 Core/Electron aprovados; instalador completed/success. Alpha.17 pendente.


## 0.1.15-alpha.16 — 16/12/2026
- SQLite temporário com consulta estruturada e bridge restrita; 16 testes do gerador aprovados, 8 testes de SQLite real e smoke configurados.
- Alpha.15 aprovada em CI; Alpha.16 pendente.


## 0.1.14-alpha.15 — 16/12/2026
- Contratos reutilizáveis tipados, execução individual e lotes da Mesa de Dados, política de erros.
- 132 novos testes V8. Alpha.14 aprovada em CI; Alpha.15 pendente.


## 0.1.13-alpha.14 — 16/12/2026
- Academia: mais cinco cursos documentais, total dez cursos e 50 unidades; filtro e progresso portátil.
- 62 novos testes V8; Alpha.13 aprovada em CI, Alpha.14 pendente.


## 0.1.12-alpha.13 — 16/12/2026
- Companion: poda estrutural comparada, memória de experimentos, grafo tipado, confirmação e checkpoint.
- 128 testes V8. Alpha.12 aprovada em CI; Alpha.13 pendente.


## 0.1.11-alpha.12 — 16/12/2026
- Laboratório MLP real: dataset, treino SGD, métricas, inferência e checkpoints.
- 65 testes V8. Alpha.11 Core e Electron aprovados; instalador ainda em execução na consulta.


## 0.1.10-alpha.11 — 16/12/2026
- Importação estrutural n8n e conversão restrita de atribuições escalares fixas, prévia e checkpoint.
- 125 testes V8. Alpha.10 aprovada em CI; Alpha.11 pendente.


## 0.1.9-alpha.10 — 16/12/2026
- Seleção web múltipla com metadados restritos e prévia; checkpoints de projeto com proteção antes da restauração.
- 31 testes funcionais V8. Alpha.9 aprovada em CI; Alpha.10 pendente.


## 0.1.8-alpha.9 — 16/12/2026
- Mesa vídeo e comparação: amostragem local, diferença RGBA, mapa de calor, transições, exportação e propostas de células.
- 200 novos testes V8. Alpha.8 aprovada em Core, Electron e instalador CI; Alpha.9 aguarda CI.


## 0.1.7-alpha.8 — 16/12/2026
- Depurador integral com passos e breakpoints, avaliação segura de fórmulas, casos com tolerância.
- 369 novos testes V8; Alpha.7 aprovada em Core, Electron e instalação Windows CI. Alpha.8 aguarda CI.


## 0.1.6-alpha.7 — 16/12/2026
- Mesas Dados e Matemática: CSV/JSON, filtro, ordenação, projeção, estatística e exportação protegida.
- 217 novos testes isolados; smoke estendido e workflow de instalador Windows candidato. CI atual pendente.


## 0.1.5-alpha.6 — 16/12/2026
- Academia com cinco cursos iniciais, 25 aulas, exercícios, quizzes e progresso por revisão. CI Windows de smoke acrescentada, execução ainda não confirmada.


## 0.1.4-alpha.5 — 15/12/2026
- Biblioteca de componentes versionados, inserção sem colisão, análise estática de manifesto e índice textual de fonte.
- 1858 testes em V8, 182 novos. UI e instaladores pendentes.


## 0.1.3-alpha.4 — 15/12/2026
- Agenda local explícita, eventos, snapshots, varredura experimental e memória de topologias.
- 1676 testes em V8, 262 novos. UI e instaladores pendentes.


## 0.1.2-alpha.3 — 15/12/2026
- Modo sob demanda e comparação de modos, detecção RGBA, mesclagem de células, inventário categorizado, grafo de evidências.
- 1414 testes no V8 (342 novos); imagens sintéticas, sem E2E.


## 0.1.1-alpha.2 — 15/12/2026
- Editor gráfico experimental, layout persistente, 14 novos tipos escalares, exportação JS, cenários e memória opcional.
- 24 testes anteriores e 1048 novos executados em V8; UI/CI/instaladores ainda não verificados.


## 0.1.0-alpha.1 — 15/12/2026
- Fundação desktop local e quatro pilares, 25 estúdios catalogados.
- Núcleo DAG de sete tipos de nó, validação, células, exportação HTML, inventário, seletor web experimental, editor textual, catálogo de 56 programas.
- 24 testes isolados aprovados. Interface, extensão e instaladores não homologados.
- Identidade visual própria, documentação, receita de empacotamento; RIP anterior preservado.

- Revisão Alpha.27: corrigido retorno não clonável do smoke, cancelamento de consulta local e validações adicionais. Seis testes V8 passaram; dois HTTP configurados. Core inicial aprovado, Windows inicial falhou, nova CI pendente.
