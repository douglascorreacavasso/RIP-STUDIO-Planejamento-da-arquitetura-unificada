# Mapa de telas e bases do git — RIP Studio (do mestre "Documentação dos projetos 2026")

Data: 20/12/2026 · Fonte: seção "08 · RIP — Réplica de Programas (redesenho 16/11/2026)" + pesquisa de 30/11/2026 do mestre. Fonte de verdade: git.

## 1. As 14 telas — estado atual e o que falta

| # | Tela (do doc) | Estado no programa hoje | Próxima implementação |
|---|---|---|---|
| 01 | Início · Programas observados | ✅ Implementada fiel ao protótipo (grade, licenças por cor, fila em etapas, grafo com números reais) | Trocar os 4 cartões de exemplo por programas reais à medida que forem observados |
| 02 | Nova observação · ficha do programa (versão, escala, licença, "pode replicar para", privacidade, tipo de demonstração) | ⚠️ Parcial — hoje é a tela de seleção de pasta do Clonador | Criar formulário da ficha + gravação de licença/privacidade por programa (persistência local) |
| 03 | Gravando · janela ao vivo, entradas com autor, dúvidas guardadas, RAM, trecho "não vale" | ❌ Não existe | Captura por janela do Windows (windows-capture, Graphics Capture) com pedaços de 10 s, pausa em campo de senha |
| 04 | Quadro do programa observado · marcações com confiança, "! sem volta", listrado de conteúdo de fora, linha do tempo dos quadros-chave | ⚠️ Parcial — a tela "Quadro" existe (mimetismo por imagem), sem marcações de confiança | Sobrepor marcações numeradas coloridas por confiança sobre o print; timeline de quadros-chave |
| 05 | Ação → efeito · antes/depois, evento, efeitos da lista fechada, mapa da diferença, histograma, hipótese | ⚠️ Parcial — fluxo genérico existe | Lista fechada de efeitos (abre/fecha, muda cor, muda número, muda lista, cria arquivo) + comparação de quadros |
| 06 | Perguntas · sim/não/corrigir/depois/pular com trecho de vídeo | ❌ | Fila de perguntas por impacto, ligada ao trecho gravado |
| 07 | Regras e estados · tabela, filtros, máquina de estados, regra no grafo | ⚠️ Parcial — knowledge/learning-graph existem | Formato único "quando/então com estado" + máquina de estados desenhada |
| 08 | Réplica · receita ↔ réplica, checagens, versões | ⚠️ Parcial — export HTML de células existe | Biblioteca fixa de componentes + interpretador da tabela de regras |
| 09 | Teste · gabarito, teste cego ação por ação, calibração, regressão, mini-programa | ⚠️ Parcial — QA/regressão de fluxos existe | Comparação de tela (2%) e de arquivos, meta combinada |
| 10 | Melhorias · cinco melhorias medidas, camada por camada | ❌ | Medidas sobre a réplica, ligadas uma por uma |
| 11 | Grafo · vizinhança de uma regra, variáveis do nó | ⚠️ Parcial — learning-graph existe | Nós: programa@versão, estado, elemento, ação, efeito, regra, apelido, episódio; arestas parte_de, em_estado, causa, versao_de, apelido_de, visto_em |
| 12 | Exportar · receita, réplica, guia e grafo | ⚠️ Parcial — exports individuais existem | Pacote único com as 4 saídas (receita interna, réplica travada por licença, guia manual, grafo p/ Nerael) |
| 13 | Configurações · captura, privacidade, retenção, memória, perguntas, pastas | ⚠️ Parcial — cofre + toggles básicos | Espelhar as seções da tela 13 do protótipo |
| 14 | Modo instrução · balões no estilo do CIS (F1) | ❌ | Camada de balões didáticos sobre cada ferramenta |

Fluxo principal do doc: 01 → 02 → 03 → 04 → 06 → 07 → 08 → 09 → 10 → 12 · desvios: 04→05, 07→11, 09→05, 06→03.

## 2. Bases do git para integrar (da pesquisa do mestre, com licença e papel)

| Base | Papel no RIP | Licença |
|---|---|---|
| [windows-capture](https://github.com/NiiightmareXD/windows-capture) | Captura por janela (Graphics Capture, Rust+Python) — tela 03 | MIT |
| [UIED](https://github.com/MulongXie/UIED) | Detecção de elementos de interface por visão clássica — tela 04 | acadêmica |
| [OpenAdapt](https://github.com/OpenAdaptAI/OpenAdapt) | Referência de gravação+privacidade local — telas 03/13 | MIT |
| [pywinauto](https://github.com/pywinauto/pywinauto) / [Python-UIAutomation](https://github.com/yinkaisheng/Python-UIAutomation-for-Windows) | Identidade do elemento via acessibilidade Windows | BSD/MIT |
| [FlaUI](https://github.com/FlaUI/FlaUI) | UIA2/UIA3 em .NET (alternativa à identidade) | MIT |
| [AALpy](https://github.com/DES-Lab/AALpy) | Aprendizado de autômatos (RPNI, EDSM, k-tails) para a máquina de estados — tela 07 | MIT |
| [screenshot-to-code](https://github.com/abi/screenshot-to-code) | Referência de print→HTML para a réplica — tela 08 | MIT |
| [SikuliX](https://github.com/RaiMan/SikuliX1) / OculiX | Automação por imagem (inspeção) | MIT (arquitetura antiga) |
| [OmniParser](https://github.com/microsoft/OmniParser) | Print → lista de elementos (pesquisa ficou sem ele; conflito de licença na página — conferir antes) | a conferir |

## 3. Buracos declarados no doc (não fingir que estão fechados)

- Leitor de rótulos sem OCR de fora (caminho do Escriba) não existe.
- Biblioteca de componentes e interpretador da réplica só cobrem programas "de formulário"; editores com algoritmo próprio ficam parecidos (3 divergências no teste).
- Efeitos >1 s esperam o motor do item 15; captura/limpeza de segredos do item 25 não unificada.
- Formato único de regra com PLAYER e Chatbot só proposto.
- Todos os números das telas são exemplo — nada medido de verdade.
