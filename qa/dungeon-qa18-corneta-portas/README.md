# RIP/Dungeon QA18 — candidata, não instalada

A revisão parte da fonte QA17 pós-seed83. Esta branch contém apenas código autoral, diff, fixtures e evidências sanitizadas; sem DLL, jogo, modelos, imagens privadas ou saves. Última compilação offline contra as referências existentes: **0 erros, 13 avisos**; candidata SHA256 `3b98b9e0cc88e12612968c50f964c6f5b90e32e76c1061717ad2636bae87dc0a`. A QA17 anterior continua sem homologação de combate por rota nativa bloqueada. Nenhum teste de runtime Unity ou instalação foi feito nesta QA18.

## Correções

* **Corneta 200/500:** a HUD usa os buckets nativos de nível, não o contador lateral. A versão anterior substituía o total e cancelava a corrotina, deixando buckets divergentes. Agora planeja e valida adição exata nos três níveis, soma à fila existente, conserva seus intervalos e usa eventos HUD e spawn/ciclo originais. Não lança herói por transform/posição forçada nem incrementa estatísticas manualmente. Extra intervalado em 0,25 s, sujeito à corrotina nativa. Recalcular o orçamento durante a fila ativa é adiado até o ciclo normal para não perder contagem. Se total/buckets/assinatura nativos estiverem inconsistentes, não inicia a corneta. A barra lateral distingue fila e presentes. Registro elimina apenas null/Unity destruído e referência repetida, nunca ator vivo, inativo ou aguardando renascimento. Fim de dia nativo, sem chamada artificial de EndDay.
* **Cap coringa:** whitelist **explícita** 920001–920011, somente quando molde próprio foi de fato registrado sem colisão. Patches de contagem limitados a quatro métodos de UI/summon cuja assinatura foi examinada em metadados, sem alterar maxMonsterAllowed. Em caso de assinatura incompatível, preserva original. IDs novos 920100+ propostos em estudo independente não são ativados. Cap histórico gravado por QA15 é preservado; sem origem inequívoca ou migração autorizada, não descontar arbitrariamente.
* **Portas:** removidos bloqueios artificiais de Delete/Move e substituição que apagava a porta anterior antes de construção válida. Helper usa Door nativo placeable, seed único durante construção nova pela API nativa, não re-seed contínuo ao carregar ou após remoção. Excluir composto não apaga porta independente. Rotação/mudança/parede, rebuild de grafo e persistência ainda exigem prova nativa, incluindo fechar abertura.
* **Cozinha/café retangular:** variantes novas 910105/910106, 9×7 mínimo total (7×5 interior). Mantém IDs e dimensões anteriores no save; não migra automaticamente. A analogia de mapeamento geométrico da mesma anatomia, com caixa de obstáculos e círculos, sugere aumento de espaço; malhas reais de cada cadeira, material e navmesh ainda exigem inspeção em Unity.
* **Tubarão:** 2× relativo ao nativo (multiplicador gigante já 2×, escala adicional 1×), em vez de 6×. Mantido combate/recompensas; clearance absoluto ainda precisa teste no jogo.

## Resultados reais

* **3.000/3.000 checks C# puros** (inclui milhares de passos de countdown 200/500, oito combinações de filas, negativos, cap, registros, resave simulado e multiplicador). Não são 3.000 partidas nem teste Unity.
* Leitura de metadados da build original confirmou que painel HUD lê heroSpawnAmounts e que exatamente três métodos de summon e o painel usam Count contra cap. Nenhum IL original distribuído.
* Geometria offline com anatomia real autorizada, passo 0,05, comparação interior 3×3 vs 7×5, quatro assentos:

| Raio | Antigo alcançáveis | Novo alcançáveis | Novo pontos de grid conectados |
|--:|--:|--:|--:|
| 0,25 | 4/4 | 4/4 | 5052 |
| 0,35 | 3/4 | 4/4 | 4099 |
| 0,45 | 2/4 | 4/4 | 3166 |

Separação mínima assentos: 0,584→0,986 unidades; pontos de aproximação novos separados no mínimo 1,105. Resultados condicionados a door/obstáculos do modelo 2D, não certificam navmesh Unity, cadeira individual, circulação dinâmica ou dimensões nativas absolutas.

## Gate de homologação/instalação futura

1. Autorização explícita, jogo fechado; preservar save pessoal, inventário e SHA; não usar save real em Arena nem apagá-lo.
2. Teste em ambiente nativo isolado com save de fixture, sem grade/clock/teleporte forçados. Validar +200 e +500 com contagem basal, HUD nível a nível, spawn/saída naturais, dia termina após último registro válido; salvar/recarregar; verificar nenhuma alteração cap global.
3. Construir, mover e girar porta custom, apagar e recarregar; conferir fechamento nativo e caminho, testar antiga porta e cômodos novos. O usuário deve decidir se quer substituir cômodo antigo conscientemente, sem migração silenciosa.
4. Tubarão: medir bounds absolutos, colisão e passagem; catálogo e modelo correto. QA17 restantes (patrulha/hits/captura) continuam dependentes de conexão legal nativa.
5. Se todos passarem, backup específico e instalação in-place da fonte/candidata homologada, sem segunda instalação; rollback verificável. Caso contrário não promover. Os arquivos fornecidos são candidatos, não instalador.
