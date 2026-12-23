# QA19 — integração candidata PLAYER Oficina → RIP Dungeon

Separada da QA18, **não instalada nem homologada em Unity**. Fonte compilada Windows contra referências nativas offline existentes: 0 erros, 14 avisos. SHA256 DLL candidata 74f7a677b0e22015edcf235b95d7a351f053a8929fd6110f03b2d8c0c788cff1. Sem DLL, binário do jogo, modelos de terceiros, save ou imagem privada neste commit.

## Contrato fonte
Catálogo autoral PLAYER pinado em [commit 135d195](https://github.com/douglascorreacavasso/PLAYER---criar-jogos/tree/135d195efaab9be640489028021cc6a5e4e5a2b3/PROGRAMA_V1/web/dungeon-design), blob 02585ad1d2dd0caab716596d533faf727c3342b6, 17.533 bytes, SHA256 9853514abbc87df3c09454bf5ca211793cc9b9157bb925a32ff403b0a49cffbb. Arquivo byte-exato materializado e validado localmente, não duplicado aqui. Host usa ReviewContracts C# do PLAYER e checks de schema, IDs, malhas/TRS/materiais/animação; aceita somente duas definições. Alterar um byte recusa o pacote.

| ID | Mecânica | Efeito candidato ligado a API nativa |
|---|---|---|
| 920103 Eco-Orbe | direita→esquerda→direita, janela 8s, cooldown 16s | Ficha nível9, dano4, 1,2× HP referência nativa nivelada; modelo procedural TRS autoral PLAYER; ouro até14 no loot do herói limitado à capacidade. Foco sem API: omitido. Combate original, sem ouro extra por morte. |
| 930101 Fonte de Agilidade | esquerda→direita, janela 6s, cooldown 20s | Decoração/modelo autoral; +25% velocidade por18s usando StatusEffect.SpeedBuff/Timed, somente sem buff preexistente; ouro até3 condicionado à capacidade. |

Desafio somente para herói registrado, vivo, não em fuga/carregado, apto a mover, mesma sala nativamente alcançável, distância 0,35–2,5 e LOS. Candidato observa transições de lado e deslocamento real, rejeita salto, lacuna de amostragem, rotação/deslocamento do alvo ou acesso perdido; não comanda IA. Só conclusão válida propõe efeito; prévia ou simulação não despacham. Ainda precisa provar que heróis naturais resolvem o desafio.

- Registro adicional apenas sem colisão e com molde próprio efetivamente carregado. Coringa exclusivamente 920103 entre os novos, somado à whitelist QA18. 930101 é item, não população. Limite original não alterado. 
- Reserva atômica anterior ao efeito, lock exclusivo, ledger na raiz de saves já isolados pelo clone. Save/game guid hash + dia, identidade processual de herói; 60 ouro reservado por herói/dia, 60 por tipo (mais conservador que por instância, não contorna mover/destruir), 240 global. Com dois tipos só 120 são atingíveis. Reserva valor máximo do evento; falha posterior pode perder reward, nunca duplicar. Corrupção, conflito, IO e reload mesmo dia em sessão nova: abstenção. Não inventa GUID persistente do herói. Próximo dia/novo save permite novas.
- Ouro altera somente Hero.loot.value dentro de maxValue; se cheio, não há ouro. Não cria capacidade ou saldo artificial de dungeon.
- SpeedBuff usa referência própria de StatusEffect nativo; remove só essa referência em save, fim-do-dia, saída/morte ou desativação, sem mexer em buffs de origem nativa. Expiração é contrato de API, não runtime confirmado.
- Malha de decoração usa base local e dimensões nativas; clearance, navegação e aparência Unity ainda não homologados.

## Quarentena
920100 Prisma (guard/strike), 920101 Tesoureiro (guard), 920102 Relógio (dodge), 930100 Cofre (guard), 930102 Biblioteca (guard/strike/foco), 930103 Alambique (guard/receita/foco). Eventos guard/dodge não validados; foco não tem atributo confirmado. Nenhum destes IDs é registrado/excluído do cap.

## Provas executadas
**1.858 checks puros C# aprovados**: parser real com pin e alterações rejeitadas, dois modelos, 240 sequências seedadas e transições, replay/lado errado/teleporte/timeout/gap/LOS inválido, capacidade loot, contrato efeito, whitelist, ledger real em pasta fixture com atomic replace, lock e controle positivo após desbloqueio, limites tipo/herói, reload dia bloqueado, novo dia/save, corrupção, temporário limpo. Não são partidas; nenhuma API Unity executada. Teste 240 global é estrutura/limite, não saturação efetiva (dois tipos).

Reprodução: colocar catálogo byte-exato na pasta tests, fornecer referência Newtonsoft.Json local autorizada a dotnet run -p:NewtonsoftPath=... e usar fixture-ledger novo a cada rodada. Nunca apontar testes ao save de jogo. Não distribuímos IL ou referências nativas.

## Próxima homologação
Somente com autorização explícita de instalação/isolamento de save, jogo fechado. Resolver gate QA17 de sala alcançável desde entrada; verificar em Arena nativa catálogo, visual/collider, movimento natural, dois desafios legítimos, recompensa só após sucesso, capacidade/persistência, bloqueio replay/reload, buff restaurado após expiração/fim-dia/save e cap comum intacto. Sem promoção se falhar. Preservar QA15/QA18, sem segunda instalação.
