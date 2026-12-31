# Reconciliação incremental R2 — Núcleo didático 3D

Candidata derivada de R1 (4db25e03f060d4e58ce7e08eae0a3958cf2f51a6). O ramo público aulas/rip-33-experiencias (f5a5988da04d212d997956895cd90f07ea8dc624) foi identificado ao comparar por hash todos os 59 heads então existentes. É um ramo especializado; não deve substituir os recursos recentes.

Três módulos próprios de jogo virtual já publicados foram recuperados exatamente por blob Git, conservando LF canônico (a instalação apresentava CRLF):
- src/interface/rip3d/npc_navigation.js — 596445c08488e588baf904c7afdffcaf3a5bb5db
- src/interface/rip3d/solid_contact.js — 5ad310adf4af71b0642f2cf1c795ce554c84bdbb
- src/interface/rip3d/world3d_core.js — 4ff8257a330fbb0e0a2dd0411dd10ea8aba57e73

São três módulos de simulação didática de jogo, sem uso de sensores, hardware ou rede. Importação de world3d_core para solid_contact está fechada. Não se inclui novo fornecedor, imagem, permissão, dados reais ou renderer. A tela Aula/Studio continua pendente de reconciliação das demais dependências e revisão visual; estes módulos não foram conectados automaticamente à UI.

Provas em nuvem na base cumulativa: sintaxe 3/3; 151/151 verificações (128 mapas sintéticos comparados com oráculo de distância independente por relaxação, mais contatos e fronteiras, câmera discreta/contínua, material por face, audit de mundo, moeda/chegada/tempo e pausa). A prova usa apenas jogos virtuais e não representa validação física. Teste acrescentado ao fim do npm test sem remover outras verificações.

A instalação real, main, perfis, conversas, históricos e dados não foram modificados.
