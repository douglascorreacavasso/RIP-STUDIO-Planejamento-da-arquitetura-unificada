# RIP R4 — affordance de instalação

Feedback real: o comando pré-preenchido era um input estilizado como botão, sem ação ao clique. Substituído por botão primário semântico; o texto opcional é recolhido, identificado e tem envio por Enter e botão. A execução mostra status acessível, erros e, quando há diferenças, pede confirmação explícita. O plano real 0.7.7 conferiu 40 arquivos, sem alteração. A ativação permanece no gerenciador oficial do Opera.

Regra de regressão: função de ação precisa ser acionável no ponto de entrada visual, com feedback; campos editáveis não devem simular botões. Verificar foco, controle semântico, rótulo, estado, entrada por teclado, cancelamento e resultado. Primeira bateria 10/11 revelou campo recolhido com caixa de layout; após CSS revisado, 11/11 no Electron nativo. Não comprova ativação no Opera.
