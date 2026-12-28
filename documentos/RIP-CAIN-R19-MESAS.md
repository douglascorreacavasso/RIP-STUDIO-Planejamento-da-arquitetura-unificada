# CAIN R19 nas mesas RIP — candidato (2026-12-28)

## O que funciona
- `Do zero`: oito exemplos booleanos (ordem A,B,C: 000,100,010,110,001,101,011,111). CAIN R19 sintetiza AST NAND limitada. O receptor converte cada AST num DAG de operações do motor RIP e executa todas as oito linhas. A saída é código JS para revisão/cópia, não execução de fonte importada, não alteração automática da fonte do projeto.
- `Ícone`: pedido confirmado como criação original. O motor RIP gera PNG 256×256 geométricos originais (três ideias e uma variante de controle negativa). Mede contraste, margem e a ocupação em 16×16; CAIN R19 sintetiza o filtro de três critérios e o grafo RIP verifica. O conversor ICO existente verifica a incorporação exata do PNG. A aprovação registra apenas feedback, não substitui desenho atual, projeto, executável ou arquivo. A função Integrar existente permanece.
- O código CAIN vendorizado é o conjunto mínimo de cinco módulos do R19 publicado e dependências R17/R18 (arquivo `SOURCE-MANIFEST.json`). Não há grafo, banco, pesos ou memória CAIN globais importados. A memória dedicada por mesa e ID de sessão, limitada e volátil, aceita feedback somente com recibo e prova do receptor; nova solicitação invalida ticket antigo. Reiniciar RIP limpa essa memória. Não é treinamento de rede neural.
- Pedidos com dados incompletos, marca não autorizada, campos arbitrários, sessão inválida ou candidato visual tecnicamente rejeitado não recebem aprovação. A estética continua subjetiva. Não se afirma geração geral de software nem design por CAIN, nem superioridade frente a uma tabela direta. As formas são geradas por RIP; CAIN é a camada real de síntese e composição da regra.

## Evidência real
- Frio CAIN e mesma tabela de oito entradas: 27.053 operações; feedback verificado e reutilização: 152. Novo pedido OR com composição de fragmentos: 647 contra 27.053 do CAIN frio com mesma informação. Novo pedido maioria verificado por todas as linhas com fallback; não promete ganho universal. A tabela direta resolve oito linhas sem síntese: baseline mais simples.
- Logo: três alternativas aprovadas tecnicamente e uma reprovada por margem de 8 px (<24); PNG/ICO reais com SHA256; a aprovação humana não escreve arquivo. Métricas de legibilidade são proxy geométrica, não avaliação humana.
- Node: quatro grupos aprovados no checkout, cópia do Alpha10 instalado e cópia R2 portátil. Regressões: core 24/24, guarded-change 53/53, oficina (edição/backup/reversão/conflitos), project-icon 8/8.
- Electron oculto, perfil novo isolado, app.html/preload/mesa-ipc nativos: Home, clique real Do zero, 8/8, feedback, reutilização, abstenção, hash da fonte intacto; clique real Ícone, confirmação de originalidade, quatro PNGs decodificados, rejeição, feedback e canvas atual intacto; Foto/Home mantidos. Não equivale a homologação do instalador.
- Checkout base 1185a99, ramo candidato, runtime Alpha10 instalado e R2 posterior divergentes. Nenhum original foi alterado. A aplicação em runtime é aditiva, não substituição da árvore pelo checkout antigo.

## Reprodução
```powershell
node testes/cain-mesas.test.cjs E:\RIP-QA\PROOF-UNIT.json
# Com Electron e dependências locais; criar previamente uma pasta E: de QA
$env:RIP_CAIN_QA_DIR='E:\RIP-QA\native'
.\node_modules\electron\dist\electron.exe testes/cain-mesas-ui.cjs --disable-gpu --disable-software-rasterizer
```
As provas de QA reais ficam no candidato isolado. Nenhum instalador ou versão de produção é publicado antes do gate de build e instalação separado.

### Falha herdada do runtime Alpha10/R2
Baseline nativo comprovou '.for is not iterable' no layout ao vivo. O checkout Git já usava a iteração correta; as cópias Alpha10/R2 foram corrigidas com a mesma linha (iterar o objeto em vez de desestruturar par). O novo gate Electron exige os dois componentes Meu programa/Iniciar renderizados e ausência da mensagem, além de preservar a fonte. Cinco gates nativos passaram no runtime corrigido e as capturas foram verificadas. Nenhuma alteração em produção nesta etapa.
