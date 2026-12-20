# RIP Studio — 0.2.0-alpha.1

**Autor: Douglas Corrêa Cavasso.** Aplicação desktop local em desenvolvimento, separada do [RIP original](https://github.com/douglascorreacavasso/RIP---replica-imagem-programas), que permanece intacto. Não é uma versão homologada. Esta rodada acrescenta a academia completa e o grafo local, mas a auditoria prática de cada projeto e o smoke visual continuam obrigatórios.

## 0.2.0-alpha.1 — academia completa e grafo local

- O Modo Aula agora materializa 56 cursos, com 25 unidades detalhadas por projeto (1.400 aulas), incluindo PLAYER, Marketron, CAIN_Lab, RIP, New-API e os demais itens do catálogo.
- Os dez cursos anteriores foram preservados e estendidos com etapas de atualização, VS Code, testes, segurança, empacotamento e desafio final.
- O grafo rip-learning-graph/1 fica habilitado por padrão e registra localmente relações entre projeto, curso, aula, tema, arquivo, pergunta e evidência. Ele não executa código importado, não coleta fora do aplicativo e não guarda o conteúdo do código.
- O editor Monaco continua restrito a edição, cópia, checkpoint e exportação; execução arbitrária, LSP/DAP, terminal e Git permanecem explicitamente fora desta rodada.

## Executar como desenvolvedor

Pré-requisitos: Node.js compatível com Electron, npm e acesso à internet para instalar dependências. Em pasta de trabalho autorizada:

```sh
npm install
npm test
npm start
```

Para gerar candidato de instalação na plataforma correspondente: `npm run dist`. A Alpha.16 possui candidato Windows aprovado em CI; a Alpha.17 aguarda seus próprios testes. Não executar código importado automaticamente. A extensão Chrome/Edge é experimental e deve ser carregada localmente conforme o manual.

## Clonador de código e GitHub (alpha.2)

- **Clonador de código**: na tela inicial, cartão "05 · Clonador de código". Analisa uma pasta selecionada (ou um caminho no disco, via processo principal), detecta a plataforma (Unity Mono/IL2CPP, Electron, Node.js, Python, .NET, Java), rastreia a instalação a partir do executável, extrai identificadores e textos de assemblies .NET e gera um Modo Aula com os caminhos de edição (BepInEx/Harmony, dnSpy, AssetRipper, asar, VS Code). Não executa nem altera o programa original.
- **Aba GitHub**: cartão "06 · GitHub". Conexão, listagem, clone, atualização (pull), status/histórico, commit+push, publicação em branch nova e criação de repositório usando o `git` (e opcionalmente `gh`) do sistema com as credenciais do usuário. Nenhuma credencial é guardada no aplicativo; os comandos são exibidos antes da execução e rodam sem shell.

## Documentação
- [Arquitetura detalhada](documentos/ARQUITETURA.md)
- [Manual](documentos/MANUAL.md)
- [Catálogo de células](documentos/CELULAS.md)
- [Roadmap e paridade](documentos/ROADMAP.md)
- [Evidências](documentos/evidencias-core.json)
- [Academia: índice dos 56 programas](tutoriais/catalogo.json)
- [Protocolo universal](https://github.com/douglascorreacavasso/DOCUMENTA-O-BASE/blob/main/PROTOCOLO.md) e [PTSA](https://github.com/douglascorreacavasso/DOCUMENTA-O-BASE/blob/main/PTSA_PROTOCOLO_V1.0.md).

## English
Local desktop development alpha. The pure workflow core has isolated JavaScript tests. Windows Electron and installer smoke passed on Alpha.15; browser extension, production distribution, full automation parity and complete program-specific courses remain pending.

Licença do projeto: aguarda decisão do autor; dependências mantêm suas licenças. Não há autorização implícita de reutilização de software de terceiros.

## Incremento alpha.2
Editor gráfico experimental com ligações, arraste e layout salvo; 21 tipos escalares; exportação JS de DAG, simulação de cenários e memória opcional de totais. Veja [registro da rodada](documentos/RODADA-ALPHA2.md). Não executa código arbitrário, não há paridade n8n nem build homologado.

## Alpha.3
Modo sob demanda opcional, comparação de execução, grafo tipado de evidências, detecção de regiões contrastantes, classificação de pasta. Leia [rodada](documentos/RODADA-ALPHA3.md). Sem homologação de UI.

## Alpha.4
Agenda local, eventos manuais, fila serializável, memória experimental de topologias e contadores. [Relatório](documentos/RODADA-ALPHA4.md). Não é serviço externo nem aprendizado neural.

## Alpha.6 — Academia
Cursos iniciais de ORIGAMI, NexSQL, MRC, CIS e ORFEU, com 25 unidades e quizzes. Os 56 programas seguem catalogados. Veja [rodada alpha.6](documentos/RODADA-ALPHA6.md). Não equivale a homologação de cursos completos.

## Alpha.14
10 cursos introdutórios e 50 unidades. [Base ativa](tutoriais/cursos-alpha14.json), [rodada](documentos/RODADA-ALPHA14.md). [Candidato Windows Alpha.13](https://github.com/douglascorreacavasso/RIP-STUDIO-Planejamento-da-arquitetura-unificada/actions/runs/49927393749/artifacts/17059181110). Não é versão estável.

## Alpha.15
Contratos rip-subflow/1 e execução em lote de tabelas. [Relatório](documentos/RODADA-ALPHA15.md). [Candidato Windows Alpha.14](https://github.com/douglascorreacavasso/RIP-STUDIO-Planejamento-da-arquitetura-unificada/actions/runs/49935693211/artifacts/17061983160).

## Alpha.16
SQLite temporário sobre tabelas locais; consulta JSON validada, sem SQL livre. [Relatório](documentos/RODADA-ALPHA16.md). [Candidato Windows Alpha.15](https://github.com/douglascorreacavasso/RIP-STUDIO-Planejamento-da-arquitetura-unificada/actions/runs/49939444572/artifacts/17064558445).

## Alpha.17
Junções locais em JavaScript e backup das duas tabelas, com linhagem por linha. [Relatório](documentos/RODADA-ALPHA17.md).

## Alpha.18
Análise JavaScript ES2024 com Acorn 8.15.0 (MIT) e conversão de subconjunto escalar puro. Requer npm install. [Relatório](documentos/RODADA-ALPHA18.md). [Candidato Windows Alpha.17 aprovado]( https://github.com/douglascorreacavasso/RIP-STUDIO-Planejamento-da-arquitetura-unificada/actions/runs/49943289119/artifacts/17066043202).

## Alpha.19
Mapa de módulos ES e refatoração restrita a const de fluxo escalar. [Relatório](documentos/RODADA-ALPHA19.md). [Candidato Windows Alpha.18 aprovado](https://github.com/douglascorreacavasso/RIP-STUDIO-Planejamento-da-arquitetura-unificada/actions/runs/49979655890/artifacts/17081883097).

## Alpha.20
Cofre local experimental com criptografia do sistema, sem exportar credenciais ou disponibilizar valores ao renderer. [Relatório](documentos/RODADA-ALPHA20.md). [Candidato Windows Alpha.19 aprovado](https://github.com/douglascorreacavasso/RIP-STUDIO-Planejamento-da-arquitetura-unificada/actions/runs/49993984019/artifacts/17087039706).

## Alpha.21
Regressão de fluxos com expectativas explícitas e documentação estrutural sem valores. [Relatório](documentos/RODADA-ALPHA21.md). [Candidato Windows Alpha.20 aprovado](https://github.com/douglascorreacavasso/RIP-STUDIO-Planejamento-da-arquitetura-unificada/actions/runs/49994958675/artifacts/17088616743).

## Alpha.22
Benchmark local de fluxo, tempo de parede e equivalência. [Relatório](documentos/RODADA-ALPHA22.md). [Candidato Windows Alpha.20 aprovado](https://github.com/douglascorreacavasso/RIP-STUDIO-Planejamento-da-arquitetura-unificada/actions/runs/49994958675/artifacts/17088616743). Alpha.21 Core aprovado, rotinas Windows canceladas; Alpha.22 pendente.

## Alpha.23
Worker de benchmark com prazo e cancelamento. [Relatório](documentos/RODADA-ALPHA23.md). [Último candidato aprovado Alpha.20](https://github.com/douglascorreacavasso/RIP-STUDIO-Planejamento-da-arquitetura-unificada/actions/runs/49994958675/artifacts/17088616743). Windows Alpha.21 e Alpha.22 cancelado durante smoke; Alpha.23 pendente.

## Alpha.25
Rastreamento experimental de regiões de vídeo e teste real WebM configurado. [Relatório](documentos/RODADA-ALPHA25.md). [Candidato Windows Alpha.24 aprovado](https://github.com/douglascorreacavasso/RIP-STUDIO-Planejamento-da-arquitetura-unificada/actions/runs/50048605063/artifacts/17112504713).

## Alpha.26
Memória documental e recuperação lexical com trechos rastreáveis, preparação para RAG. [Relatório](documentos/RODADA-ALPHA26.md). [Candidato Windows Alpha.25 aprovado](https://github.com/douglascorreacavasso/RIP-STUDIO-Planejamento-da-arquitetura-unificada/actions/runs/50053873861/artifacts/17116775951).

## Alpha.27
Ollama local e recuperação documental com revisão explícita de contexto. [Relatório](documentos/RODADA-ALPHA27.md). [Candidato Windows Alpha.26 aprovado](https://github.com/douglascorreacavasso/RIP-STUDIO-Planejamento-da-arquitetura-unificada/actions/runs/50090019902/artifacts/17133863233).

### Revisão Alpha.27
Cancelamento de consulta Ollama via IPC/HTTP; não garante parada do servidor. Core inicial aprovado; teste gráfico inicial falhou, revisão pendente. Último instalador aprovado Alpha.26.

## Alpha.28
RAG neural e Monaco. [Relatório](documentos/RODADA-ALPHA28.md). [Candidato Windows Alpha.27 aprovado](https://github.com/douglascorreacavasso/RIP-STUDIO-Planejamento-da-arquitetura-unificada/actions/runs/50114960334/artifacts/17144424822). `npm run test:ollama:live` executa teste de modelos reais somente com Ollama local já instalado.
