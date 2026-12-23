# Como o RIP editou Caveirona, Porta do Ás, monstros 3D e Café (RIP)

- 1 · O que o RIP leu: 833 classes do jogo. Banco de itens: GridObjects (static byID + listas all, baseContent, availableContent, carregado em GridObjects.Load()).
- 2 · Ficha de cada item: GridObject.info (Info): id, price (preço), unlocked (liberado), icon (ícone), category (Wall/Door/Room/Spawner/Chest/Trap/Light/Vendor/Decoration/Misc). Nome e descrição vêm de Info.get_name()/get_description().
- 3 · Desbloqueio: PlayerResearch.unlockedGridObjects + unlockedGridObjectIDs, recalculado em CheckUnlockedGridObjects/Load/Init. Menu de construir: BuildMenu.allGridObjects.
- 4 · Técnica: BepInEx 5 carrega o plugin; Harmony coloca código DEPOIS (Postfix) de métodos do jogo sem alterar o arquivo do jogo. Desinstalar = apagar a pasta do plugin.
- 5 · Como o item nasce: depois de GridObjects.Load(), o mod clona um objeto-base (Trap trapType=Spike; Door; GridObject; GridObject; Room; Room; Room; Room; Room; Room; Room), troca id, preço, liberado e ícone, e registra no banco (incluindo byID, que o save usa para recarregar).
- 6 · Nome e descrição: Postfix em get_name/get_description devolve o texto novo quando o id é de um item do mod.
- 7 · Já disponível no início: Postfix em CheckUnlockedGridObjects/Load/Init coloca os itens na lista de liberados do jogador; o menu recebe os itens antes de montar os botões.
- 8 · Visual e comportamento novos: placa pixel art com o MATERIAL do próprio objeto (mesmo shader do jogo, sem tela rosa) e luzes com chama tremulando (Perlin). Caveirona: o disparo original (Trap.OnTriggerEnter) é desligado só para ela (Prefix que devolve false); o componente Mandibula abre a boca quando um alvo com tag "Hero" entra, vira para encará-lo e, se ele ficar mais de 2.5 s, fecha a boca e chama TakeDamage(dano, null, false) — a MESMA chamada que o IL da armadilha original usa — com dano = damage-base × 3; recarga 3 s. Porta do Ás: o componente CartaCobre veste os dois lados da folha da porta normal do jogo; a carta acompanha a dobradiça quando ela abre.
- 9 · Cuidado: um save que usa itens do mod precisa do mod para carregar. Ids 910001, 910002, 910003, 910004, 910005, 910006, 910007, 910008, 910009, 910010, 910011 foram escolhidos longe dos ids do jogo.
- 10 · Para mudar: edite mod.json (nome, preço, ícone, base) e peça ao RIP para gerar de novo; depois rode COMPILAR_E_INSTALAR.bat.

## Itens
- **Caveirona** (id 910001) · Trap · preço 2 · base Trap trapType=Spike · Crânio gigante de olhos flamejantes. Abre a boca e encara quem chega; quem demora a passar leva a mordida. Criada pelo RIP.
- **Porta do Ás** (id 910002) · Door · preço 0 · base Door · A porta normal do jogo com a carta do Ás cobrindo os dois lados. Decorativa e grátis.
- **Café isométrico** (id 910003) · Decoration · preço 0 · base GridObject · modelo 3D cafe · Cenário 3D completo de um café (paredes, balcão, mesas, prateleiras e luzes). Grátis. Trazido pelo RIP a partir do arquivo do Blender.
- **Café isométrico (sem paredes)** (id 910004) · Decoration · preço 0 · base GridObject · modelo 3D cafe_aberto · O mesmo café sem as duas paredes do fundo, para encostar nas paredes da sua masmorra e se conectar ao cenário. Grátis.
- **Corredor das Portas** (id 910005) · Room · preço 50 · base Room · Corredor das Portas, para acoplar um no outro. 14 portas já no lugar: quem entra por uma sai por outra, menos onde você puser uma porta do jogo.
- **Corredor de Casa** (id 910006) · Room · preço 50 · base Room · Corredor de Casa, para acoplar um no outro. 2 portas já no lugar, que você pode trocar mas não apagar.
- **Corredor da Nave** (id 910007) · Room · preço 50 · base Room · Corredor da Nave, para acoplar um no outro. 2 portas já no lugar, que você pode trocar mas não apagar.
- **Corredor de Hotel** (id 910008) · Room · preço 50 · base Room · Corredor de Hotel, para acoplar um no outro. 6 portas já no lugar, que você pode trocar mas não apagar. Modelo de Helyx Silveira, licença CC-BY-4.0.
- **Corredor Futurista 2019** (id 910009) · Room · preço 50 · base Room · Corredor Futurista 2019, para acoplar um no outro. 2 portas já no lugar, que você pode trocar mas não apagar.
- **Corredor Futurista** (id 910010) · Room · preço 50 · base Room · Corredor Futurista, para acoplar um no outro. 2 portas já no lugar, que você pode trocar mas não apagar.
- **Café isométrico** (id 910011) · Room · preço 0 · base Room · Sala de descanso com 4 lugares. Recupera 2× mais que o acampamento e tem 5× mais comida. Encoste a porta numa parede: ela abre a passagem. Aperte R para girar.

## Monstros (grátis desde o início)
- **Kraken** (id 920001) · modelo 3D kraken · gigante: 2× tamanho, 2× vida, mesmo ataque, XP bônus inteira para cada guerreiro que bateu · Polvo gigante de tentáculos ondulantes. 6× maior e com 2× mais vida que um monstro normal (mesmo ataque). Ao ser derrotado, dá XP de bônus a TODOS os guerreiros que o atacaram. Grátis desde o início. Ao morrer se divide em dois menores, 3 vidas, e cada uma vale mais XP e ouro.
- **Tubarão** (id 920002) · modelo 3D tubarao · gigante: 2× tamanho, 2× vida, mesmo ataque, XP bônus inteira para cada guerreiro que bateu · Tubarão gigante. 6× maior e com 2× mais vida que um monstro normal (mesmo ataque). Ao ser derrotado, dá XP de bônus a TODOS os guerreiros que o atacaram. Grátis desde o início. Ao morrer se divide em dois menores, 3 vidas, e cada uma vale mais XP e ouro.
- **Arquiteto do Espelho** (id 920003) · modelo 3D espelho · chefe (vai no gerador de chefe) · Chefe de cristal com lâminas de espelho, animado (parado, andando e atacando). Vai no gerador de chefe. Grátis desde o início. Ao morrer se divide em dois menores, 3 vidas, e cada uma vale mais XP e ouro.

## Como instalar
1. BepInEx 5 (x64) extraído na pasta do jogo (winhttp.dll ao lado do .exe).
2. Dê dois cliques em COMPILAR_E_INSTALAR.bat (precisa do SDK .NET). Veja compilar.log.
3. Abra o jogo. O log do mod fica em BepInEx/LogOutput.log (procure por "RIP:").

## Como desinstalar
Apague a pasta BepInEx/plugins/RipMod.dungeon-tycoon-caveira-as. Saves que usaram os itens novos precisam do mod para carregar.