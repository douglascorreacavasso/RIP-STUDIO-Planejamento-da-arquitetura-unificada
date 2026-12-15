# Manual de desenvolvimento e uso — alpha

1. Instale Node.js/npm compatíveis, clone o repositório em pasta separada e abra no VS Code. Execute npm install, npm test e npm start. Não há instalador homologado.
2. Tela inicial: escolha um dos quatro pilares. Use os atalhos laterais para navegar pelos estúdios e o catálogo para conferir o estado real.
3. Automação: abra Fluxo, clique Exemplo 2 × 3, execute e confira saída 6. Para criar, escolha tipos de nó, edite constantes JSON escalares e ligue portas a/b por seletores. O motor rejeita conexões inválidas. Não há nós de rede ou loops ainda.
4. Imagem: importe PNG/JPEG/WebP (15 MB), arraste uma região, selecione a célula para editar posição, dimensões, texto e cor; exporte HTML estático. A imagem original não é exportada. Não há reconhecimento automático.
5. Pasta: selecione uma pasta e consulte metadados (até 5.000 entradas antes dos filtros). Não há cópia de fonte nem execução. Exportar inventário revela nomes selecionados; mantenha o arquivo local se for sensível.
6. Navegador: abra chrome://extensions ou edge://extensions, ative modo desenvolvedor, carregue sem compactação a pasta src/integracoes/browser-extension, abra uma página autorizada, clique no ícone da extensão, selecione elemento ou pressione Esc para cancelar. Importe rip-web-cell.json no RIP. Funcionalidade ainda não testada em navegador real; não selecionar páginas sensíveis. Não captura valores de input ou código oculto.
7. Código: edite texto e exporte; não é interpretado nem sincronizado com blocos.
8. Modo Aula: procure um dos 56 programas, baixe roteiro inicial com links oficiais, siga em cópia de estudo no VS Code. Aulas individuais dependem de auditoria de cada versão.
9. Salvar/abrir projeto: JSON rip-project/1, preserva grafo, células e texto; imagem não incorporada. Observador é desligável, histórico apenas da sessão. Não existe sincronização remota.
10. Empacotamento: npm run dist na plataforma apropriada, depois validar instalação, reparo, atualização, remoção, ícone e assinatura. Não distribuir até homologação.
