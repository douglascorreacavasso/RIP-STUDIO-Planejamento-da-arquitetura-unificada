# RIP Studio • revisão de código para integração

Base ac4708d. A versão Windows local Alpha 5 tem mudanças próprias pendentes de conciliação. Esta ramificação não substitui o instalador anterior.

## Dungeon Tycoon
O RIP gera um complemento separado para BepInEx 5 x64 e Harmony. A instalação do jogo permanece a cargo do usuário. O gerador verifica conflitos dos IDs 910001 e 910002 antes de registrar itens. Se houver colisão, nenhum dos dois deve ser registrado. Se a cópia compartilhar os dados do item-base, o item novo deve ser descartado. O mod só altera rótulos e intercepta disparos de itens que registrou.

Para homologar, recompile com o RIP, faça backup dos saves e teste em perfil separado. Compare a lista de construção sem o mod e com ele. Confira Caveirona e Porta do Ás disponíveis sem pesquisa ao iniciar, armadilhas e portas anteriores intactas, salvar, sair, carregar e iniciar outra partida. Verifique o log do BepInEx para os dois registros. Para reverter, feche o jogo, retire o plugin RipMod.dungeon-tycoon-caveira-as de BepInEx/plugins e restaure um save anterior. Saves com itens adicionais podem depender do mod. O instalador já gerado antecede as proteções desta revisão.

## Automação
Escolha Constante e clique na grade ou arraste da paleta. C ativa o conector. Clique em sequência ou indique a entrada pelo nome. Esc volta à seleção. Arraste na grade para selecionar, use Shift para acrescentar um bloco. Ctrl+C e Ctrl+V duplicam a seleção com os vínculos internos. Delete exclui. Ctrl+Z e Ctrl+Y operam na sessão atual. Use a roda para zoom e botão direito ou central para navegar. A lista acessível continua disponível.

## Outras mudanças
Histórico com detalhes em janela e ações para caminhos registrados. Grafo automático com exclusão de vínculos e nós. Novas formas, espelhamento, rotação e atalhos de histórico no logotipo. Revisão das mesas na faixa superior.

## Validação
Rode `node testes/fluxo-interacao-r6.cjs`. O teste usa elementos simulados, sem Electron. A execução no Windows, a validação visual, a compilação do novo plugin e a integração com a Alpha 5 local continuam pendentes. Para voltar, use a ramificação rip-mesas-alpha4-20261221.