# RIP Studio — Modo Aula lúdico e atualização segura

Candidato de fontes sobre 86cbb133da7321803ea3219cf6614b8de62d0de8 (22/12/2026). Horta de Drones, Robô Labirinto e Fábrica de Algoritmos: seis desafios por modo, 18 no total. Aprender sequência, for/while, variáveis, condicionais, funções, comandos, pistas sob demanda, execução passo a passo, pausa, reinício e progresso persistente independente do catálogo. Linguagem didática Python-like e equivalências Python/JS, sem execução de Python real. Referência: [The Farmer Was Replaced](https://farmer.ateo.ch/), desenvolvedor independente, código e identidade próprios. Simulação pedagógica 2D, sem controle de hardware. Não é reprodução pixel a pixel.

Atualização de metadados dos cursos por fontes GitHub autorizadas, opt-in, revisão humana e rollback; preserva 56 cursos e 1400 unidades, 11 propostas requerem evidência. Nenhuma instalação ou execução de atualizador de programa. Limites do interpretador: 512 passos, chamadas até 12, range até 100, entrada limitada. Sem eval, exec, arquivos, rede ou sistema na linguagem. 

## Verificações registradas
- 53/53 testes de laboratório, incluindo 18 soluções e 18 erros; 25/25 de atualização (19 núcleo, 6 transporte simulado).
- 24/24 verificações das rotas em DOM simulado. Regressão: 56 cursos/1400 unidades.
- 26 verificações PASS no Edge headless real Windows com sandbox ativo; 0 pageerrors; três cenários, pausa/retorno, loop limitado, erro, persistência e atualização offline. Duas solicitações do injetor do antivírus foram interceptadas/abortadas, nenhuma do candidato. Quatro 404 locais referem-se apenas ao Monaco gerado ausente no snapshot mínimo. Não é validação Electron instalada nem de rede GitHub real.
- Sete capturas reais inspecionadas. Não há imagens com dados privados no repositório; o registro de evidência abaixo contém hashes de artefatos, não conteúdo pessoal.

## Reproduzir em checkout de desenvolvimento
`node testes/logic-games.test.cjs`, `node testes/course-refresh.test.js`, `node testes/course-refresh-ipc.test.js`, `node testes/curriculum.test.js`, `node testes/academy.test.js`, `node testes/logic-games-route.fixture.cjs`. Teste opcional Chromium com Playwright instalado: `RIP_TEST_BROWSER` deve apontar ao executável confiável; `python testes/logic-games-browser.py`. Testes adaptados de caminho para checkout completo; navegador não homologado instalado no Electron. Preserve main; revisão antes da integração.
