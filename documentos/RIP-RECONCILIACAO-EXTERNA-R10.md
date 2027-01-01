# RIP: reconhecimento de capacidade externa R10

Módulo candidato aditivo para o processo principal. Quando um programa já produziu prova verificável, o RIP pode registrar **uma capacidade**, sem repetir operação nem fechar o objetivo inteiro. Exemplo sintético: trabalho USB independente concluído no programa anfitrião, alvos térmicos zero e hashes da instalação conferidos. Não é equivalência funcional total de OctoPrint, prova dimensional ou autorização de hardware.

O host nativo deve fornecer catálogo revisado e fixado, raízes canonizadas, hashes de arquivos, escopo (projeto, estudo, revisão, capacidade), verificador e diálogo nativo. Nunca receber evidência, caminhos ou autoridade do renderer. A adoção verifica novamente a revisão e o recibo depois do consentimento, usa lock e grava ledger separado. Duplicata devolve recibo já registrado. Nenhuma chamada de execução, autorização ou impressão existe neste módulo. Revisão nova ou prova divergente exige revisão explícita.

Integração: o repositório padrão não possui o mesmo diálogo/IPC da instalação posterior. A função registerExternalCapabilityIPC e o adaptador renderExternalCapability são pontos de entrada candidatos para uma composição futura com preload autorizado. Não há roteamento automático nem alteração do app principal, da fila existente ou de instaladores. Testes usam apenas fixtures sintéticas e um host IPC simulado; QA Electron local do protótipo não é alegado como CI do módulo genérico.

Teste: node --test testes/external-capability-r10.test.cjs. Nenhuma conta, caminho de usuário, recibo real, projeto privado ou hash de evidência real é publicado.
