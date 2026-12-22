# Visão do RIP: __MSG_app_name__ × BAIXAR VIDEOS - Navegador

2026-12-22T03:32:38.434Z · página https://ftr.rocketseat.com.br/jornada/agentes-e-automacao/sala/infraestrutura-n-8-n-profissional/grupo/infraestrutura-n8n-profissional/aula/configurando-o-servidor-e-dominio · 5 itens

## Lacunas (14)
- **lista** · componente: fechar (“Perto”)
- **item** · componente: fechar (“Perto”)
- **reprodutor** · componente: pausar (“Pausar”)
- **reprodutor** · componente: mudo (“Mudo”)
- **reprodutor** · componente: tempo (“0:02”)
- **reprodutor** · componente: progresso (“Carregado: 100.00%”)
- **reprodutorDepois** · componente: pausar (“Tocar”)
- **reprodutorDepois** · componente: mudo (“Mudo”)
- **reprodutorDepois** · componente: tempo (“0:01”)
- **reprodutorDepois** · componente: progresso (“Carregado: 100.00%”)
- **reprodutor** · comportamento: pausar — esperado {"pausado":[false,true],"tempo":[4.56,4.57]}
- **reprodutor** · comportamento: mudo — esperado {"mudo":[false,true]}
- **reprodutor** · comportamento: volume — esperado {"mudo":[true,false],"volume":[1,0.51]}
- **reprodutor** · comportamento: proximo → pausado — esperado [true,false]

## Componentes por tela
| tela | original | minha |
|---|---|---|
| lista | abrir, ajuda, baixar, buscar, fechar, limpar, link, qr, reproduzir, selecionar, tema, tv | abrir, baixar, buscar, limpar, link, qr, recarregar, reproduzir, selecionar, tema, tv |
| item | abrir, ajuda, baixar, buscar, fechar, limpar, link, qr, reproduzir, selecionar, tema, tv | abrir, baixar, buscar, limpar, link, qr, recarregar, reproduzir, selecionar, tema, tv |
| reprodutor | abrir, ajuda, anterior, baixar, buscar, fechar, limpar, link, mudo, pausar, progresso, proximo, qr, reproduzir, selecionar, tema, tempo, tv, video | abrir, anterior, baixar, buscar, fechar, limpar, link, proximo, qr, recarregar, reproduzir, selecionar, tema, tv, video |
| reprodutorDepois | abrir, ajuda, anterior, baixar, buscar, fechar, limpar, link, mudo, pausar, progresso, proximo, qr, reproduzir, selecionar, tema, tempo, tv, video | abrir, anterior, baixar, buscar, fechar, limpar, link, proximo, qr, recarregar, reproduzir, selecionar, tema, tv, video |
| qr | abrir, ajuda, baixar, buscar, fechar, limpar, link, qr, reproduzir, selecionar, tema, tv | abrir, baixar, buscar, fechar, limpar, link, qr, recarregar, reproduzir, selecionar, tema, tv |

## O que cada controle muda
| controle | original | minha |
|---|---|---|
| pausar | {"pausado":[false,true],"tempo":[4.56,4.57]} | "—" |
| mudo | {"mudo":[false,true]} | "—" |
| volume | {"mudo":[true,false],"volume":[1,0.51]} | "—" |
| proximo | {"pausado":[true,false],"tempo":[4.57,1.22],"src":["44559dcd-6f51-4ce3-81a3-bd92c96e8eef","ed015979-3403-47a1-b5d6-e05e2e245585"],"texto":["1/5","2/5"]} | {"tempo":[4.68,1.27],"src":["v2.m3u8","v1.m3u8"],"texto":["1/3","2/3"]} |
| anterior | {"tempo":[1.22,1.23],"src":["ed015979-3403-47a1-b5d6-e05e2e245585","c9c0f45d-324b-490f-9dd3-9d50d84a3eb2"],"texto":["2/5","1/5"]} | {"tempo":[1.27,1.26],"src":["v1.m3u8","v2.m3u8"],"texto":["2/3","1/3"]} |
| progresso | {"pausado":[false,true]} | "—" |

Capturas de cada tela nesta pasta (o-*.png = original, m-*.png = minha).