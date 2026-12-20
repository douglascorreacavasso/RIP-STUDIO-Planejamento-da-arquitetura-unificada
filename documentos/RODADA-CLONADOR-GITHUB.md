# Rodada — Clonador de código e aba GitHub (0.2.0-alpha.2)

Data: 20/12/2026 · Autoria do projeto: Douglas Corrêa Cavasso · Desenvolvimento assistido (rodada única, foco: funcionalidades ausentes).

## Objetivo
Completar as duas funcionalidades que o catálogo anunciava e o código não tinha: o clonador de programas (mimetismo de código, além do inventário de nomes já existente) e a integração com o GitHub (conectar, clonar, atualizar e publicar).

## O que foi desenvolvido

### 1. Clonador de código (`src/core/cloner.js`)
- `detect()` — identifica a plataforma a partir do inventário de arquivos: Unity (Mono) e (IL2CPP), Electron, Python, .NET, Java, Node.js ou Genérico, com confiança e justificativas.
- `traceInstall()` — a partir do nome do executável, localiza a raiz de instalação e conta os arquivos sob ela.
- `parseDotNetNames()` — lê os metadados .NET (assinatura BSJB, heaps `#Strings` e `#US`) e extrai identificadores de classes/métodos e textos de interface de assemblies como `Assembly-CSharp.dll`. Extração de identificadores exata (metadados); extração de textos aproximada (varredura UTF-16).
- `lesson()` / `report()` — gera o Modo Aula automático por plataforma (Unity Mono: BepInEx 5 + Harmony, dnSpy, AssetRipper, UABE; Electron: asar; Python/Node: VS Code) e o relatório `rip-clone-report/1`.

### 2. Aba GitHub (`src/core/github.js`)
- `plan()` — monta os comandos como **argv puro** (sem shell): `check`, `whoami`, `list`, `clone`, `pull`, `status`, `commitpush`, `publishbranch`, `create`. Validação estrita de usuário, repositório, diretório (sem `..`), branch e mensagem de commit.
- Execução no processo principal (`src/github-ipc.cjs`) via `execFile`, com `windowsHide`, timeout de 120 s e guarda de origem idêntica ao cofre. Passos marcados `optional` (gh) são pulados com aviso quando a ferramenta não está instalada.

### 3. Interface e integração
- Dois cartões novos na tela inicial (05 · Clonador de código; 06 · GitHub) e duas telas completas em `src/interface/app.js`.
- Preload expõe `RIPLocalCloner` e `RIPLocalGitHub`; `main.cjs` registra os dois IPCs. Nada executa automaticamente e nenhuma credencial é armazenada pelo aplicativo.

## Evidências de teste
- Suíte existente reexecutada sem regressões: `core` (24 casos), `advanced` (342), `runtime` (262), `learning-graph` — todos verdes.
- Novos arquivos `testes/cloner.test.js` (24 casos: detecção, rastreio, parser .NET sobre assembly sintético, Modo Aula, relatório) e `testes/github.test.js` (23 casos: validações, argv, branch, sem shell) — ambos incluídos no `npm test`.
- Pendente e honesto: smoke visual das duas telas novas no Electron (exige máquina com ambiente gráfico) e teste de clonagem real pela interface; o parser de assembly foi validado sobre metadados sintéticos e sobre o `Assembly-CSharp.dll` real de Dungeon Tycoon na análise externa desta rodada.

## Limitações registadas
- Extração de textos de assemblies é aproximada (varredura UTF-16 do heap #US); identificadores vêm dos metadados e são confiáveis.
- `gh` não foi encontrado na máquina do autor (verificado em 20/12/2026): listagem e criação de repositórios dependem de instalá-lo (`winget install GitHub.cli` + `gh auth login`); clone/commit/pull/push funcionam só com `git` credenciado.
- Publicação segue PTSA: branch dedicada, sem auto-merge; homologação visual continua obrigatória antes de qualquer distribuição.

## Próximos passos sugeridos
1. Smoke visual das telas 05/06 no Electron (`npm start`) e teste de clonagem real (ex.: pasta do Dungeon Tycoon).
2. Instalar/autenticar `gh` para habilitar listagem e criação de repositórios pela aba.
3. Ligar o clonador ao grafo de aprendizado para evoluir as explicações por programa analisado.
