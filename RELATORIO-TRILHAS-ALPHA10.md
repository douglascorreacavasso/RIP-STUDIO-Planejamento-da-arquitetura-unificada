# Trilhas de interface (laboratorio Alpha10)

Consulta somente leitura: HTML indexado, ID literal, eventos e implementacoes apoiados no AST. O painel Aula Viva tem acionamento explicito; a analise nao executa, edita ou testa o projeto. Eventos delegados, seletores dinamicos e resolucao ambigua podem produzir abstencao. O indicador nao valida CSS, temporizacao, estados dinamicos ou a experiencia visual.

Feedback explicito usa o grafo nativo com checkpoint, deduplicacao e peso limitado. A revisao e isolada por projeto e evidencia de fonte; alterar o callback invalida a revisao antiga. Nao ha treino automatico nem persistencia de codigo pelo grafo.

## Como reproduzir
- Instale as dependencias oficiais do repositorio em uma copia descartavel.
- Execute `node testes/trilha-evento.test.cjs` e `node testes/trilha-neural-sombra.test.cjs`.
- Opcionalmente, acrescente ao primeiro comando a pasta que contem os checkouts MYSITE-1.0 e ORIGAMI nas revisoes citadas.
- Consulta separada: `node scripts/trilha-consulta-local.cjs PASTA HTML ID`.

## Resultados observados no Windows
- Controles sinteticos: AST 8/8, expressao regular 4/8.
- Fontes reais: quatro caminhos e duas abstencoes em seis casos. Em MYSITE-1.0 `4928bf5f`, start51 aponta para `js/portal-v520.js:61` e sound51 se abstem. Em ORIGAMI `c6d26d7d`, undo, front e save apontam para `js/mesa_ui_v18.js`; tri se abstem.
- MLP de `src/core/neural.js` treinada apenas em bancada: 6 exemplos de treino, 2 de monitoramento, 6 de holdout sem cruzar familias. AST 6/6, Brier 0; MLP 4/6, Brier 0.31007. Sem pesos publicados ou promovidos. Para reconsiderar, sao necessarios controles revisados por humanos, projetos diversos e um holdout intacto.
- Regressao de base: neural 65/65, arena 7/7, core 24/24, guarded-change 53/53, retrieval 82/82 e grafo aprovados. Unity 49/50: falha da base local ja existia antes deste experimento. Sem homologacao GUI ou de instalador; Alpha7 instalada fica intacta.
