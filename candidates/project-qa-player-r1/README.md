# Provedor QA tipado — prova de viabilidade em fixture PLAYER (R1)

**Candidato independente, não instalado.** Não altera provedores ou arquivos
do RIP instalado nem o projeto testado. O único provedor experimental
`player-go-r30-logic-fixture/1` observa a lógica real dos três jogos Go R30
do commit público fixo `8079ac2e925fbc28cc08aa99ea8265165a82ff3f`.
Os dez scripts originais do runtime browser têm SHA-256 fixo; o adaptador
executa somente estes scripts próprios e uma sonda QA independente fixa
em contexto sem objetos do host, sem acesso a require/CLI/rede. Não aceita
código ou caminho vindo da requisição. VM não é uma caixa de segurança
para código arbitrário; por isso nenhum script fora dos hashes é admitido.

Sete grupos: tabuleiro/captura; entradas inválidas sem mutação; término e
avanço do runtime; replay e rejeição de replay falso; território; caminho
ortogonal/energia; superko. Recibo assinado com chave aleatória de fixture,
identidade, escopo, hashes da sonda, do runner, dos dados observados e do
código fixado. Observação independente da lógica não significa teste do
browser visual, equivalência integral do jogo, aceitação funcional,
treinamento, instalação, execução no PC do usuário ou aprovação final.
`executionConfirmed` aqui permanece false (sem execução na instalação);
o código fixture é efetivamente executado na validação isolada.

Revisão sintética autenticada, autorização QA sintética separada (15 min),
uma claim exclusiva por escopo. Espera por recursos entra antes da claim;
retomada somente com o grant ainda vigente. Recibo válido retorna sem replay.
Claim sem recibo ou evidência inválida → HOLD. Na produção não há adaptador
nativo registrado; módulo exporta `production_provider_unavailable`.
Chaves, IDs e recibos particulares nunca entram no repositório. O teste
usa perfil temporário isolado, não a carteira/registro do RIP real.

## Integração pretendida com DAG nativo, sem duplicar o R3

1. Pedido novo selecionado + vínculo de fontes e manifesto canônico:
   R3 `validateForPlanning` / `recordPlan`, não saída textual do BIM.
2. Revisão de patch nativa (PR12/15) com recibo verificado e sem replay.
   Não equivale a autorização de QA. Critérios específicos do projeto
   devem ser explicitados por responsável independente.
3. R3 `inventory` e `moduleMap` já possuem adaptadores de leitura,
   mas via vínculo e confirmação nativa. Não chamar IPC de fora do
   processo nem pular a confirmação. Se o projeto está em pedido
   obsoleto, fora do escopo ou esclarecimento, renovar o contrato.
4. Desenvolvimento de candidato e integração continuam separados de
   testes e promoção. Provedores funcionais de clone/integração ampla
   não estão implementados no workflow nativo existente.
5. Novo binding main-only de QA com `projectQA` precisa resolver o
   projeto+pedido+manifesto do candidato e uma política compilada
   específica por projeto. Host registra grant nativo revogável de
   execução exclusivamente da fixture; não aceitar autorização por
   texto livre nem usar a autorização de revisão como herança. A
   autorização deve delimitar CPU/memória, prazo e fixture, nunca
   arquivos privados ou instalação. Espera com revalidação periódica:
   se recursos faltarem, nenhuma claim, se liberarem antes de expirar,
   reservar uma única etapa; se expirou, bloquear e solicitar grant.
6. Reutilizar CAS/claim/receipt e verificador R3 de `dispatchId`,
   `scopeDigest`, `sourceSha`, `nativeSourceSha` e `receiptId`;
   não registrar equivalência a partir de booleanos do renderer.
   Prova funcional requer artefato observável, teste independente,
   código do produtor + verifier pinados, auditoria de ambiguidades,
   métricas e limites explícitos. Falha/restart após claim sem recibo
   não reexecuta sozinho. Um recibo comprovado fecha só sua etapa.
7. ROBOFICINA: provedor separado, ainda HOLD. Precisa dependências
   Three.js e fixture do próprio projeto fixadas, matriz de movimento,
   limites de juntas, colisões, câmera/orbita e geometria topológica
   independentes. Não certifica torque, material, eletrônica ou
   fabricação física. Nenhuma execução de código arbitrário.
8. Gate de aceitação manual separado de QA e do candidato. BIM
   apresenta próximos bloqueios e resultados, não publica/instala
   automaticamente.

Nenhuma mudança no core R3 ou contrato funcional PR14; esta fixture
não registra um binding de produção. A ponte de revisão privada
25 arquivos não é substituída. Não confundir receipt de fixture
com receipt de PLAYER/ROBOFICINA em execução no PC.

## Teste

Em pasta cloud separada, obter o checkout fixado de apenas
`PROGRAMA_V1/web/studio-runtime` e `PROGRAMA_V1/web/engines` do
PLAYER R30, depois `PLAYER_QA_PEER=<checkout> node --test candidates/project-qa-player-r1/test-player-qa.cjs`.
O adaptador verifica os bytes, não executa npm scripts do alvo.
