# Dungeon — QA17 revisão pós-seed83 — homologação NÃO aprovada

Bancada executada realmente no jogo nativo Windows, clone de teste existente, saves segregados. Código próprio de instrumentação, sem alterar candidato selado ou original do jogo. Proteção antivírus mantida. Sem dados de terceiros, binários, modelos ou saves neste commit.

| Rodada | Resultado | Limite |
|---|---:|---|
| Arena comportamento natural | 48/62 | quatro nascimentos, patrulha Ender e Hay, dragão imóvel; nenhum evento especial de combate observado |
| Arena dirigida | 45/58 | API nativa de spawn, zero heróis elegíveis, nenhum dano forçado |
| Reteste catálogo | 57/57 | quatro de seis cenários construídos; dois recusados corretamente pelo terreno 50×50 |
| Arena dirigida com espera | 45/59 | entradas registradas, nenhuma chegada nativa a sala, heróis saem antes |
| Preflight de acesso | 38/39 | sete amostras em 30 s, duas salas com spawner, **zero** pontos alcançáveis e zero IsReachable; dia não iniciado |

As cinco baterias concluíram com exit 0 e zero exceções, o que não equivale a aprovação. A última foi encerrada antes do início de combate; as provas de combate não foram contabilizadas nessa rodada.

## Evidência e limites

- Ender: HP 100, dano 0; patrulha 5,225599 unidades; felicidade, teleporte atacante e escolha distante não constatados.
- Hay: HP 32, dano 0, patrulha 4,110232; três fugas e quatro mortes/recompensas não comprovadas.
- Dragão: HP 8000, imóvel e dano de contato 0; escala pretendida 10× não coube legalmente, visual voltou ao original por segurança. Fogo dirigido e exclusão de cone não demonstrados.
- Trem: movimento observado; captura, invulnerabilidade em transporte, entrega e limpeza de flags/colliders não observadas.
- Catálogo: 11 monstros, 18 itens registrados após revalidação numa das arenas; 4/6 cenários legais. A grade 50×50 não foi adulterada. Catálogo verde significa também recusa correta, não seis construções.
- Leitura de metadados do código compilado local, apenas para diagnóstico (sem distribuição das instruções nativas): o relógio de dia exibido não é evidência suficiente de pausa; o cálculo nativo de pontos da sala depende de rota desde a entrada. A última arena verificou o gate diretamente e confirmou o bloqueio no cenário de teste específico. Não prova que todas as configurações do jogo tenham o problema.
- O preflight usa GetRandomPositionInRoom/IsReachable, espera limitada e se recusa a iniciar dia sem aprovar. Não modifica flags, posição, HP, relógio ou grafo; o harness dirigido chama APIs nativas somente quando há elegibilidade e chegada legal. Não se apresenta como combate natural.
- Os quatro rollbacks foram verificados por inventário completo de 95 arquivos, SHA do plugin QA15 exato e ausência de save pessoal criado. A versão QA17 não foi promovida.

Próximo gate: reproduzir uma entrada legitimamente conectada às salas e confirmar pontos navegáveis antes de quaisquer novos testes comportamentais. Para o dragão, sala compatível com dimensões reais ou revisão de projeto explícita. Registrar evento e estado antes/depois para cada comportamento pendente; não aceitar simulação como prova nativa. 

As evidências anexas são resumidas e sanitizadas. Os trechos de teste são autorais, dependem de tipos/infraestrutura locais, não são um pacote executável, instalador ou SDK independente.
