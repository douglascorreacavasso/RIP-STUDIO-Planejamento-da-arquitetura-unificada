# RIP – comparação incremental de fontes e autorização BIM (candidato)

Overlay autoral de revisão somente leitura. O repositório principal não é a base binária instalada; não aplicar automaticamente nem fazer merge de runtime. `host-overlay.patch` contém apenas os ganchos cumulativos de interface/IPC (sem fontes preexistentes completas); base exata esperada SHA-256 `src/mesa-ipc.cjs:322b7a6088ace46135372417c9b03c77c2468f6256b0bb87939a8f40eefbb1cb`, `src/interface/mesas.js:e554825601bf51c99080df883fa70d903d9665cbeba793b2ff9956cdd5de7b7c`. Se a base já contém revisão R1 ou divergir, reconciliar e verificar; não sobrescrever. Os módulos dependem de `rip-objective-queue.cjs`, `rip-relocation-fence.cjs`, `mesas/fila.cjs`, correlação nativa, diálogo e host Electron existentes. Instalação futura exige preflight e confirmação separada.

A política pública vem vazia, sem identidade, grant, hash de ZIP ou projeto real; entrada privada deve ser validada e distribuída pelo responsável, com exclusões locais, hashes e caminhos autorizados. Nenhum ZIP, backup, ativo de terceiros ou dados de projeto acompanham o código. Nenhuma licença de componente de terceiros foi presumida.

O BIM propõe metadados sem autoridade. Operador escolhe o pacote ZIP aprovado e confirma grant nativo de uma revisão em até 15 minutos, apenas nesta sessão, revogável. Nunca reutilizar grant anterior de execução/estágio. RIP confere raiz/pedido/escopo, ZIP integral em memória, inventário, preimages, ausências, dependências, fence/fila, TTL e CAS. O timer só consome grant vivo; claim antes da revisão e recibo read-only após. No restart o grant não sobrevive; estados incertos não permitem replay. Sem Fazer, instalação, promoção, conclusão ou alterações de projeto. O BIM independente confere recibo/ledger/escopo/base. Código do par BIM: branch candidata correspondente, CI fixa seu commit.

CI é fixture sintética com Node/Python, inclusive fluxo entre módulos BIM/RIP; não GUI Windows real, não homologação de programa instalado. Provas privadas anteriores não são publicadas, nem equivalem a execução de projeto.

### Reconciliação de recebimento nativo após interrupção (candidato separado)

Se a revisão nativa já confirmou e persistiu seu recibo, mas a sessão
interrompeu entre este registro e o estado terminal do grant, o verificador
agora identifica uma reconciliação pendente. RIP reconcilia somente um
registro existente por ciclo, sob a cerca nativa, após conferir o escopo,
o pedido atual, a origem autorizada e o conteúdo-base atual. O novo evento
`reconciled_consumed` mantém seu horário real, mesmo depois de 15 minutos,
e vincula o horário e os hashes da entrada de recibo e do claim originais.
O recibo original teve de existir dentro do prazo do grant original.
Nenhuma nova autorização, revisão, execução, alteração de fontes, aceite
de critério ou conclusão de objetivo é criada. Se houver claim sem recibo,
o estado permanece HOLD sem repetição automática ou novo grant para o
mesmo pedido. A verificação independente BIM exige a cadeia completa.
A integração e promoção em instalação existente ainda exigem revisão.

Os casos sintéticos usam o provedor nativo real de inspeção e commit de
recibo com adaptadores de host; incluem interrupção após a gravação,
reconciliação idempotente após expiração, ausência de recibo, alteração
de base/recibo, pausa e pedido obsoleto. Nenhum dado de produção é publicado.
