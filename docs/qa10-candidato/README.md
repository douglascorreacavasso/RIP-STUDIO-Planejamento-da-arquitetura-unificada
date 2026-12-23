# Candidato RIP QA10 — NÃO INSTALAR: homologação parcial
Base do código: b0097a5. Somente cinco arquivos-fonte do RIP; não contém jogo, assets, saves, DLL, credenciais ou caminhos privados. Não é instalador nem release.
Regressão final: 7/7 Arena + 51/51 gerador + 39/39 melhorias (97/97 execução dos testes existentes). C# gerado compilado com 0 erros e 11 avisos. Evidência nativa em JSON sanitizado G, H e J.
H: 89/91, 0 exceções, 18/18 eventos nativos de ouro/XP, 3/3 save, 4/4 heróis sentaram.
J: 89/91, 0 exceções, 18/18 eventos nativos de ouro/XP, 3/3 save, todos os baús passam, mas 4/4 sentados intermitente (3 callbacks, 12 HP; um saiu antes), terreno livre reprovado pelo motor.
Não recuperar nem publicar assets privados. Não promover enquanto houver falhas.
Ações restantes: composto interno com base GridObject/Campfire e portas nativas; terreno livre requer ao menos três células de perímetro compartilhado; robustez do ensaio de chegada voluntária e verificação da taverna de referência (cura 2x e XP do Café não homologadas); restaurar e testar todos os 11 itens da receita reprovada, pois este subconjunto só valida 3 identidades no save.
