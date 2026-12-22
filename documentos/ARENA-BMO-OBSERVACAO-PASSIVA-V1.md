
# HIP Arena: receber observação virtual do BMO (candidato)

Este ramo acrescenta `src/bmo-arena-passivo.cjs` e um teste. Não modifica a Arena Dungeon, atalhos, instalador ou integração Windows. A ponte valida tamanho e o SHA256 esperado, chama o validador fornecido pelo contrato e só então chama a função `julgar` existente (§ fonte auditada `0e7d8ce80e01b7c7712547c259eaecaa926394c6`, blob `5d18a145463cc822b8ee560d97cdee407c063153`). Não importa `arena.cjs`, não inicia processos e não executa as ações do cenário.

O dono da sessão deve importar o contrato da revisão de ROBOFICINA auditada de uma cópia local confiável e fornecer o juiz normalmente registrado. `expectedSha256` vem do transporte local confiável, não do próprio JSON que se tenta validar. Um digest só comprova integridade dos bytes; não autentica emissores.

```js
const { avaliarEnvelopeBmo } = require('./src/bmo-arena-passivo.cjs');
const resultado = avaliarEnvelopeBmo(cenarioJson, observacaoJson, {
  expectedSha256: sha256DoTransporteLocal,
  contract: contratoBmoImportadoLocalmente,
  judge: juizPuroHip,
});
```

## Resultado real da fixture cloud

[ROBOFICINA: candidato 6b13582](https://github.com/douglascorreacavasso/ROBOFICINA/commit/6b1358212ff19dec5f803017c2d26908d84d4507) expõe o contrato opt-in e as provas. Dois replays do mundo original em WebGL2 da nuvem passaram (10/10 cada), mesmo traço de LCD/ticks. O wrapper passou seis checagens no recibo real, incluindo adulteração de hash/seed: o juiz original retornou 4/4 e nenhum processo de jogo foi aberto. A observação pinada tem SHA256 `0b30ad876e00a217e56da3cddd9f67531b0a28d1aaaaca7f2fdc82068b55e797`.

A fixture usa `Ator` e `Rosto` nativos num suporte virtual de LCD; não é o modelo completo nem a integração de GUI/Windows. Sem hardware ou áudio. Locomoção fica indisponível neste candidato. A integração padrão HIP→EMOTION não foi ativada.
