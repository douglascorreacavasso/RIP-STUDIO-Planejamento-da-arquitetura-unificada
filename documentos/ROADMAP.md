# Plano de execução e equivalência

Prioridade P0: núcleo compartilhado e contratos, segurança e preservação de dados. P1: quatro pilares, catálogo oficial, execução e testes. P2: paridade e expansão. P3: otimização demonstrada.

| Marco | Entrega | Aceitação |
|---|---|---|
| A0 | Núcleo e inventário alpha | testes puros, catálogo, sem alterar RIP original |
| A1 | Editor gráfico real, tipos e persistência | teste de roundtrip, recuperação e E2E |
| A2 | Paridade de automação | inventário n8n por versão/nó, credenciais, gatilhos, erro, retry, fila, histórico; golden fixtures |
| A3 | Editor profissional | Monaco/LSP/DAP, integração Git, sandbox de código e AST |
| A4 | Clonagem | OCR, layout, estilos, importação fonte autorizada, seletor multi-elemento, diffs e exportação |
| A5 | Academia | 56 cursos específicos, teste de instruções por commit, novos projetos por sincronização |
| A6 | Assistente | grafo persistente, evidência, agentes, hipóteses, sandbox, consentimento, rollback |
| A7 | IA e ML | dataset versionado, métricas, validação holdout, treinamento com orçamento |
| A8 | Ecossistema | contratos HIP/MRC/CIS/OTA/OCROTA/VOTRA/NERAEL e testes de integração |
| A9 | Distribuição | build nativo, instalação/reparo/rollback, ícones e capturas reais |
| A10 | Homologação | comparação funcional, segurança, desempenho, regressão e documentação |

Não declarar superioridade antes de benchmark reproduzível. Paridade inicial inclui gatilhos manuais/agendados/webhooks, controle, expressões, transformação, conectores, credenciais, subfluxos, execuções, recuperação, projetos, permissões, IA/RAG, importação/exportação e extensões. O catálogo atual não enumera ainda todos os nós/versões do n8n; isso é requisito de A2. Referências adicionais: Scratch/Blockly, VS Code/Monaco, Cursor/Cline, Node-RED, Activepieces, Langflow/Flowise, Temporal, App Inventor, FlutterFlow, Penpot, DevTools, Playwright, Storybook, Jupyter e TensorBoard. A incorporação efetiva depende de auditoria de licença e testes.

## Progresso alpha.2
A1 parcial: editor DOM/SVG e layout; faltam E2E, recuperação automática, tipos compostos e acessibilidade auditada. A2 parcial: mais operações escalares, faltam gatilhos, execução persistente e conectores. A3 parcial: exportação JS unidirecional; faltam Monaco/LSP/DAP. A6 parcial: simulações e registro opcional de totais; faltam grafo, agentes e aprendizado. Demais marcos continuam pendentes.
