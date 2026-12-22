# Laboratorio de trilhas estaticas Python/Tk

O RIP Alpha10 passa a investigar, em uma candidata separada, a declaracao de um widget Tk/ttk, o argumento `command` e seu destino no mesmo arquivo. Nao inicia Tk, nao importa o programa, nao executa callbacks, nao descobre arquivos automaticamente e nao visita banco de dados.

## Uso
- Linha de comando: `node scripts/trilha-consulta-tk.cjs PASTA ARQUIVO.PY "Texto literal"`. Tambem aceita o nome literal `self.botao` ou `botao`. Requer Python 3.10+; no Windows o laboratorio usa o Python Launcher do Windows.
- Aula visual: abra um fonte Python indexado, expanda Laboratorio Tk, informe texto/nome, consulte. A revisao explicita usa o grafo nativo somente em memoria da sessao; nao escreve no grafo pessoal.
- Suporta funcao, metodo direto com `self`, `functools.partial` simples e lambda simples. Um wrapper local so e atravessado quando o AST mostra uma funcao interna retornada que invoca a referencia recebida. Exibe coordenadas e abstencao; nao promete equivalencia dinamica ou arco interarquivo. Lambdas com receptores externos, textos dinamicos, sobreposicao de nomes e chamadas ambiguas nao sao inferidos automaticamente.
- O identificador da revisao usa SHA-256 do projeto, seletor, coordenadas e fonte. O motor rejeita revisoes stale, o evento e idempotente e a fonte/trechos nao sao gravados no grafo. Colunas Python sao deslocamentos em bytes UTF-8, iniciando em 1.

## Provas Windows
- Holdout com 14 programas/variantes sintéticas, sem treinamento: AST Tk 14/14, regra lexical 9/14, AST HTML/JS anterior 8/14 (apenas abstenções corretas). Em cada caso avaliamos o alvo exato ou a abstenção correta.
- Duas fontes reais do PERSUAS V0.1, sem copiar os arquivos para este repositorio: quatro callbacks de `desktop.py` rastreados; duas abstencoes para texto montado em loop e para o arquivo de logica sem widget. Exemplo: Comparar A e B, widget linha 95 → wrapper linha 57 → `comparar` linha 93.
- Regressao HTML/JS preservada, teste da revisao duplicada e sua rejeicao apos alteracao da fonte. Nenhum repositorio PERSUAS, banco, instalador, Alpha7 ou Alpha10 Piloto foi modificado.

## Reproduzir
`node testes/trilha-tk.test.cjs`, `node testes/trilha-evento.test.cjs`. Opcionalmente passe ao primeiro comando a pasta autorizada com as duas fontes PERSUAS V0.1. Consulte só fonte autorizado e selecione uma revisão conhecida para verificar as linhas.
