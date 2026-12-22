# Bancada de estresse · autocura

2026-12-22T04:50:50.534Z · 50000 cenários · 5 ciclos · 12 núcleos · 03s

| ciclo | consertou (possíveis) | classificou | explicou (impossíveis) | tentativas |
|---|---|---|---|---|
| 1 | 99.0% | 100.0% | 100.0% | 1.95 |
| 2 | 95.7% | 99.9% | 100.0% | 1.93 |
| 3 | 94.7% | 99.9% | 100.0% | 1.85 |
| 4 | 97.7% | 99.9% | 100.0% | 1.85 |
| 5 | 95.2% | 99.9% | 100.0% | 1.89 |

## Prova em 10000 cenários novos
- sem aprender (ordem fixa): consertou 97.5%, 1.94 tentativas
- com a política aprendida: consertou 97.5%, 1.94 tentativas

## Pontos fracos que sobraram
- **conserto de "hash"** (71.2%)
  - Arquivo corrompido: \\servidor\compartilh · tentou restaurar-git:0,procurar-locais:0,baixar-oficial:0,restaurar-git:0,procurar-locais:0,baixar-oficial:0
  - Falha no passo: Arquivo corrompido: \\servidor\compartilhado\obra\mods\_terceiros\Plugin.cs · tentou restaurar-git:0,procurar-locais:0,baixar-oficial:0,restaurar-git:0,procurar-locais:0,baixar-oficial:0
  - O pacote config.ini não confere (SHA-256 diferente). Não instalei. · tentou restaurar-git:0,procurar-locais:0,baixar-oficial:0,restaurar-git:0,procurar-locais:0,baixar-oficial:0
- **conserto de "arquivo-ausente"** (89.0%)
  - ENOENT: NO SUCH FILE OR DIRECTORY, OPEN '\\SERVIDOR\COMPARTILHADO\OBRA\ESPELHO_SITE.PY' · tentou procurar-locais:0,restaurar-git:0,baixar-oficial:0,regenerar:0,procurar-locais:0,restaurar-git:0,baixar-oficial:0,regenerar:0
  - Cannot find file \\servidor\compartilhad · tentou procurar-locais:0,restaurar-git:0,baixar-oficial:0,regenerar:0,procurar-locais:0,restaurar-git:0,baixar-oficial:0,regenerar:0
  - Falha no passo: Missing setup.exe at \\servidor\compartilhado\obra\setup.exe · tentou procurar-locais:0,restaurar-git:0,baixar-oficial:0,regenerar:0,procurar-locais:0,restaurar-git:0,baixar-oficial:0,regenerar:0