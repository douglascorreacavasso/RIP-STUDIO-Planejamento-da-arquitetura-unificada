# Registro de validação alpha

Base: repositório novo contendo somente .gitattributes, commit ee631ac12779880310deaeed5bcfcdfc072dbe68. Escopo: criação inicial, não release. Referência original: README e raiz consultados, sem aplicação operacional encontrada.

- G0: requisitos levantados e publicação de código inicial autorizada.
- G1/G2: 24 casos do núcleo executados no V8 isolado, todos aprovados; evidências JSON. Comando de reprodução Node: npm test (não executado neste ambiente).
- G3: regressão do núcleo incluída, sem baseline funcional anterior no novo repositório. Não prova preservação de acervo externo.
- G4/G5: revisão parcial do desenho de segurança; Electron, navegador, dependências, GPU, builds e UI não testados. Portões de produção bloqueados.
- G6: candidato a publicação, verificar commit e árvore remota; rollback por revert do commit inicial sem force push.

Não houve campanha PTSA de milhares de ciclos, agentes reais, captura visual ou benchmark. Não inventar evidências. Próximo checkpoint: executar npm install/test/start, E2E, testar extensão em site local e compilar instalador por plataforma.

## Alpha.2
Consultar RODADA-ALPHA2.md e evidencias-alpha2.json; esta rodada não substitui os bloqueios de homologação anteriores.

## Alpha.3
Consultar RODADA-ALPHA3.md e evidencias-alpha3.json. Sem homologação de produção.
