# Manual de desenvolvimento e uso — alpha

1. Instale Node.js/npm compatíveis, clone o repositório em pasta separada e abra no VS Code. Execute npm install, npm test e npm start. Não há instalador homologado.
2. Tela inicial: escolha um dos quatro pilares. Use os atalhos laterais para navegar pelos estúdios e o catálogo para conferir o estado real.
3. Automação: abra Fluxo, clique Exemplo 2 × 3, execute e confira saída 6. Para criar, escolha tipos de nó, edite constantes JSON escalares e ligue portas a/b por seletores. O motor rejeita conexões inválidas. Não há nós de rede ou loops ainda.
4. Imagem: importe PNG/JPEG/WebP (15 MB), arraste uma região, selecione a célula para editar posição, dimensões, texto e cor; exporte HTML estático. A imagem original não é exportada. Não há reconhecimento automático.
5. Pasta: selecione uma pasta e consulte metadados (até 5.000 entradas antes dos filtros). Não há cópia de fonte nem execução. Exportar inventário revela nomes selecionados; mantenha o arquivo local se for sensível.
6. Navegador: abra chrome://extensions ou edge://extensions, ative modo desenvolvedor, carregue sem compactação a pasta src/integracoes/browser-extension, abra uma página autorizada, clique no ícone da extensão, selecione elemento ou pressione Esc para cancelar. Importe rip-web-cell.json no RIP. Funcionalidade ainda não testada em navegador real; não selecionar páginas sensíveis. Não captura valores de input ou código oculto.
7. Código: edite texto e exporte; não é interpretado nem sincronizado com blocos.
8. Modo Aula: procure um dos 56 programas, baixe roteiro inicial com links oficiais, siga em cópia de estudo no VS Code. Aulas individuais dependem de auditoria de cada versão.
9. Salvar/abrir projeto: JSON rip-project/1, preserva grafo, células e texto; imagem não incorporada. Observador é desligável, histórico apenas da sessão. Não existe sincronização remota.
10. Empacotamento: npm run dist na plataforma apropriada, depois validar instalação, reparo, atualização, remoção, ícone e assinatura. Não distribuir até homologação.

## Alpha.2 — operação nova
No editor Fluxo, adicione nós, mova pelo título, selecione Saída e depois a porta de destino. Use Lista acessível como alternativa. Exportar JS baixa código independente para executar em ambiente de desenvolvimento autorizado (node fluxo.js como script CommonJS retorna por module.exports; use require para inspecionar). Simulações aceitam [{"inputs":{"a":5},"expected":{"o":15}}] no exemplo 2×3; valores não alteram o projeto. Memória local é opt-in por sessão e guarda totais, com botão apagar. Não habilita captura externa nem treinamento. As instruções anteriores da versão alpha.1 sobre editor de lista permanecem como alternativa.

## Alpha.3
Fluxo: Executar sob demanda ignora ramos não selecionados por choose e nós sem saída; Comparar modos mostra resultados e nós pulados. Exportar JS ainda usa modo integral. Imagem: importe captura de fundo uniforme, clique Detectar regiões e confirme as propostas; revise geometria e texto manualmente. Pasta: veja contagens de linguagem/categoria (estimativas por extensão). Grafo de evidências: construir sobre fluxo válido e exportar JSON local; hipótese de equivalência não generaliza. Não houve teste de interface real.

## Alpha.4
Agenda e eventos: crie fluxo válido, abra Agenda, escolha ID, tipo, modo e intervalo/atraso; cadastre cópia. Ative agenda para ticks por segundo enquanto o aplicativo está aberto; pause, execute vencidas ou dispare eventos manuais. Fila não inicia automaticamente ao abrir. Guardar localmente é opcional e salva constantes em claro, portanto não inclua segredos. Restaurar pausa a agenda. Histórico guarda status e contagens, não valores. Aprendizado experimental: abra o painel, investigue fluxo, consulte contagens, salve ou exporte memória, restaure ou apague quando necessário. O motor não modifica o fluxo original nem prova equivalência geral.

## Alpha.6
Aulas → pesquise programa → Abrir curso (quando disponível) → escolha módulo → siga passos → faça exercício em cópia autorizada → responda quiz. Salve progresso no catálogo; restaure ou limpe quando desejar. Quiz não comprova execução do exercício. Para os demais programas há roteiro VS Code genérico.

## Alpha.7
Abra Dados, escolha separador, cole CSV ou importe CSV/TSV/JSON. Use coluna, filtro e valor, ordene ou mantenha só uma coluna; Restaurar importação recupera a tabela inicial. Exportar JSON preserva tipos; CSV protegido altera textos com possíveis fórmulas. Matemática usa a tabela atual, selecione coluna numérica e Calcular estatística; valores inválidos são contabilizados como ignorados. A tabela não é salva no projeto principal. O instalador candidato só deve ser obtido de artefato de CI aprovado, sem promessa de produção.

## Alpha.8
Depurador: crie fluxo válido, abra Depurador, indique IDs de breakpoints separados por vírgula e inicie. Passo executa nó; Continuar executa o atual e pausa antes do próximo breakpoint; Reiniciar restaura cópia da sessão. Alterações no fluxo não alteram sessão já criada. Fórmulas: informe expressão, variáveis JSON numéricas e casos com expected e tolerance opcional; Calcular ou Validar. Use ^ para potência. A comparação é numérica, não prova simbólica. O instalador Alpha.7 anterior passou em CI; Alpha.8 precisa da própria validação.

## Alpha.9
Vídeo e comparação → escolha quantidade de quadros → importe MP4/WebM/OGV local (decoder deve suportar). Ou carregue demonstração sintética, ou imagens A e B com mesma dimensão após escala. Compare dois quadros e revise mapa de calor; Analisar transições compara vizinhos; exporte PNG/JSON. Propor células usa contraste de fundo uniforme e confirmação; não identifica função. Limpar quadros libera referências em memória. Cancelamento interrompe após leitura atual. A comparação é pixel a pixel e sensível a deslocamento, iluminação e compressão. Sem áudio, OCR ou rastreamento de objeto.

## Alpha.10
Navegador: em Chrome/Edge, habilite modo desenvolvedor e carregue pasta src/integracoes/browser-extension. Em página autorizada, clique no ícone, clique nos elementos para selecionar/remover, Exportar seleção ou Ctrl+Enter; Escape cancela. Importe JSON no RIP, confira prévia e relatório; confirme adição de células. Captura antiga v1 aceita. Estilos limitados não equivalem a reconstrução responsiva. Pontos de restauração: crie nome e salve; exporte histórico ou guarde localmente com consentimento; Restaurar ponto cria backup do projeto ativo antes de substituir. Se limite atingido, exporte e exclua um ponto. Imagem de referência e estados de outras bancadas não são recuperados; não guardar segredos.

## Alpha.11
Importar n8n → carregue exemplo ou JSON autorizado sem segredos. Consulte relatório topológico; fluxos não suportados são apenas inspecionados. Se a conversão estiver disponível, Simular conversão n8n executa DAG puro. Abrir conversão no editor exige confirmação e cria checkpoint; se o histórico estiver cheio, a operação falha sem trocar o fluxo. Preserva células e código do projeto, substitui só fluxo/layout. Não importar dados privados; literais aceitos podem conter conteúdo sensível, e o original fica em memória até limpar. Não executa HTTP, webhooks ou código n8n.

## Alpha.12
Redes neurais · laboratório → Carregar dataset sintético XOR ou importar JSON com schema rip-neural-dataset/1, inputs, train e validation (linhas {x:[números],y:0 ou 1}). Defina ocultos, épocas, semente, taxa e Treinar rede. Compare baseline/final e histórico. Prever classe usa vetor JSON de tamanho correto. Continue treinamento ou exporte checkpoint; Restaurar pesos anteriores alterna modelo anterior/atual da sessão. Não há persistência automática; exporte antes de fechar. Importar dataset limpa o modelo após confirmação. Não use dados privados. O exemplo não mede generalização real.

## Alpha.13
Companion · hipóteses: Investigar exemplo sintético executa caso isolado de sete nós, sem tocar projeto. Investigar fluxo atual cria proposta e registro; se verificado, Aprovar e aplicar exige confirmação e checkpoint, e recalcula análise. Se projeto mudou, refaça investigação. Exporte memória/grafo, guarde ou restaure localmente; importados são evidência declarada, não nova execução. Relações organizadas por topologia, com proporções descritivas. Se atingir limites do histórico ou memória, exporte e exclua itens antes de aprovar. O sistema não usa LLM nem treinamento neural nessa etapa.

## Alpha.14
Modo Aula: 10 cursos iniciais, 50 unidades; filtre cursos disponíveis ou pendentes, pesquise e abra cada módulo. Novos cursos: OCROTA, VOTRA, Studio Games, Arquiteto Infinity e CAIN Autotelic. As unidades indicam fonte documental; não representam execução dos programas de origem. Exporte/importar progresso JSON valida os IDs e hashes conhecidos; importação substitui progresso em memória após confirmação. Salve localmente ou exporte antes de fechar. Os cursos anteriores e progresso compatível são preservados.

## Alpha.15
Subfluxos e lotes → crie contrato a partir do fluxo válido, revise portas, tipos de saída e nome. Exporte/importar contrato JSON (pode conter constantes privadas). Execute uma vez com objeto JSON ou mapeie entradas a colunas da Mesa de Dados, usando coerce true/false. Escolha integral/sob demanda e política de erro. Demonstração usa 2,4,6 e multiplica por 3, resultando 6,12,18. Exporte relatório ou transfira resultado à Mesa de Dados após confirmação; exporte a tabela anterior antes de substituí-la. Não há execução assíncrona nem histórico de lote automático.

## Alpha.16
SQLite local → Consulte tabela atual com JSON select (op column/count/sum/avg/min/max, column, as), where (column, op eq/ne/gt/gte/lt/lte/contains/isNull/notNull, value quando aplicável), groupBy (nomes das colunas), orderBy (as,direction asc/desc), limit 1–1000. Demonstração soma valores numéricos por grupo. CSV contém texto; use JSON com números para somar, não há conversão automática. Resultado mostra SQL gerado e truncamento; exporte ou transfira após confirmação. Não há acesso a arquivo .db, SQL livre, credenciais ou servidor.

## Alpha.17
Junções e backup: A é tabela atual, B é auxiliar importada por CSV/JSON. Configure mode inner/left/full e keys [{left:'colunaA',right:'colunaB'}] em JSON válido (aspas duplas). Execute e confira preview, métricas e índices. Demonstração isolada não substitui tabela. Exporte resultado com linhagem; para enviar uma junção real aos Dados, confirme e garanta que A não mudou. Exportar backup gera JSON com A/B; Restaurar backup substitui ambas após confirmação. Guarde backup anterior antes de restaurar. Arquivo em claro: não use dados secretos.

## Alpha.18
AST · JavaScript → importe JS/MJS/CJS ou copie código do projeto, selecione Script ou Módulo. Analisar sintaxe AST mostra estrutura; Converter AST em fluxo gera DAG apenas para o subconjunto puro. Exemplo const a=2; const b=3; a*b; retorna 6. Revise mapa de origem e saída; Aplicar fluxo convertido exige confirmação e checkpoint. Não altera arquivo original. Relatórios podem conter nomes e constantes; exportação explícita. TypeScript/JSX, funções e código arbitrário não são convertidos. Limite de 100 mil caracteres.

## Alpha.19
Arquitetura e refatoração: demonstre mapa ou selecione pasta autorizada de JS/MJS. Confirme leitura local; confira arquivos, dependências resolvidas, ausentes, externas e ciclos. Nomes e especificadores podem ser privados; exporte somente quando autorizado. Para renomear, use código escalar do projeto ou exemplo, informe identificador anterior/novo, verifique proposta e revise saída. Aplicar código refatorado cria checkpoint antes de substituir código do projeto, não arquivo original nem fluxo. Se código atual divergir, reanalise. Não suporta refatoração geral, classes, escopos complexos ou TS.

## Alpha.20
Cofre de credenciais → informe identificador sem informação secreta e valor no campo senha. Salvar não substitui identificador existente; use Substituir credencial com confirmação. Atualizar lista mostra apenas nomes/datas e disponibilidade; Excluir remove registro após confirmação. Se criptografia segura indisponível, não grave. Sem função de revelar ou exportar; mantenha suas chaves originais em armazenamento seguro independente. A exclusão não garante apagamento físico do disco; dados podem permanecer após desinstalação. Não há consumo por conectores nesta versão. Não use credenciais reais antes da validação.

## Alpha.21
Regressão de fluxos: edite ou importe suíte rip-regression/1 com name e cases [{id,inputs,expected}]. Use IDs de constantes nas entradas e IDs de saídas nas expectativas. Execute sobre fluxo atual; ambos os modos devem passar, e erros aparecem separadamente. Exemplo 2×3 passa nos dois casos da suíte de exemplo. Exporte suíte e relatório após revisar conteúdo. Documentação automática: abra com o projeto atual para ver inventário e diagrama em fonte Mermaid; exporte Markdown, Mermaid ou JSON. O relatório não inclui valores/código, mas revela estrutura. Não representa manual funcional completo.

## Alpha.22
Desempenho e carga: escolha repetições e aquecimento, meça fluxo atual ou exemplo isolado com nós não utilizados. Compare tempos de parede, quantidade de nós e equivalência. Cancelar interrompe entre pares; não cancela uma execução individual. Exporte JSON após conferir eventuais mensagens de erro. Tempos dependem do computador e não representam perfil de CPU ou memória. Use os resultados como evidências experimentais locais, não prova de superioridade.

## Alpha.23
Desempenho e carga: desktop executa benchmark em worker dedicado; prazo padrão 15 segundos. Cancelar benchmark encerra a tarefa; resultados incompletos não são exportados. Se prazo expirar, reduza repetições. O relatório concluído identifica worker-thread; ambiente sem bridge usa execução cooperativa. Não execute código arbitrário nem confunda com isolamento de segurança.

## Alpha.25
Vídeo e comparação → importe vídeo local ou demonstração. Rastrear regiões usa o limiar selecionado e associa caixas consecutivas por distância, cor e tamanho. Veja IDs desenhados nos quadros e eventos hipotéticos; oclusão e ambiguidades podem gerar novos IDs. Exporte JSON mediante confirmação. Não identifica objetos ou ações reais.

## Alpha.26
Memória documental · busca: adicione texto ou TXT/MD autorizado, pesquise e confira fonte, intervalo de caracteres e similaridade. Até 40 documentos, 40 mil caracteres por documento e 240 mil no total. Exporte/restaure JSON manualmente. Arquivos e exportações ficam em claro; não use segredos. Similaridade lexical não verifica fatos. Não há resposta gerativa nem leitura de PDF.

## Alpha.27
IA local · Ollama: instale Ollama separadamente, mantenha serviço em 127.0.0.1:11434 e baixe um modelo local compatível. Liste modelos, selecione e escreva pergunta. Opcionalmente recupere trechos da memória, revise o JSON e confirme o envio. Resposta não é verificada; referências desconhecidas aparecem separadamente. Não envie segredos, pois RIP não controla a configuração do servidor Ollama nem garante ausência de encaminhamento externo. Prazo HTTP de 120 s por chamada, sem download automático nem ferramentas.

## Alpha.28
RAG neural: carregue documentos em Memória documental, liste modelos, escolha embedding e chat separados, autorize indexação, busque e confira trechos, autorize resposta. Máximo 64 trechos. Monaco: abra fontes locais, edite e alterne até 12 abas; Salvar cópia baixa arquivo novo, não sobrescreve original. Copiar aba para projeto cria checkpoint. Abas só em sessão. Para teste real no Windows, instale Node 22 e Ollama; `ollama pull qwen2.5:0.5b`, `ollama pull nomic-embed-text`, `node testes/ollama-live.cjs qwen2.5:0.5b nomic-embed-text:latest`. Use serviço dedicado sem outras consultas. O relatório `ollama-live-evidencias.json` distingue falhas de sucesso; descarregamento via /api/ps não instrumenta scheduler interno.


## 0.2.0-alpha.1 — Modo Aula completo e grafo de conhecimento

O Modo Aula contém 56 projetos e 25 unidades por projeto. Pesquise o projeto, abra o curso completo e use o botão Exportar plano VS Code para obter um roteiro detalhado com objetivos, passos, exercício e verificação. O curso é material de estudo: ele não executa o repositório de origem automaticamente.

O botão Grafo de aprendizado abre o grafo local habilitado por padrão. A abertura de aulas, respostas de quiz, exercícios, perguntas e operações no editor podem criar relações entre projeto, curso, aula, tema, arquivo e evidência. Exporte o JSON para preservar uma cópia; importar substitui o grafo após validação. O grafo registra metadados, não código nem segredos.

Os cursos específicos são detalhados, mas a auditoria de cada tela, botão, comando e exercício ainda precisa ser feita no projeto de origem. Monaco permite editar cópias e criar checkpoints; não substitui o VS Code, não executa código arbitrário e não oferece LSP/DAP/terminal/Git nesta rodada.
