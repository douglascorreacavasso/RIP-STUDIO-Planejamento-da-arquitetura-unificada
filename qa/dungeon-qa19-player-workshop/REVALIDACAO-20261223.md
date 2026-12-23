# QA18 e QA19 — revalidação 23/12/2026

Nova pasta de prova em E: com cópias apenas de fonte dos candidatos publicados e fixtures novas. Sem alterações de jogo, plugin instalado, save pessoal, perfil do Windows, branch principal. As duas fontes recompilaram offline contra assemblies nativos arquivados; os hashes das novas DLLs são evidências de rebuild, não identidade binária com builds históricos.

- QA18: 3.000/3.000 checks C# puros.
- QA19: 1.858/1.858 checks C# puros, dois modelos, ledger lock/replay/corrupção/capacidade.
- 23/23 verificações de metadados Mono.Cecil: campos/métodos, quatro assinaturas IL de contagem de cap, construtor StatusEffect, getter savesPath e tipos nos dois plugins recompilados. **Não executa Unity nem prova aplicação runtime de Harmony.**
- 11 arquivos-chave (fonte e testes) iguais à leitura GitHub das branches QA18/19, ignorando somente fim de linha/BOM.
- Reexecução de geometria 2D com anatomia fixture QA17: interior antigo 3×3 alcança 4/3/2 assentos para raios .25/.35/.45; interior novo 7×5 alcança 4/4/4 e 5052/4099/3166 círculos de grid conectados. Separação mínima 0,584→0,986. Não mede navmesh, visibilidade de portas, circulação dinâmica ou colisão Unity.
- Clone QA15 encontrado com SHA histórico 2894119bb5c5368c601503728646aa2e4cbbf4769de0b9156a8079e97cc3970b; nenhuma DLL instalada foi substituída.

## Bloqueio nativo, por evidência
O código de isolamento da Arena redireciona getter LHSaveLoadManager.savesPath apenas quando o plugin foi inicializado. A leitura de metadados da Assembly-CSharp arquivada encontrou **83 referências** a UnityEngine.PlayerPrefs e Application.get_persistentDataPath, inclusive escrita PlayerPrefs.SetInt em Game.Start e CameraController.Init. Isso mostra que redirecionar saves não prova isolamento de preferências, progresso/estatísticas e perfil Windows. Não foi encontrado WindowsSandbox.exe; consulta de recurso opcional e VM não autorizada neste ambiente. Não iniciar jogo sob perfil Douglas compartilhado, não criar conta, não mudar registro, não substituir QA15. Nenhum runtime nativo foi executado.

## Restante a testar pelo assistente, em perfil/VM de teste realmente isolado
1. Corneta +200/+500: fila basal, níveis HUD, spawn/saída naturais, dia termina e reload, nenhum cap global alterado.
2. Portas nativas: construção/rotação/movimento/exclusão, fechamento, caminho e reload; café retangular 9×7, tubarão 2×, clearance; validar visual, navmesh e colisão real. Resolver gate QA17 de rota legal desde a entrada.
3. QA19: catálogo 2 modelos, eventos naturais e cooldown, ouro só após desafio válido e dentro do loot, replay/reload, expiração/restauração do buff, cancelamento em save/fim de dia e cap comum. Se não houver rota legal nativa, registrar reprovação real, sem prometer êxito.

O usuário não precisa executar testes que podem ser automatizados em fixture. Necessita somente disponibilizar/autorização de um perfil Windows/VM independente (sem reutilizar saves pessoais); eventual decisão subjetiva de substituir o cômodo antigo só após comparação visual. Não promover QA18/QA19 ou instalar enquanto o gate nativo não estiver fechado.
