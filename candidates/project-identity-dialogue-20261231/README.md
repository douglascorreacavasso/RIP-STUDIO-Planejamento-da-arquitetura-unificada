# Candidato: identidade canônica, retomar, diálogo e atualização de projetos

## Escopo
Overlay fonte de sete arquivos; não altera os fontes da branch-base porque a revisão remota não contém as dependências nativas mais recentes do runtime. O Git é a fonte de código; este pacote preserva o patch verificável para conciliação, não é um instalador nem prova integração completa na branch.

- Agrupa fichas por declaração explícita de origem do código, nunca só por nome. Preserva IDs, operações, objetivos e recibos de cada ficha.
- Vincula snapshot de trabalho por seleção explícita: manifesto com SHA-256 e hash Git dos arquivos, verificação de fechamento do inventário, confirmação, raiz da instalação separada e bloqueio de colisões/execução concorrente.
- Continuar abre a mesa nativa por objetivo; a preparação local não é entrega comprovada.
- Recarregar lê de novo casos, vínculo e fases persistidas; ícone de atualização fica junto ao título.
- Inclui parser determinístico R2 de linguagem mais flexível e validação de entradas. Não adiciona modelo externo.

## Aplicação futura
1. Concilie os sete arquivos de runtime e suas dependências com a fonte canônica do projeto. Confirme SHA-256 dos baselines previstos em MANIFEST.json; se não forem exatos, pare e revise a divergência.
2. A partir do diretório src da base equivalente, revise o diff e aplique runtime-src-overlay.patch em uma cópia de trabalho. O patch é textual; diferenças CRLF/LF impedem comparação byte-a-byte e devem ser tratadas expressamente, não ignoradas.
3. Rode os testes nativos (correlação/CCS, integração de mesa, renderer e fluxos com fixtures) em ambiente isolado. Preserve perfis de produção; confirme visualmente e não faça commit de dados de usuário.
4. Execute `node test-synthetic.cjs` nesta pasta para verificar o módulo de identidade isolado. Os arquivos rip-project-links.cjs e progresso-rip.cjs aqui são demonstradores do candidato, não mecanismos carregados automaticamente.

## Evidência e limites
Candidato foi validado localmente no runtime equivalente: 22 testes de agrupamento/vínculo, contrato de continuação nativo em fixture, recarga de renderer com mudança de fase/agrupamento e bloqueio de duplicação concorrente. Parser R2 teve 129 casos de intenção/serviço e 30 casos de correlação reportados pela frente responsável. O aplicativo foi reaberto e a UI mostrou grupo único, botão Continuar e atualização junto ao título. Não há alegação de que todo projeto tenha sido concluído, de que o snapshot seja o produto instalado, nem de que a branch remota execute o runtime completo. 
Os 20 testes portáveis usam apenas fixtures sintéticas. Nenhum perfil, histórico, nome de usuário, caminho privado, recibo de atividade ou ID de projeto real foi publicado.
