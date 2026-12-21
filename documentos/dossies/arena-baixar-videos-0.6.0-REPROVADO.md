# Arena RIP — extensao-navegadores

Gabarito (gravado pela extensão original no navegador): **Infraestrutura n8n profissional | Agentes e Automação | Rocketseat** · CDN vz-dc851587-83d.b-cdn.net · 5 qualidades

| qualidade | frame | tipo | duração | tamanho original |
|---|---|---|---|---|
| 240p | 274 | other | 435 s | 12.4 MB |
| 1080p | 274 | other | 435 s | 55.5 MB |
| 360p | 274 | other | 435 s | 18.1 MB |
| 720p | 274 | other | 435 s | 39.1 MB |
| 480p | 274 | other | 435 s | 26.1 MB |

## Resultado: REPROVADO

- ✔ service worker liga sem erro
- ✖ permissão de rede desde a instalação (sem pedir nada) — webRequest não está nas permissões obrigatórias do manifest
- ✖ acesso ao domínio do vídeo (vz-dc851587-83d.b-cdn.net)
- ✖ farejador ligado ao iniciar, sem popup e sem clique — nenhum ouvinte de rede registrado ao iniciar
- ✖ achou as 5 qualidades da página — 0/5
- ✖ leu cada qualidade e o tamanho bate com o original (±12%) — 240p esperado 12.4 MB; 1080p esperado 55.5 MB; 360p esperado 18.1 MB; 720p esperado 39.1 MB; 480p esperado 26.1 MB
- ✖ terminou dentro do prazo — 30026 ms
- ✖ número no ícone — sem número no ícone
- ✔ não forçou Referer de outro site