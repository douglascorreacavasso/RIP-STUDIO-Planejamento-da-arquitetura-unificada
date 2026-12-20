# Rodada — Tema visual das telas do documento (0.2.0-alpha.3)

Data: 20/12/2026 · Base: telas de protótipo 01–14 do caderno nº 43 (`43 - RIP---replica-imagem-programas.docx`, DOCUMENTA-O-BASE, imagens image72–image85) e mapa de navegação do documento.

## O que foi aplicado
- **Tema**: fundo azul-marinho com brilhos radiais, painéis e cards com efeito vidro (`backdrop-filter`), cantos arredondados e sombra suave — conforme as telas 01–14.
- **Barra de abas superior** com os nomes do desenho: Início, Gravar, Quadro, Ação→efeito, Perguntas, Regras, Réplica, Teste, Melhorias, Grafo, Exportar, Config., Ajuda — mais as telas novas desta rodada (Clonador, GitHub). Aba ativa destacada em azul; título da janela acompanha a tela.
- **Cabeçalho** com logotipo, nome "RIP Studio — Réplica de Programas" e pílula "projeto local · grafo de aprendizado ativo".
- **Badges de confiança** nas cores do protótipo: verde (certo), amarelo (conferir), vermelho (chute), âmbar (base).
- **Barra de status inferior** escura e fina, estilo da tela 01.
- O menu lateral completo (todas as ferramentas) foi preservado ao lado da nova barra de abas; nenhum teste ou motor foi alterado.

## Mapeamento aba → tela existente
Início→home · Gravar→Clonagem local (pasta) · Quadro→Mimetismo por imagem · Ação→efeito→Editor gráfico de fluxo · Perguntas→Companion · Regras→Aprendizado experimental (regras/evidências) · Réplica→Estúdio de código · Teste→QA/regressão · Melhorias→Benchmark · Grafo→Grafo de aprendizado · Exportar→Biblioteca · Config.→Cofre · Ajuda→Documentação automática.

## Evidências e limites
- Suíte completa reexecutada após a mudança (33/33 no ambiente de desenvolvimento, incluindo os novos módulos).
- Conforme o próprio caderno nº 43, as imagens são **protótipo de tela proposto pelo Claude** ("o programa ainda não existe... protótipo de tela") — a implementação atual cobre a estrutura visual e a navegação; as funcionalidades específicas de gravação de janela do desenho (captura por janela do Windows, correlação de cliques) permanecem fora do escopo desta rodada e seguem registradas como próximas validações no documento nº 57.
