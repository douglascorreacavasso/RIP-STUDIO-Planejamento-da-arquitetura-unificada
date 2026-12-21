# RIP Studio • 0.2.0-alpha.9
Douglas Corrêa Cavasso • 21/12/2026 • Suporte pelo repositório RIP-STUDIO-Planejamento-da-arquitetura-unificada

## Biblioteca e arena
Abra Biblioteca → Arena A/B ou selecione uma referência e clique em Bancada de evolução. Confira a procedência do trecho e selecione um dos três módulos nativos de JavaScript. A arena compara duas implementações preparadas de remoção de duplicatas, normalização de espaços e contagem de pontos de código Unicode. Não executa os arquivos analisados nem cria automaticamente otimizações para trechos externos.
Cada versão recebe cinco lotes de 100, 500 ou 2.000 chamadas, alternando a ordem e repetindo um conjunto determinístico de 100 entradas. O relógio inclui verificação de saída. CPU é tempo do processo e Δ heap é variação do heap JS na rodada mediana, sujeita à coleta de lixo. Não é pico de RAM. Em testes curtos a CPU pode aparecer zerada. A promoção por menor tempo mediano exige zero divergências. Não implica melhoria em toda máquina. Use Restaurar v1 para voltar. Usar no projeto grava um novo .mjs na pasta escolhida, sem sobrescrever arquivos nem alterar importações existentes.

## Mimetismo
Use Observar quadro ou Analisar demonstração. Explorar prévia abre a primeira tela HTML da pasta escolhida em Aula. A prévia sem scripts permite observar cliques internos ou percorrer até mil elementos na tela, marcar opções, alternar detalhes, testar campos e pausar. Em Ver percurso consulte linhas e estados, ou salve o relatório local. Não grava teclas do sistema, arquivos, rede ou janelas externas. Não executa o programa em Windows Sandbox, nem descobre todos os estados dinâmicos. O relatório se restringe à prévia.

## Extensões
Em Clone escolha Abrir VSIX e uma pasta nova. O extrator copia fontes e recursos reconhecidos dentro de extension/ sem instalar a extensão. Limites de 100 MB por pacote, dez mil entradas, 2 MB por item e 64 MB extraídos. Pastas de build e dependências ficam de fora. A Biblioteca identifica comandos, menus, atalhos, temas, snippets e indícios de Webview. Revise as licenças e reconstrua dependências separadamente. Sem conversão automática para desktop.

## Hub n8n
Use o ícone lateral, a Biblioteca ou o fluxograma. Verificar ambiente procura Node/npm na instalação padrão do Windows. Instalar requer confirmação. Parar e Reiniciar controlam somente o processo iniciado pelo RIP. Conectar verifica a porta local 5678.
Exportar fluxo RIP usa o grafo do editor de automação com uma saída conectada. Gera JSON inativo com Manual Trigger e Code. Revise o JavaScript antes de executar. Importar JSON inspeciona a topologia e converte Manual Trigger → Edit Fields com literais escalares. Para experimentar use Carregar exemplo n8n → Guardar receita. Em Biblioteca → Receitas n8n ajuste valores, simule e abra no fluxo. Os valores salvos no perfil não devem incluir segredos. As duas direções têm escopos diferentes. Não há sincronização remota nem garantia de ida e volta.

## Validação e retorno
Consulte suites9final.txt e reg9final.txt. Inclui fixture VSIX sintética, teste de três pares de módulos com 2.000 entradas por lote, execução local do JS gerado para um fluxo simples e regressões do editor. As capturas foram feitas em perfil de teste. Instalação real do n8n, execução em servidor n8n, conversão de extensões completas e instalação limpa em outro PC permanecem sem validação.
Salve o trabalho e preserve cópias do perfil RIP Studio em %APPDATA% e dos projetos antes de instalar. Para reverter, feche o programa, reinstale a versão anterior e restaure o perfil correspondente. As cópias de visualização locais usam perfis separados.
