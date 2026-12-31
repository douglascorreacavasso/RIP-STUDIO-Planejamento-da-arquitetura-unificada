# Continuação de objetivos e disposição responsiva (RIP)

Candidato somente de renderer. Preserva as APIs IPC, a fila, a correlação, o perfil, o histórico e as regras de autorização. O ramo-base não contém o overlay completo do aplicativo instalado; por isso este commit acrescenta uma correção isolada, **não** substitui a árvore do programa remoto.

- Nome do projeto abre a ficha e a conversa; Continuar não navega.
- Consulta a fila nativa; para uma solicitação preparada e elegível, usa a seleção de projeto e o planejador nativos, registra recibo; não aplica alterações e não cria nova tarefa.
- Se já há trabalho, dúvida, plano pronto, HOLD, fonte ausente, fila ambígua ou resultado incerto, mostra a razão; a aprovação Fazer e autorizações específicas permanecem manuais.
- Dois botões de mesma altura/largura, com 8px de separação; spinner real durante chamada, sem proclamar execução.
- Rotinas históricas pendentes registradas preservam diálogo nativo de confirmação. Não restarta software ou tarefas por si só.

## Aplicação controlada

Conferir SHA-256 pré-imagem de cada arquivo no MANIFEST.json na instalação local. Se qualquer hash divergir, não aplicar. Aplicar CONTINUAR.patch em staging, conservar bytes de EOL quando necessário, verificar SHA-256 pós-imagem; instalar somente com a interface fechada normalmente e cópia reversível dos três arquivos. Não tocar nos dados do perfil e não iniciar nenhum objetivo real para QA.

Teste: copiar a versão resultante de rip-project-dialogue-view.js e o script de teste para uma pasta isolada nova; definir RIP_CONT_STAGE para a pasta e RIP_SOURCE_DIR para a árvore src nativa. Executar Node test-rip-continuar.cjs (requer CCS local com pin e dependências RIP já existentes). Usa uma fonte HTML sintética, CCS, fila/correlação e ME.planejar reais, sem passar por Fazer. O teste de Chromium usa a função start() e controle exatos extraídos do candidato, IPC mockado e CSS real; valida duas larguras. Resultados detalhados em QA.json. Não é uma homologação da janela instalada, nem certificação de todos os projetos reais.