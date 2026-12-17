# Alpha.23 — worker e estabilidade

32 testes do coordenador aprovados em V8. Dois testes reais Node worker_threads e integração Electron configurados, ainda não executados. Um worker dedicado, não pool; cancelamento e timeout descartam parcial; limites de heap não são limite total de RAM. Somente DAG validado, não sandbox de código arbitrário. Alpha.22 Core aprovado, UI e instalador cancelados durante npm run test:ui; causa não identificada. Logs por ação e watchdog no smoke para diagnóstico. Último instalador confirmado https://github.com/douglascorreacavasso/RIP-STUDIO-Planejamento-da-arquitetura-unificada/actions/runs/49994958675/artifacts/17088616743. Preservados os cursos, experiências e código anterior. Rollback por revert.

## Correção complementar do smoke
Identificado ponto concreto de bloqueio: o segundo clique no exemplo solicita confirmação modal de substituição do fluxo. O teste responde somente à mensagem esperada, exige uma chamada e restaura confirm em finally. A aplicação mantém a confirmação. Causa provável dos cancelamentos anteriores, não comprovada até CI concluir. Core da revisão inicial Alpha.23 aprovado (50047128345), inclusive testes Node reais.
