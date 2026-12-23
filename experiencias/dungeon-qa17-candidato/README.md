# RIP — aprendizagem QA17: regras e integração experimental de jogo

**Candidato de código, não homologado nem instalável a partir deste repositório.**
Ramo independente. Não contém o jogo, DLLs, saves, modelos, texturas, anexos, arquivos Unity proprietários nem dados de máquina. Os arquivos em `integracao/` são código de integração escrito para esta rodada; dependem de um ambiente local legalmente autorizado com APIs compatíveis. Não integre automaticamente ao aplicativo principal. Os arquivos em `regras/` e `testes/` são autônomos e não precisam de Unity.

## Reproduzir testes puros
Com .NET SDK 10:
```sh
dotnet run --project experiencias/dungeon-qa17-candidato/testes/QA17.Rules.Tests.csproj
```
56/56 verificações observadas localmente na revisão pós-seed83. Nenhuma simulação é prova de gameplay.

## Catálogo e contratos
IDs de monstros 920001–920011, sem mudar IDs anteriores: Kraken, Tubarão, Arquiteto do Espelho; Ender Girl (920004); Hay Golem (920005, dois anexos equivalentes = um registro); Mutant Iron Golem (920006); Dragon (920007); Scrap Robot (920008, perfil básico); Titan Speakerman (920009); Train Cho Cho Charles (920010); Zitra (920011).
Seis cenários: 910014 Pizzaria FNAF; 910015 corredor clássico nível inicial; 910016 corredor tecnológico; 910017 hospital; 910018 túnel sci-fi; 910019 corredor compacto. 18 registros, 16 objetos visíveis. Outros 48 candidatos de inventário ficaram sem publicação/IDs de loja. Não se incluem os recursos gráficos; licença não comprovada.

## Evidências locais anteriores à revisão
- QA15: 124/131 em construção (7 rejeições legítimas de terreno sem parede, não aprovações artificiais), 10/10 itens de loja construídos, 11/11 instâncias recuperadas, 12/12 catálogo e 3/3 monstros. Café exterior 4 heróis simultâneos, sem colisão observada em 12 amostras, 12 HP recuperados; comportamento completo não homologado.
- QA17 seed71: 57/57, nenhuma exceção. Catálogo 18/18, loja 16/16, monstros 11/11. Construídos legalmente quatro cenários; dois rejeitados por dimensão na grade 50×50 (95×79 e 8×63). Save isolado recuperou 4/4 instâncias e 11 monstros sem duplicação. 63/63 raios geométricos antes e após conversão; não prova de navmesh.
- QA17 seed83: 46/56, nenhuma exceção. Nasceram quatro criaturas testadas e um herói natural. Ender HP100/dano0, Hay HP32/dano0, Dragon HP8000/dano direto0/parado, trem HP20/dano direto0 antes da entrega. Patrulha Ender/Hay sem deslocamento, nenhum golpe/farthest/fuga/fogo/captura/entrega observado. Não declarar esses mecanismos aprovados. Nenhuma manipulação artificial de ator, HP ou posição. Versão manual anterior restaurada por manifesto SHA-256; saves pessoais não tocados.
- Revisão fonte-only (sem terceira Arena): 0 erros de compilação, 13 avisos; 56/56 testes puros. Corrige escalonamento absoluto/idempotente do Dragon e seleção de destino por caminho nativo para fallback de patrulha. Ainda requer nova janela de validação real.

## Decisões aprendidas
1. Não transformar uma rejeição válida de terreno em aprovação de colocação. Verificar prévia nativa, dimensão, porta, colisores, rota e persistência por multiconjunto (ID, posição, rotação), e manter fallback explícito.
2. Validar por API nativa de movimento. Quando waypoint aleatório da sala é nulo, procurar célula caminhável e conectada; usar solicitação de rota e callback, nunca modificar a posição diretamente para simular patrulha.
3. Farthest: menor custo de percurso por nó, depois máximo entre destinos válidos alcançáveis, desempate determinístico. Validar ocupação, limites, piso, caminho dirigido e portas. Sem destino, abster-se.
4. Não multiplicar recompensas duas vezes. Ledger Hay por campanha/spawner/dia, operação atômica e máximo quatro estágios com três fugas. Recusar recompensa repetida/identidade desconhecida. Testar reload real separadamente.
5. Dragon: 10× HP; escala visual pretendida 10× apenas se footprint legal, medir a escala da origem uma vez. Fogo apenas do nó cabeça/mandíbula em cone, LOS e alcance; fallback visual/abstenção se não couber. Não reivindicar ataque/fogo nativo comprovado.
6. Train: aquisição e liberação nativas com snapshot de estados e limite de duração/capacidade. Reverter controles/colisores em todas as saídas. Se sem chão válido, não forçar teleporte. Verificação de captura/entrega/limpeza em runtime pendente.
7. Mutant: ataque 18, 2× vida da referência nativa ataque18 se disponível. Na partida testada, base exata não existia; referência mais próxima ataque14/HP60, nova ficha ataque18/HP120, limitação assumida. Hay nível6, Cat nível13. XP/ouro são mecanismos configurados, não recompensa comprovada em combate: Hay 3×, Dragon 10×, Titan 5× proposto, Cat XP2×.
8. PLAYER: formato visual TRS separado de lógica. Importação futura deve validar hashes/estrutura/clips e autorização explícita. Não misturar skin weights/rig visual com motor nativo de combate/colisão.

## Integração manual futura
API do projeto RIP e motor do jogo precisam existir no ambiente autorizado. Não copie bibliotecas externas para Git. Adicionar os arquivos de integração e regras ao projeto local, ligar perfis ao carregamento de ficha/modelo, preservar IDs e conferir catálogos. Portas nativas e geometria normalizada são dados separados; a cópia desses ativos permanece privada. Os adaptadores não substituem o motor do jogo. Homologar novamente com o candidato em ambiente isolado, sem usar save pessoal e com restauração por manifesto.
