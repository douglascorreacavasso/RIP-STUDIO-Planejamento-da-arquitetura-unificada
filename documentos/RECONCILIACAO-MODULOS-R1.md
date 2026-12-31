# Reconciliação incremental de módulos do RIP — R1

Ramo candidato, sem instalação ou promoção automática. Base: a6818527dc15087637aaafa3884e5315074aed20 (overlay de identidade, diálogo e aprendizado), preservada integralmente. A revisão visual 526b57d6 é a mais próxima do piloto instalado pelos hashes, porém partir da overlay evita eliminar seus componentes mais recentes.

## Fontes próprias recuperadas

Cinco módulos independentes foram reconciliados com SHA-256 exato do candidato anteriormente validado e do respectivo recibo. Nenhum perfil, conversa, pasta pessoal, identificação de projeto real, binário, vendor ou fonte externa nova está neste diff. Os arquivos são adicionados em src para possibilitar importação real. Os handlers antigos não foram modificados; não há alegação de que as mesas os acionem automaticamente.

- `src/rip-objective-queue.cjs` — `6a914b08848f535dd61c67473200a10928b76799929923879e72d4e31f64ebeb`
- `src/mesas/integracao-contrato.cjs` — `9a92a69c9758bea3e666d75fe2852f33553cbe958ebe594193e528dda1550297`
- `src/mesas/integracao-async-contrato.cjs` — `ce66868c7b45214b6c406363e8c4c47603b35a658ea39b08e9b45d628cc72050`
- `src/rip-project-links.cjs` — `b67442a4a812919816c719ea35bef954c74d94c04262f3494183994086c53ced`
- `src/progresso-rip.cjs` — `4c9976f6f43860ac56f0711dbfeee1819b61831251c614b0e3455dece4128f93`

O escopo da identidade é o módulo previamente publicado como demonstrador nesta base, agora importável em src. Fila e contratos foram conferidos com os comprovantes anteriores de integração/instalação. Os contratos são restritos a operações declarativas e provas A/B; não executam código arbitrário, exigem aprovação e fazem rollback nativo em erro.

## Provas na árvore real da base

- Sintaxe dos cinco CJS: 5/5.
- Fila: 14/14 (seleção explícita, deduplicação, troca e cancelamento bloqueados em operação incerta, preservação de histórico e recibos).
- Identidade e progresso: 20/20 (mesmo nome não une projetos, vínculo explícito, manifesto/hash, alias não executa independentemente, concorrência protegida, preparação não vira entrega).
- Integração síncrona/assíncrona: 26/26 (dois resultados alterados, um preservado, prova A/B, transação, confirmação, token obsoleto, deriva, backup/rollback).
- Regressão de arquitetura original: 90/90.
- Overlay original: 20/20.

Todos os testes novos usam somente fixtures locais sintéticas. A validação de contratos usou motores originais do ref público e Acorn 8.15.0 fixado, sem modificar dependências ou arquivos rastreados da base.

O script npm test mantém todas as verificações anteriores e acrescenta três novas. Observação: npm ci na árvore original já falha por package-lock incompatível com dependência opcional puppeteer-core. A CI existente usa npm install. O build completo/instalador Windows desta candidata requer sua própria execução CI; não está declarado como concluído.

## Limites

Esta é a primeira reconciliação incremental de fontes: cinco módulos e suas provas, sem integrar IPC, renderer, parser, provedores documentais, admissão ou demais dependências ainda em análise. Não copiar snapshot de runtime sobre a main. Não aplicar a overlay integral sem validar as demais lacunas e preservar recursos remotos. Não alterar estado do usuário. 
