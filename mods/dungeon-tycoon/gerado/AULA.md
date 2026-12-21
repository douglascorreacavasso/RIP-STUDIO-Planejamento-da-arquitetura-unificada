# Como o RIP editou Caveirona e Porta do Ás (RIP)

- 1 · O que o RIP leu: 833 classes do jogo. Banco de itens: GridObjects (static byID + listas all, baseContent, availableContent, carregado em GridObjects.Load()).
- 2 · Ficha de cada item: GridObject.info (Info): id, price (preço), unlocked (liberado), icon (ícone), category (Wall/Door/Room/Spawner/Chest/Trap/Light/Vendor/Decoration/Misc). Nome e descrição vêm de Info.get_name()/get_description().
- 3 · Desbloqueio: PlayerResearch.unlockedGridObjects + unlockedGridObjectIDs, recalculado em CheckUnlockedGridObjects/Load/Init. Menu de construir: BuildMenu.allGridObjects.
- 4 · Técnica: BepInEx 5 carrega o plugin; Harmony coloca código DEPOIS (Postfix) de métodos do jogo sem alterar o arquivo do jogo. Desinstalar = apagar a pasta do plugin.
- 5 · Como o item nasce: depois de GridObjects.Load(), o mod clona um objeto-base (Trap trapType=Spike; Door), troca id, preço, liberado e ícone, e registra no banco (incluindo byID, que o save usa para recarregar).
- 6 · Nome e descrição: Postfix em get_name/get_description devolve o texto novo quando o id é de um item do mod.
- 7 · Já disponível no início: Postfix em CheckUnlockedGridObjects/Load/Init coloca os itens na lista de liberados do jogador; o menu recebe os itens antes de montar os botões.
- 8 · Visual e comportamento novos: placa pixel art com o MATERIAL do próprio objeto (mesmo shader do jogo, sem tela rosa) e luzes com chama tremulando (Perlin). Caveirona: o disparo original (Trap.OnTriggerEnter) é desligado só para ela (Prefix que devolve false); o componente Mandibula abre a boca quando um alvo com tag "Hero" entra, vira para encará-lo e, se ele ficar mais de 2.5 s, fecha a boca e chama TakeDamage(dano, null, false) — a MESMA chamada que o IL da armadilha original usa — com dano = damage-base × 3; recarga 3 s. Porta do Ás: o componente CartaGira lê o campo open da porta e gira a carta 180° quando ela abre.
- 9 · Cuidado: um save que usa itens do mod precisa do mod para carregar. Ids 910001, 910002 foram escolhidos longe dos ids do jogo.
- 10 · Para mudar: edite mod.json (nome, preço, ícone, base) e peça ao RIP para gerar de novo; depois rode COMPILAR_E_INSTALAR.bat.

## Itens
- **Caveirona** (id 910001) · Trap · preço 2 · base Trap trapType=Spike · Crânio gigante de olhos flamejantes. Abre a boca e encara quem chega; quem demora a passar leva a mordida. Criada pelo RIP.
- **Porta do Ás** (id 910002) · Door · preço 2 · base Door · Porta em forma de carta: o Ás de espadas. Quando abre, a carta gira. Criada pelo RIP.

## Como instalar
1. BepInEx 5 (x64) extraído na pasta do jogo (winhttp.dll ao lado do .exe).
2. Dê dois cliques em COMPILAR_E_INSTALAR.bat (precisa do SDK .NET). Veja compilar.log.
3. Abra o jogo. O log do mod fica em BepInEx/LogOutput.log (procure por "RIP:").

## Como desinstalar
Apague a pasta BepInEx/plugins/RipMod.dungeon-tycoon-caveira-as. Saves que usaram os itens novos precisam do mod para carregar.