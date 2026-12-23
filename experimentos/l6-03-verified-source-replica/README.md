# L6-03 – réplica verificada autoral (candidata RIP)
A operação real é `src/oficina.cjs::replicate`, chamada pela mesa de réplica existente. O IPC cloner anterior é análise/inventário, não cópia. Fonte original Git blob 0525125f20b4b258476cde342d22c30e38b4be6f, SHA256 227e40735c8b3d6f70a36e9ad21b346fddc7f3cb8e2cfc43e94c51dabba0fae9. O legado lista arquivos compatíveis, copia e documenta tamanho; não confere SHA ou trata falha parcial. 
API opcional `replicate(origem,destino,extension,{verified:true})`: exige diretório absoluto real, destino novo, filtra pela Oficina, limita tamanho, cria manifesto SHA256 visível, confere origem/destino. Falha limpa somente objetos criados pelo próprio procedimento com identidade conferida, sem exclusão recursiva. `applyVerifiedWhitespace` usa o plano/análise AST da Oficina, e `rollbackVerifiedWhitespace` restaura a partir da origem intacta, com SHA antes/depois; não cria backup oculto. Não é sistema de segurança contra concorrência adversarial. A mesa IPC aceita o flag opcional; default legado preservado. Não houve execução gráfica/instalação.

## Prova de Windows
Um DEMO autoral Node puro de somar números finitos, 4 arquivos (346 bytes) selecionados e 2 entradas protegidas ignoradas; origem/destino SHA 4/4. Baseline real também copia 4 arquivos, mas sem SHA. API opt-in validada 14/14 (duas execuções reprodutíveis): mudança controlada de whitespace usando Acorn 8.15.0 já disponível, cinco resultados de contrato antes/depois/restauração iguais, origem integralmente preservada, destino existente e aninhado rejeitado, conflito stale rejeitado, falha injetada no arquivo de destino isolado limpou objetos próprios. Todos os temporários próprios da fixture removidos.
Nenhum software de terceiro, jogo, arquivo de usuário, binário, dependência, instalação ou código de programa gerado foi copiado/executado; apenas teste da função pura autoral previamente escrita. `node --check` dos módulos e IPC aprovado. Não prova interface Electron, reconstrução de dependência, clone comercial ou edição funcional arbitrária.

## Reproduzir
Com Node e Acorn 8.15.0 já existentes, materializar o oficina.cjs original do blob acima como arquivo auxiliar (SHA obrigatório), executar:
```sh
node testes/replica-verified.test.cjs "/caminho/novo/RIP-DEMO-WORK-V1" "/caminho/autorizado/oficina-baseline.cjs"
```
O teste cria essa pasta e remove apenas seus próprios artefatos. Nenhum instalador publicado. O manifesto real contém caminhos escolhidos pelo operador; recibos publicados foram sanitizados e só mantêm nomes relativos da fixture, SHA e resultados. 
