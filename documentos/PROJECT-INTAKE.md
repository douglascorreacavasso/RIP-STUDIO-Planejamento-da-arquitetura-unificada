# Registro local de projetos (candidato)
O histórico mantém os três casos anteriores e aceita recibo JSON por escolha explícita do operador; a pasta de projeto é escolhida separadamente.

Contrato `rip.project-receipt.v1`: schema, id estável único, objective, status (queued ou external-verified), provenance, evidence. Root é atribuído pelo seletor de diretório. O registro fica no userData quando o aplicativo atualizado é usado pelo operador. Recibo externo não comprova execução RIP e nunca habilita os comandos dos três clones antigos. Não há autoexecução nem envio de arquivos.

Teste: `node testes/project-intake.cjs <diretório de teste vazio>`. 8 verificações do núcleo aprovadas localmente. IPC/renderer ainda não homologados em Electron. Exemplo genérico abaixo:
```json
{"schema":"rip.project-receipt.v1","id":"example-project","objective":"Projeto de exemplo","status":"queued","provenance":"Solicitação do operador","evidence":"Aguardando execução pelo RIP"}
```
