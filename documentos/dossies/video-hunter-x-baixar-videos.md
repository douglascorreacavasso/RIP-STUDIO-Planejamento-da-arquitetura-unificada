# Comparação de motores — RIP

- Original: Video Hunter Downloader – Download de vídeos v1.0
- Minha: BAIXAR VIDEOS - Navegador v0.6.0

**Diferenças que explicam a falha: Acesso a todos os sites + Farejador de rede sempre ligado**

| peso | aspecto | original | minha | efeito | correção |
|---|---|---|---|---|---|
| 3 | Acesso a todos os sites | host_permissions <all_urls> desde a instalação | só os sites liberados (opcional, pedido na hora) | No Manifest V3 o webRequest só mostra requisições para hosts com permissão. O vídeo quase sempre vem de outro domínio (CDN do player, ex.: *.pandavideo.com.br), então o meu não enxerga a playlist .m3u8. | Oferecer um modo que peça <all_urls> (opcional, com consentimento) e observe a CDN do player, não só o domínio da página. |
| 3 | Farejador de rede sempre ligado | webRequest obrigatório, ouvinte registrado no início do service worker | webRequest opcional; só liga quando o usuário ativa a análise | A playlist mestre é pedida quando a página carrega. Se o farejador só liga depois (ao abrir o popup), essa requisição já passou e nunca é vista. | Gravar por aba desde o carregamento (modo caçador persistente em storage.session) e limpar ao trocar de página. |
| 2 | Sessão com prazo | sem prazo | sessão de 10 min ligada à mão | Depois do prazo ou ao recarregar, a lista some. | Manter a gravação enquanto a aba existir no modo caçador. |
| 2 | Players dentro de iframe | aceita qualquer frameId | filtra frameId 0 / origem da página em parte do código | Players embutidos (iframe de outra origem) ficam de fora da contagem. | Aceitar todos os quadros da aba para manifestos; usar a origem só como rótulo. |
| 1 | Script em todos os quadros | content_scripts all_frames: true | só o documento principal | Vídeos em iframes não aparecem na varredura da página. | all_frames: true (ou injeção sob demanda em todos os quadros). |

## Iguais nos pontos medidos
- Qualidades com tamanho
- Montar o arquivo no navegador
- HLS com chave AES-128
- DASH

## Aula
- Por que a Video Hunter acha o vídeo e a BAIXAR VIDEOS - Navegador não:
- 1 · Acesso a todos os sites: No Manifest V3 o webRequest só mostra requisições para hosts com permissão. O vídeo quase sempre vem de outro domínio (CDN do player, ex.: *.pandavideo.com.br), então o meu não enxerga a playlist .m3u8. Correção: Oferecer um modo que peça <all_urls> (opcional, com consentimento) e observe a CDN do player, não só o domínio da página.
- 2 · Farejador de rede sempre ligado: A playlist mestre é pedida quando a página carrega. Se o farejador só liga depois (ao abrir o popup), essa requisição já passou e nunca é vista. Correção: Gravar por aba desde o carregamento (modo caçador persistente em storage.session) e limpar ao trocar de página.
- 3 · Sessão com prazo: Depois do prazo ou ao recarregar, a lista some. Correção: Manter a gravação enquanto a aba existir no modo caçador.
- 4 · Players dentro de iframe: Players embutidos (iframe de outra origem) ficam de fora da contagem. Correção: Aceitar todos os quadros da aba para manifestos; usar a origem só como rótulo.
- 5 · Script em todos os quadros: Vídeos em iframes não aparecem na varredura da página. Correção: all_frames: true (ou injeção sob demanda em todos os quadros).