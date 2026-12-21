# Dossiê RIP — Video Hunter Downloader – Download de vídeos v1.0

- Origem: loja oficial · Manifest V3
- Licença: Extensão de loja, código minificado e sem licença aberta declarada: só estudo. Reproduzir o COMPORTAMENTO com código próprio; não copiar o código.
- Arquivos: 156 (5.1 MB) · código lido: 3.7 MB

## Permissões
- `tabs` — lê URL e título das abas
- `storage`
- `unlimitedStorage`
- `scripting` — injeta código nas páginas
- `offscreen`
- `webRequest` — vê todas as requisições de rede
- `notifications`
- `downloads` — baixa arquivos
- acesso a **todos os sites**

## Motor
- Farejador de rede: todo cabeçalho de resposta passa por onHeadersReceived; o Content-Type/extensão decide se é mídia (MP4, WebM, HLS, DASH).
- Reenvio com cabeçalhos da página (Referer/Origin) para o servidor de mídia aceitar o download.
- Lê a playlist mestre HLS e lista as qualidades (#EXT-X-STREAM-INF).
- Baixa a chave #EXT-X-KEY e decifra segmentos AES-128 (clear key, sem DRM).
- Interpreta manifestos DASH (SegmentTemplate) e monta a lista de segmentos.
- Junta os segmentos .ts e converte para MP4 dentro do navegador (mux.js).
- Monta o arquivo final num documento offscreen (Blob) porque o service worker MV3 não cria Blob URL.
- Extratores específicos por site: youtube, vimeo, tiktok, instagram, facebook, twitter, twitch, dailymotion, soundcloud, vk.com, loom, wistia.
- Reconhece mídia com DRM para avisar que não baixa (não quebra DRM).

## Módulos
- `js/video.js` (1687 KB) — módulo · APIs: MediaSource (MSE), Blob URL · libs: Video.js (player), VHS http-streaming (Video.js), m3u8-parser, mpd-parser, mux.js (TS→MP4), dash.js, Chromecast SDK
- `js/background.js` (777 KB) — service worker (motor em segundo plano) · APIs: rede · onHeadersReceived (fareja Content-Type), rede · onBeforeRequest, rede · onBeforeSendHeaders (altera cabeçalhos), rede · onCompleted, downloads do navegador, documento offscreen (blobs/áudio), injeção de script (scripting), notificações, Blob URL · libs: mime-db
- `js/vendor.js` (395 KB) — biblioteca empacotada · APIs: Blob URL · libs: mime-db
- `js/react.js` (253 KB) — biblioteca empacotada · APIs: documento offscreen (blobs/áudio) · libs: React
- `js/content.js` (246 KB) — script de conteúdo (roda dentro das páginas) · libs: mime-db
- `js/common.js` (102 KB) — módulo · APIs: documento offscreen (blobs/áudio) · libs: Video.js (player)
- `js/popup.js` (101 KB) — janela do botão (popup) · APIs: downloads do navegador
- `js/shared.js` (90 KB) — módulo · APIs: downloads do navegador, documento offscreen (blobs/áudio), injeção de script (scripting), Blob URL
- `vendor/chromecast/sender.js` (49 KB) — biblioteca empacotada · libs: Chromecast SDK
- `js/player.js` (38 KB) — player de prévia
- `vendor/chromecast/framework.js` (35 KB) — biblioteca empacotada · libs: Chromecast SDK
- `js/policy.js` (16 KB) — módulo
- `js/offscreen.js` (3 KB) — documento offscreen · APIs: documento offscreen (blobs/áudio)
- `html/player.html` (1 KB) — player de prévia
- `html/popup.html` (1 KB) — janela do botão (popup)
- `html/policy.html` (1 KB) — módulo
- `html/offscreen.html` (0 KB) — documento offscreen · APIs: documento offscreen (blobs/áudio)

## Mídia suportada
- HLS (.m3u8)
- HLS com variantes de qualidade
- HLS por faixa de bytes
- HLS cifrado AES-128
- DASH (.mpd)
- MP4 progressivo
- WebM
- Áudio MP4/AAC
- DRM (Widevine/EME)

## Sites com tratamento específico
youtube (52), vimeo (21), tiktok (18), instagram (27), facebook (24), twitter (38), twitch (8), dailymotion (4), soundcloud (9), vk.com (3), loom (6), wistia (5), ted.com (3), coub (3), youku (5)

## O que sai do computador
- Google Analytics (2 ocorrências)

## Aula — Como funciona: Video Hunter Downloader – Download de vídeos
- 1 · Identidade: Video Hunter Downloader – Download de vídeos (Video Hunter) v1.0, Manifest V3, origem loja oficial.
- 2 · Permissões: tabs, storage, unlimitedStorage, scripting, offscreen, webRequest, notifications, downloads + acesso a todos os sites. tabs = lê URL e título das abas; scripting = injeta código nas páginas; webRequest = vê todas as requisições de rede; downloads = baixa arquivos.
- 3 · Onde roda: service worker js/background.js · 1 script(s) de conteúdo · popup html/popup.html?mode=static · painel lateral html/popup.html?mode=responsive.
- 4 · Motor: Farejador de rede: todo cabeçalho de resposta passa por onHeadersReceived; o Content-Type/extensão decide se é mídia (MP4, WebM, HLS, DASH). Reenvio com cabeçalhos da página (Referer/Origin) para o servidor de mídia aceitar o download. Lê a playlist mestre HLS e lista as qualidades (#EXT-X-STREAM-INF). Baixa a chave #EXT-X-KEY e decifra segmentos AES-128 (clear key, sem DRM). Interpreta manifestos DASH (SegmentTemplate) e monta a lista de segmentos. Junta os segmentos .ts e converte para MP4 dentro do navegador (mux.js). Monta o arquivo final num documento offscreen (Blob) porque o service worker MV3 não cria Blob URL. Extratores específicos por site: youtube, vimeo, tiktok, instagram, facebook, twitter, twitch, dailymotion, soundcloud, vk.com, loom, wistia. Reconhece mídia com DRM para avisar que não baixa (não quebra DRM).
- 5 · Bibliotecas empacotadas: Video.js (player), VHS http-streaming (Video.js), m3u8-parser, mpd-parser, mux.js (TS→MP4), dash.js, Chromecast SDK, mime-db, React.
- 6 · O que sai do computador: Google Analytics (2 ocorrências).
- 7 · Para reproduzir com código próprio: farejador webRequest → classificador de mídia → parser HLS/DASH → baixador de segmentos com cabeçalhos da página → junção (TS/MP4) em offscreen → chrome.downloads.
- 8 · Limite ético e legal: sem quebra de DRM, respeitar termos dos sites; licença: Extensão de loja, código minificado e sem licença aberta declarada: só estudo. Reproduzir o COMPORTAMENTO com código próprio; não copiar o código.

## Receita de reprodução (código próprio)
| peça | como | o original tem |
|---|---|---|
| Farejador de rede | chrome.webRequest.onHeadersReceived com <all_urls>, classificar por Content-Type e extensão, guardar por aba | sim |
| Contador no ícone | chrome.action.setBadgeText por aba com o número de mídias achadas | sim |
| Parser HLS | ler #EXTM3U, variantes (#EXT-X-STREAM-INF: BANDWIDTH/RESOLUTION), segmentos (#EXTINF), chaves (#EXT-X-KEY) | sim |
| Parser DASH | ler MPD: Representation, SegmentTemplate (media/initialization/$Number$/$Time$) | sim |
| Decifrar AES-128 | crypto.subtle.decrypt AES-CBC com IV do #EXT-X-KEY ou do número do segmento | sim |
| Junção dos segmentos | concatenar .ts (válido) ou remuxar para MP4; montar Blob em documento offscreen | sim |
| Cabeçalhos da página | declarativeNetRequest (MV3) para Referer/Origin nas requisições da extensão | sim |

## Grafo de aprendizado
- 17 nós · 16 arestas (rip-learning-graph/1)