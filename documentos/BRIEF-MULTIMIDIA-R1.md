# Dossiê multimídia R1 candidato
Entrada localizada em src/interface/project-brief.html. Permite objetivo textual livre e anexos explicitamente selecionados. Calcula SHA-256 local; não copia arquivos, não executa código, não acessa rede, não altera userData. Exporta manifesto rip.project-brief.v1 e recibo rip.project-receipt.v1 com status queued, que pode ser importado manualmente no registro candidato separado. Não é confirmação de execução de projeto. Conteúdo fica na origem; hashes permitem verificar os mesmos bytes posteriormente.
## Experimento real com motores RIP
Em duas imagens sintéticas de 160×100 de robô fictício, RIPVision.regions e RIPTracking.track em cena integral detectaram uma única região de 66,25% da largura e 100% da altura. Recorte manual do visor de 60×30 isolou duas regiões oculares e uma boca, três tracks ao longo de dois quadros. Isso não valida a análise de vídeo enviado pelo usuário. O fluxo futuro precisa de anotações espaciais hierárquicas e evidência de abstinência antes de produzir resultados.
## Limites
A candidata apenas cadastra tarefa e referências. Ainda não está integrada ao registro dinâmico, ao fluxo de programação automatizada, nem instalada. Não produz pacote final do EMOTION, não infere emoções de pessoas, não importa arquivos sem seleção.

Campos de proposta compatíveis conceitualmente com o contrato histórico HIP: objetivo, linguagem, arquivo alvo, critérios e interface, sem alegar compatibilidade executável com a API Python.

## Integração futura no estúdio Electron
Como main.cjs bloqueia will-navigate, a bancada expõe RIPProjectBriefUI.mount(container), para o roteador interno existente chamar após carregar src/core/project-brief.js e src/interface/project-brief.js. Nenhuma exceção à política de navegação é necessária. O contrato Python histórico encontrado em cópia de recuperação contém pedido(clone_id,dados), programa, estados e ações, critérios, teste e interface. Este manifesto JSON preserva metadados e fila sem acionar o service legado e não implementa geração de estados/ações.

## Candidata cumulativa alpha.10
Base: registro f0682376 e harness final 4f4dac26; portados seletivamente os módulos de brief 8a52e6d5. O histórico legado e a interface atual são preservados. Campo evidence do recibo é limitado a 1000 caracteres e uma linha, manifesto mantém todos os hashes. Registro requer escolha de diretório explícita.
Análise RIP via IPC: duas imagens sintéticas marcadas pelo operador, ROI em pixels, limite por imagem 512×512, processamento local por RIPVision e RIPTracking. Registra status interno rip-analysis sem homologar o programa, retorna contagens de regiões/tracks e abstém quando ambíguo. Nenhuma câmera, rede ou código importado é executado.
