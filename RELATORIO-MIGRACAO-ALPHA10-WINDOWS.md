# Ensaio Windows: Alpha7 existente → Alpha10 piloto
Status: pré-instalação; Alpha7 e seu perfil original preservados. Não homologado para substituir Alpha7.

## Evidência
- Backup e restauração em cópias locais: 337 arquivos da instalação e 54 arquivos do perfil, todos verificados byte a byte. Um marcador Chromium/LevelDB `LOCK` de zero bytes foi omitido. Nenhum dado de usuário foi publicado.
- Comparação de `src/` com BOM e CRLF normalizados: 87 arquivos comuns; nenhum só na Alpha7; 30 só na Alpha10; 16 fontes mudadas. `neural.js`, `companion.js` e `ast.js` são idênticos. Não foi necessário sobrepor os módulos Alpha10 com os antigos. Diferenças principais: indexação/reversão de oficina, dossiês de extensão, fusão do grafo, telas do estúdio, Aula Viva e caso Unity. Não equivale a uma certificação visual de todas as funções.
- Electron no perfil descartável: grafo real lido com 75 eventos pela Alpha7, os mesmos 75 pela Alpha10, e 75 após fusão repetida. Objetos iguais; checkpoint legível pela Alpha7. A inicialização Alpha10 em outro perfil descartável mostrou 9 abas e IPC do grafo sem erro no teste de fumaça.
- Regressão: 13 de 14 suítes selecionadas verdes; Unity 49/50. A asserção antiga exige `GetComponentInParent<Heroi>()`; a fonte local Alpha10 passou a medir presença por posição, conservando `TakeDamage`. Sem rodar o jogo real, isso não comprova equivalência e a asserção não foi silenciada.
- O bootstrap piloto usa produto, diretório e perfil separados. Inno usa AppId próprio, instalação por usuário e não apaga perfil ao desinstalar. Não migra automaticamente dados, nem atualiza Alpha7; a reexecução só se destina ao mesmo piloto.

## Reprodução
1. Prepare um pacote Windows revisado do código candidato e de dependências oficiais; copie a distribuição para `instaladores/distribuicao`. Não misture perfil, histórico, cache ou credenciais com a distribuição.
2. No pacote, copie `alpha10-piloto-bootstrap.cjs` para `resources/app/piloto.cjs` e aponte `package.json.main` para ele; use nome de produto piloto e executável `RIP Studio Alpha10.exe`. O bootstrap é usado apenas pelo pacote experimental.
3. Compile `alpha10-piloto.iss` no Inno Setup 6. Não altere o instalador existente. Antes de homologar, valide o jogo real, a distribuição final e os fluxos críticos da Alpha7.
