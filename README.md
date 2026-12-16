# RIP Studio — 0.1.3-alpha.4

**Autor: Douglas Corrêa Cavasso.** Aplicação desktop local em desenvolvimento, separada do [RIP original](https://github.com/douglascorreacavasso/RIP---replica-imagem-programas), que permanece intacto. Não é uma versão homologada.

## Executar como desenvolvedor

Pré-requisitos: Node.js compatível com Electron, npm e acesso à internet para instalar dependências. Em pasta de trabalho autorizada:

```sh
npm install
npm test
npm start
```

Para gerar candidato de instalação na plataforma correspondente: `npm run dist`. Receitas presentes; nenhum instalador foi gerado ou testado nesta rodada. Não executar código importado automaticamente. A extensão Chrome/Edge é experimental e deve ser carregada localmente conforme o manual.

## Documentação
- [Arquitetura detalhada](documentos/ARQUITETURA.md)
- [Manual](documentos/MANUAL.md)
- [Catálogo de células](documentos/CELULAS.md)
- [Roadmap e paridade](documentos/ROADMAP.md)
- [Evidências](documentos/evidencias-core.json)
- [Academia: índice dos 56 programas](tutoriais/catalogo.json)
- [Protocolo universal](https://github.com/douglascorreacavasso/DOCUMENTA-O-BASE/blob/main/PROTOCOLO.md) e [PTSA](https://github.com/douglascorreacavasso/DOCUMENTA-O-BASE/blob/main/PTSA_PROTOCOLO_V1.0.md).

## English
Local desktop development alpha. The pure workflow core has isolated JavaScript tests. Electron UI, browser extension, packaging, full automation parity, neural training and detailed program-specific lessons are not yet verified. No production binaries.

Licença do projeto: aguarda decisão do autor; dependências mantêm suas licenças. Não há autorização implícita de reutilização de software de terceiros.

## Incremento alpha.2
Editor gráfico experimental com ligações, arraste e layout salvo; 21 tipos escalares; exportação JS de DAG, simulação de cenários e memória opcional de totais. Veja [registro da rodada](documentos/RODADA-ALPHA2.md). Não executa código arbitrário, não há paridade n8n nem build homologado.

## Alpha.3
Modo sob demanda opcional, comparação de execução, grafo tipado de evidências, detecção de regiões contrastantes, classificação de pasta. Leia [rodada](documentos/RODADA-ALPHA3.md). Sem homologação de UI.

## Alpha.4
Agenda local, eventos manuais, fila serializável, memória experimental de topologias e contadores. [Relatório](documentos/RODADA-ALPHA4.md). Não é serviço externo nem aprendizado neural.

## Alpha.6 — Academia
Cursos iniciais de ORIGAMI, NexSQL, MRC, CIS e ORFEU, com 25 unidades e quizzes. Os 56 programas seguem catalogados. Veja [rodada alpha.6](documentos/RODADA-ALPHA6.md). Não equivale a homologação de cursos completos.
