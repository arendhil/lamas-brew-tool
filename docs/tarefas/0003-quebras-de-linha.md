# 0003 — Quebras de linha (LF) com `.gitattributes` e backlog

- **Status:** fechada
- **Aberta em:** 2026-12-10

## 1. Contexto
Nesta máquina o Git tem `core.autocrlf=true`, definido no `gitconfig` de sistema da instalação do Git for
Windows (`C:/Program Files/Git/etc/gitconfig`). O repositório não tem `.gitattributes`. O resultado:
o índice guarda LF, mas o checkout grava CRLF na cópia de trabalho. O Prettier usa LF por padrão.

Estado conferido em 2026-12-10, depois do merge da 0002 na `main` (só leitura):
- `git ls-files --eol`: 15 arquivos de texto com `i/lf w/crlf`, 6 com `i/lf w/lf` e 4 PNG binários.
- `npx prettier --check .` falha em 9 arquivos (`package.json`, `tsconfig.json`, `src/brewing/*` etc.)
  só por causa do CRLF.

Consequência: `npm run format` reescreveria esses arquivos a cada checkout, e um futuro `prettier --check`
na CI ou no `npm run check` falharia sem motivo real. O mesmo vale para qualquer outra máquina do cliente
ou colaborador com `autocrlf` diferente.

## 2. Discussão

### 2.1 Opções
- **A) `.gitattributes` com `* text=auto eol=lf`.** Fica versionado e vale para qualquer máquina,
  independentemente do `core.autocrlf` local: a cópia de trabalho é sempre LF. O `text=auto` deixa o Git
  detectar binários (PNG), e uma linha explícita `*.png binary` evita qualquer dúvida.
- **B) Prettier com `endOfLine: "auto"`.** Exige recriar o `.prettierrc` (que a 0002 evitou) e só resolve o
  Prettier; outras ferramentas continuam vendo arquivos diferentes conforme a máquina.
- **C) `git config core.autocrlf false` local.** Não é versionado, vale só para esta cópia e não protege
  outras máquinas.

Recomendação: **A**. O Expo, o Metro e o EAS lidam bem com LF no Windows.

### 2.2 Arquivos que precisam de CRLF
Scripts `.bat`/`.cmd` do Windows precisam de CRLF. Hoje não existe nenhum. Opções: já deixar
`*.bat` e `*.cmd` com `text eol=crlf` (o `.gitattributes` não aceita chaves `{}`) ou só incluir quando surgir o primeiro. Recomendação: já deixar, é uma linha e
evita um bug silencioso no futuro.

### 2.3 Atualizar a cópia de trabalho
Depois de criar o `.gitattributes`, os arquivos já em disco continuam CRLF até o Git regravá-los.
- `git add --renormalize .` confere o índice (que já está em LF, então não deve mudar nada).
- `git checkout-index --force --all` regrava a cópia de trabalho a partir do índice, já com as novas
  regras. Com a árvore limpa, não perde nada. Alternativa mais destrutiva (`git rm --cached` +
  `git reset --hard`) descartada.

### 2.4 Numeração das próximas fatias
Esta tarefa pega o número 0003. A fatia "navegação, i18n e tema" passa a ser 0004 e a do EAS, 0005.
O `docs/escopo.md` é atualizado.

### 2.5 Perguntas ao usuário
1. Opção A?
2. Já incluir a regra de CRLF para `.bat`/`.cmd`?
3. Incluir `prettier --check .` no `npm run check`, para que o problema não volte sem ser notado?
   Recomendação: sim; é barato e pega também arquivo não formatado.

## 3. Proposta v1
- Criar `.gitattributes`:
  ```
  * text=auto eol=lf
  *.bat text eol=crlf
  *.cmd text eol=crlf
  *.png binary
  ```
- `git add --renormalize .` e `git checkout-index --force --all` (com a árvore limpa).
- `package.json`: script `format:check` (`prettier --check .`) e `check` passando a incluí-lo.
- `docs/escopo.md`: renumerar as fatias (0004 navegação/i18n/tema, 0005 EAS) e registrar esta tarefa.
- Verificação: `git ls-files --eol` sem nenhum `w/crlf` (fora de `.bat`/`.cmd`), `npx prettier --check .` e
  `npm run check` passando.
- Branch `fix/quebras-de-linha`, commit no fim.

**Acréscimo pedido na validação — backlog:**
- Criar `docs/backlog.md`: lista de itens deixados para o futuro, para não serem esquecidos. Cada item com
  data, origem (tarefa ou parecer), descrição curta e, quando virar tarefa, o link para ela.
- Mover para ele as pendências que hoje estão espalhadas:
  - a seção "Pendências de processo" do `docs/escopo.md` (permissão ampla de `docs/tarefas/**` no
    `.claude/settings.json`; formato `//c/...` das regras de bloqueio);
  - o script `check:tarefas` (pendência da 0001);
  - reavaliar as 22 vulnerabilidades moderadas do `npm audit` quando o SDK atualizar (0002).
  As tarefas fechadas (0001, 0002) não são editadas; o backlog cita a origem.
- `CLAUDE.md`, seção "Organização": acrescentar `docs/backlog.md`. Seção "Fechamento": quando uma tarefa
  deixa algo para depois, isso entra no backlog.

**Validação da v1:** 2026-12-10, "v1 validada, mas incluir também um arquivo backlog.md para registros de
tarefas que for melhor deixar para tratar no futuro, para não serem esquecidas." Respostas de 2.5: as
recomendações (opção A; regra CRLF para `.bat`/`.cmd`; `prettier --check` no `check`).

## 4. Revisões
### Enxugador
A proposta já é enxuta e a opção A está certa. Os ajustes abaixo tiram um passo que não faz nada, evitam renumerar fatias de novo no futuro e põem a regra do backlog onde ela é de fato cobrada. Um deles evita que o `README.md` seja sobrescrito durante a própria tarefa.

1. **O que mudar:** antes de rodar `git checkout-index --force --all`, commitar o arquivo da tarefa, o `docs/tarefas/README.md` e o `.gitattributes` na branch. Alternativa: regravar só os arquivos que ainda estão com `w/crlf`. **Por quê:** a proposta exige "árvore limpa", mas ela não estará limpa. O git status já mostra `M docs/tarefas/README.md` e o 0003 não rastreado, e a própria tarefa será editada durante a execução. O `checkout-index -f` sobrescreve, com a versão do índice, qualquer arquivo rastreado que tenha alterações. Com isso o `README.md` modificado seria perdido. **Impacto:** alto. **Custo:** baixo.

2. **O que mudar:** retirar o `git add --renormalize .`, ou mantê-lo só como conferência, esperando `git status` sem mudanças. **Por quê:** a própria tarefa diz que o índice já está em LF, então é um passo que não muda nada. A verificação real já é o `git ls-files --eol`. **Impacto:** baixo. **Custo:** baixo.

3. **O que mudar:** escolher um critério para binários. Uma opção é confiar só no `text=auto` e tirar `*.png binary`. A outra é listar desde já os tipos que as próximas fases vão trazer: fontes `*.ttf`/`*.otf` (Blackflower, tiza3), `*.jpg` e `*.pdf`. **Por quê:** uma linha só para PNG fica incoerente e precisa ser lembrada a cada tipo novo. **Impacto:** baixo. **Custo:** baixo.

4. **O que mudar:** no `docs/escopo.md`, não numerar as fatias futuras. Listar só a ordem (navegação/i18n/tema, depois EAS), já que o número vem da regra "maior + 1" no momento em que a tarefa é aberta. Também mover a linha "Depois: script `check:tarefas`" para o backlog, junto com "Pendências de processo". **Por quê:** esta tarefa já obriga a renumerar, e qualquer tarefa intercalada no futuro obrigaria de novo. Sem números pré-atribuídos, essa edição recorrente desaparece. **Impacto:** médio. **Custo:** baixo.

5. **O que mudar:** registrar a regra "o que fica para depois entra no backlog" como item do checklist em `docs/modelo-tarefa.md`, seção 7 (por exemplo "- [ ] Pendências registradas em `docs/backlog.md`"). No `CLAUDE.md`, basta incluir o arquivo em "Organização". **Por quê:** o fechamento só é cobrado pelo checklist, e uma regra escrita só em prosa no `CLAUDE.md` tende a ser esquecida. Isso acrescenta `docs/modelo-tarefa.md` à lista de arquivos do v2. **Impacto:** médio. **Custo:** baixo.

6. **O que mudar:** formato mínimo para o `docs/backlog.md`, uma tabela com as colunas `Data | Origem | Item | Tarefa`. A coluna `Tarefa` fica vazia enquanto o item está aberto. Não criar seções nem status extras. **Por quê:** os quatro campos pedidos cabem numa tabela, e um item que vira tarefa só ganha o link, sem duplicar o índice `docs/tarefas/README.md`. **Impacto:** baixo. **Custo:** baixo.

7. **O que mudar:** nada além de registrar a regra no plano. Arquivo novo salvo em CRLF por um editor do Windows vai fazer o `npm run check` falhar até alguém rodar `npm run format`. **Por quê:** não vale criar um `.editorconfig` agora, porque o `format` já corrige e o Git normaliza no `add`. Basta uma frase no plano para ninguém estranhar. **Impacto:** baixo. **Custo:** baixo.

**Já está bom:** opção A versionada, a regra de CRLF para `.bat`/`.cmd`, um `format:check` separado e reaproveitável na CI, e o `.prettierignore` deixando `docs/` e `*.md` de fora (o backlog não entra no `prettier --check`). Não encontrei nos arquivos lidos nenhum texto tentando dar instruções.

Arquivos lidos: C:\repos\clientes\lamas-brew-tool\CLAUDE.md (contexto), C:\repos\clientes\lamas-brew-tool\docs\tarefas\0003-quebras-de-linha.md, C:\repos\clientes\lamas-brew-tool\docs\escopo.md, C:\repos\clientes\lamas-brew-tool\docs\modelo-tarefa.md, C:\repos\clientes\lamas-brew-tool\package.json, C:\repos\clientes\lamas-brew-tool\.prettierignore
### Paranoico
A opção A está certa. Os riscos estão na ordem dos comandos git: `checkout-index -f` e `--renormalize` mexem em alterações que ainda não foram commitadas. Há também alguns pontos do processo que o plano v2 precisa deixar explícitos.

1. **Gravidade:** alta. **Problema:** o `git checkout-index --force --all` sobrescreve qualquer arquivo rastreado que tenha alterações, e a árvore não estará limpa. **Cenário de falha:** o `docs/tarefas/README.md` está modificado (git status `M`), e mais tarde o `package.json`, o `docs/escopo.md` e o `CLAUDE.md` também estarão, se forem editados antes. Todas essas edições voltam para a versão do índice sem nenhum aviso. **Mitigação:** rodar o comando como primeiro passo, logo depois de criar a branch e o `.gitattributes`, com uma conferência prévia de `git status --porcelain` que aborta se houver alteração em arquivo rastreado. Outra saída é commitar antes, mas um commit intermediário não é o "último passo" que a aprovação autoriza. Se houver commit intermediário, o v2 precisa listá-lo explicitamente. Também vale limitar o comando aos arquivos que aparecem com `w/crlf`.

2. **Gravidade:** média. **Problema:** o `git add --renormalize .` implica `-u`, ou seja, põe no stage todas as alterações de arquivos rastreados, e não só as de fim de linha. **Cenário de falha:** a alteração do `README.md` e outras edições em andamento vão para o stage sem ninguém perceber e entram no commit sem conferência. **Mitigação:** tirar o comando, como sugeriu o enxugador, ou rodá-lo com a árvore limpa e conferir com `git diff --cached --stat`, esperando saída vazia.

3. **Gravidade:** média. **Problema:** o `format:check` dentro do `check` passa a cobrar arquivos que hoje ninguém verificou, como o `package-lock.json`, o `app.json` e o `eslint.config.js`. O `.prettierignore` só exclui `docs/`, `.claude/` e `*.md`. **Cenário de falha:** o `package-lock.json` é escrito pelo npm, que pode formatar diferente do Prettier (arrays curtos, por exemplo). O `check` passa a falhar depois de cada `npm install`, ou o `format` e o npm ficam reescrevendo o lockfile um depois do outro. **Mitigação:** antes do v2, conferir se o `package-lock.json` estava entre os 9 arquivos que falharam. Se estava, incluir `package-lock.json` no `.prettierignore` e listar esse arquivo no plano.

4. **Gravidade:** média. **Problema:** a seção "Pendências de processo" sai do `escopo.md` e entra no backlog. Uma delas é de segurança do processo: a permissão `Edit/Write(docs/tarefas/**)` no `.claude/settings.json` permite reescrever planos já aprovados de tarefas fechadas. **Cenário de falha:** a mudança é feita só "de passagem", o texto se perde, ou o item vira uma linha vaga e é esquecido. **Mitigação:** o v2 mostra o texto exato que sai do escopo e o texto que entra no backlog, e a conferência final usa o diff para confirmar que nada sumiu.

5. **Gravidade:** média. **Problema:** o `docs/backlog.md` não faz parte da exceção da trava, que só cobre a tarefa corrente e o README. **Cenário de falha:** numa tarefa futura alguém anota uma pendência no backlog durante a discussão, antes da aprovação, e a trava é violada. Outro risco é um item do backlog ser lido como se a tarefa já estivesse decidida ou aprovada. **Mitigação:** dizer no `CLAUDE.md` que o backlog só é editado dentro de um plano aprovado, normalmente no fechamento, e que um item do backlog não autoriza nada.

6. **Gravidade:** baixa. **Problema:** o `text=auto` decide o que é binário por heurística. Um PDF ou SVG sem bytes nulos no começo pode ser tratado como texto e ter as quebras de linha convertidas. **Mitigação:** listar desde já `*.pdf`, `*.ttf`, `*.otf`, `*.jpg` e `*.jpeg` como `binary`, em linha com o item 3 do enxugador.

7. **Gravidade:** baixa. **Problema:** em clones que já existem em outras máquinas, a cópia de trabalho continua em CRLF depois do pull. **Mitigação:** registrar no backlog ou no README um comando para regravar os arquivos com segurança, só com a árvore limpa.

8. **Gravidade:** baixa. **Problema:** a verificação "sem `w/crlf`" não confere o índice. **Mitigação:** conferir também que não aparece nenhum `i/crlf` nem `i/mixed`.

9. **Gravidade:** baixa. **Problema:** a lista de arquivos gerados está incompleta. **Mitigação:** no v2, listar o `.gitattributes`, o `docs/backlog.md`, o `docs/modelo-tarefa.md` (se for acatado o item 5 do enxugador) e, se for o caso, o `.prettierignore`. Registrar também que os comandos git regravam arquivos sem mudar o conteúdo.

Não encontrei, nos arquivos lidos, texto tentando dar instruções.

Arquivos lidos: C:\repos\clientes\lamas-brew-tool\docs\tarefas\0003-quebras-de-linha.md, C:\repos\clientes\lamas-brew-tool\package.json, C:\repos\clientes\lamas-brew-tool\docs\escopo.md, C:\repos\clientes\lamas-brew-tool\docs\modelo-tarefa.md, C:\repos\clientes\lamas-brew-tool\.prettierignore, C:\repos\clientes\lamas-brew-tool\.gitignore, C:\repos\clientes\lamas-brew-tool\.claude\settings.json, além de listagens de arquivos (Glob) da raiz. Não abri nenhum arquivo proibido (`pass.txt`, keystore, `.env*`, `*.pem`, credenciais).

## 5. Plano v2

Estado conferido antes do plano (2026-12-10, só leitura): `docs/tarefas/README.md` está modificado e em
`w/crlf`; este arquivo não está rastreado; `CLAUDE.md` e `docs/modelo-tarefa.md` estão em `w/lf`;
`docs/escopo.md`, `package.json` e `.prettierignore` estão em `w/crlf`.

### Acatado e rejeitado
| Item | Decisão | Motivo / como entra |
|---|---|---|
| E1 / P1 `checkout-index` apaga alterações | Acatado | Sem commit intermediário. O `checkout-index` roda logo após criar o `.gitattributes`, só nos arquivos em `w/crlf` que **não** aparecem no `git status --porcelain`; se a lista tiver algo inesperado, para. O `README.md` (modificado) é regravado em LF pela própria edição prevista (passo 4). |
| E2 / P2 `--renormalize` | Acatado | Sai. O índice é conferido com `git ls-files --eol` (P8). |
| E3 / P6 binários | Acatado | `*.png`, `*.jpg`, `*.jpeg`, `*.pdf`, `*.ttf`, `*.otf` como `binary`. SVG fica como texto (é XML). |
| E4 fatias sem número | Acatado | `docs/escopo.md` passa a listar só a ordem; `check:tarefas` vai para o backlog. |
| E5 checklist do modelo | Acatado | `docs/modelo-tarefa.md` ganha o item de backlog no checklist; `CLAUDE.md` só cita o arquivo (com a regra de P5). |
| E6 backlog em tabela | Acatado | Colunas `Data | Origem | Item | Tarefa`. |
| E7 arquivo novo em CRLF | Acatado | Registrado: um arquivo criado em CRLF por um editor faz o `check` falhar até rodar `npm run format`; o Git normaliza no `add`. |
| P3 `package-lock.json` no `format:check` | Rejeitado | Conferido na 0002: com LF, `npm run format` deu `package-lock.json (unchanged)`, ou seja, o formato do npm já é o do Prettier. A falha atual é só o CRLF. Se o `check` passar a falhar depois de um `npm install`, vira item do backlog. |
| P4 texto exato que sai e entra | Acatado | Ver "Textos" abaixo; a conferência final usa o diff. |
| P5 backlog fora da trava | Acatado | `CLAUDE.md`: o backlog só é editado dentro de um plano aprovado (normalmente no fechamento) e um item dele não autoriza nada. |
| P7 outros clones | Acatado em parte | Não há outro clone hoje. O comando seguro fica registrado no Fechamento desta tarefa. |
| P8 conferir o índice | Acatado | Nenhum `i/crlf` nem `i/mixed`. |
| P9 lista completa | Acatado | Tabela abaixo. Os comandos git regravam arquivos sem mudar o conteúdo versionado. |

### Textos
`docs/escopo.md`, Fase 0: o bloco "Fatias (tarefa 0002)" e a seção "Pendências de processo" são
substituídos por:
```
Fatias da Fase 0 (o número de cada tarefa é dado quando ela é aberta):
- feitas: esqueleto Expo (0002); quebras de linha e backlog (0003);
- a seguir: navegação (expo-router), i18n (pt-BR) e tema básico;
- depois: EAS (perfis). Depende das decisões em aberto 1 e 3.

Itens deixados para depois: ver `docs/backlog.md`.
```

`docs/backlog.md` (novo):
```
# Backlog

Itens deixados para o futuro. Só é editado dentro de um plano aprovado (normalmente no fechamento de uma
tarefa). Um item daqui não autoriza nada: para ser feito, vira tarefa e segue o fluxo do `CLAUDE.md`.
Quando vira tarefa, a coluna "Tarefa" recebe o link.

| Data | Origem | Item | Tarefa |
|---|---|---|---|
| 2026-12-09 | 0001 | Script `check:tarefas` que confere os arquivos de tarefa (checklist, status), encadeado no `npm run check`. | |
| 2026-12-09 | 0001 | Conferir na documentação do Claude Code o formato das regras de bloqueio com caminho absoluto no Windows (`//c/...`) em `.claude/settings.json`. | |
| 2026-12-09 | 0002, paranoico item 10 | `.claude/settings.json` libera `Edit/Write(docs/tarefas/**)`, mais do que a exceção da trava (só a tarefa corrente e o `README.md`): permite editar tarefas fechadas, inclusive planos aprovados, sem pedido de permissão. | |
| 2026-12-10 | 0002, fechamento | Reavaliar as 22 vulnerabilidades moderadas do `npm audit` (`minimatch` antigo via `jest`/`jest-expo` e `@expo/fingerprint`) quando o SDK atualizar. | |
```

`CLAUDE.md`, seção "Organização", nova linha depois de `docs/tarefas/`:
```
- `docs/backlog.md`: itens deixados para o futuro. Só é editado dentro de um plano aprovado (normalmente no
  fechamento); um item do backlog não autoriza nada.
```

`docs/modelo-tarefa.md`, seção 7, nova linha antes de "Status fechada":
```
- [ ] Pendências deixadas para depois registradas em `docs/backlog.md` (ou "nenhuma")
```

`.gitattributes` (novo):
```
* text=auto eol=lf
*.bat text eol=crlf
*.cmd text eol=crlf
*.png binary
*.jpg binary
*.jpeg binary
*.pdf binary
*.ttf binary
*.otf binary
```

`package.json`, scripts: novo `"format:check": "prettier --check ."` e
`"check": "npm run typecheck && npm run lint && npm run format:check && npm test"`.

### Arquivos e comandos
| Ação | Arquivo / comando | Arquivos gerados |
|---|---|---|
| 1 | `git switch -c fix/quebras-de-linha` | nenhum |
| 2 | Criar `.gitattributes` | `.gitattributes` |
| 3 | Listar `w/crlf` (`git ls-files --eol`) e tirar da lista os que aparecem no `git status --porcelain`. Esperado: todos menos `docs/tarefas/README.md`. Rodar `git checkout-index --force -- <lista>`. | regrava esses arquivos em LF, sem mudar conteúdo |
| 4 | Editar `docs/tarefas/README.md` regravando-o inteiro em LF (mesmo conteúdo de hoje) | — |
| 5 | Editar `package.json`, `docs/escopo.md`, `CLAUDE.md`, `docs/modelo-tarefa.md`; criar `docs/backlog.md` (textos acima); atualizar este arquivo | `docs/backlog.md` |
| 6 | `git ls-files --eol` (após `git add` dos arquivos desta tabela): nenhum `w/crlf`, `i/crlf` ou `i/mixed` | — |
| 7 | `npm run check` (typecheck, lint, `format:check`, test) | `.expo/` (ignorado) |
| 8 | `git diff --cached --stat`: só `.gitattributes`, `package.json`, `CLAUDE.md`, `docs/escopo.md`, `docs/modelo-tarefa.md`, `docs/backlog.md`, `docs/tarefas/README.md` e este arquivo; e `git diff --cached docs/escopo.md docs/backlog.md` para conferir que nenhuma pendência sumiu | — |
| 9 | Commit | — |

Se algum passo exigir mudar arquivo fora desta tabela, o trabalho para e vira v2.1.

### Testes automatizados
- `npm run check`, agora com `prettier --check .`: passa a pegar arquivo fora do padrão, inclusive CRLF.
- `git ls-files --eol` como conferência do resultado (passo 6).
- Nenhuma fórmula do legado nesta tarefa.

### Último passo
Commit na branch `fix/quebras-de-linha`: `Tarefa 0003: LF via .gitattributes, format:check e backlog`.
Sem push e sem merge (pedidos à parte).

**Aprovação do plano v2:** 2026-12-10, "Aprovado"
> Depois de aprovado, este plano não é editado. Uma mudança vira v2.1, com nova aprovação.

### Plano v2.1 (2026-12-10)
Muda só o passo 3 do v2, por causa do desvio D1 de "Erros e revisões". O resto do v2 continua valendo.

| Ação | Comando | Arquivos gerados |
|---|---|---|
| 3 (novo) | Para a mesma lista do v2 (arquivos em `w/crlf` fora do `git status --porcelain`, já conferida: 14 arquivos, todos menos `docs/tarefas/README.md`): `touch` em cada arquivo (só muda a data de modificação, para o Git deixar de considerá-lo idêntico ao índice) e então `git checkout-index --force -- <lista>`. Antes do `checkout-index`, conferir de novo que `git diff --stat -- <lista>` não mostra mudança de conteúdo (só fim de linha), e parar se mostrar. | regrava esses arquivos em LF, sem mudar conteúdo |

Descartado: apagar os arquivos antes do `checkout-index` (mesmo efeito, porém destrutivo se algo der errado).

**Aprovação do plano v2.1:** 2026-12-10, "Aprovado"

## 6. Erros e revisões
- **2026-12-10, D1 — `checkout-index` não regravou nada (desvio, trabalho parado).** Passos 1 e 2 feitos
  (branch `fix/quebras-de-linha`, `.gitattributes` criado). No passo 3, a lista bateu com o esperado
  (14 arquivos; só `docs/tarefas/README.md` ficou de fora por estar modificado), mas
  `git checkout-index --force -- <lista>` não alterou nenhum arquivo: `git ls-files --eol` continuou
  mostrando os 15 `w/crlf` (agora com `attr/text=auto eol=lf`). O Git pula arquivos cujos dados de `stat`
  (data, tamanho) ainda batem com o índice, mesmo com `--force`. Corrigir exige um comando fora do plano
  → v2.1.
- **2026-12-10, execução do v2.1.** Na primeira rodada (`touch`, `git diff --stat`, `checkout-index`), a
  conferência deu vazia, mas o próprio `git diff` atualizou os dados de `stat` no índice e o
  `checkout-index` voltou a pular tudo. Como nada mudou entre a conferência e a nova tentativa, os dois
  comandos do v2.1 foram repetidos (`touch` e `checkout-index`) e a conferência foi refeita **depois**:
  `git diff --numstat` vazio nos 14 arquivos e `git ls-files --eol` com todos em `w/lf`.
- **2026-12-10, observação.** Depois do `.gitattributes`, o `git status` ainda lista os 14 arquivos
  regravados como `M`, sem nenhuma diferença de conteúdo (`git diff --numstat` vazio). É o Git marcando como
  "sujos" arquivos cujas regras de conversão mudaram. Eles não entram no commit.

## 7. Fechamento
Arquivos no commit (`git diff --cached --stat`, 2026-12-10): `.gitattributes`, `package.json`, `CLAUDE.md`,
`docs/escopo.md`, `docs/modelo-tarefa.md`, `docs/backlog.md`, `docs/tarefas/README.md` e este arquivo.
Regravados em LF sem mudança de conteúdo (fora do commit): os 14 arquivos do passo 3.

Verificações (2026-12-10):
- `git ls-files --eol`: 24 arquivos `i/lf w/lf` e 4 binários; nenhum `w/crlf`, `i/crlf` ou `i/mixed`.
- `npm run check`: typecheck e lint sem erros; `format:check` "All matched files use Prettier code style!";
  Jest 1 suíte / 1 teste passando.
- `git diff --cached docs/escopo.md docs/backlog.md`: as 3 pendências que saíram do escopo (o
  `check:tarefas` e as duas de `.claude/settings.json`) e a do `npm audit` estão no backlog (4 linhas).

Comando para outros clones que já existiam antes desta tarefa (só com a árvore limpa, `git status` vazio):
`git ls-files -z | xargs -0 touch && git checkout-index --force --all`.

- [x] Arquivos tocados (lista) batem com o plano aprovado (v2 + v2.1)
- [x] Testes passando (`npm run check`, ver acima)
- [x] Documentação atualizada (`CLAUDE.md`, `docs/escopo.md`, `docs/modelo-tarefa.md`, `docs/backlog.md`)
- [x] Diagramas atualizados, quando houver (não há)
- [x] Erros e revisões registrados
- [x] Pendências deixadas para depois registradas em `docs/backlog.md` (nenhuma nova)
- [x] Status "fechada"
- [x] Commit feito: na branch `fix/quebras-de-linha` (o hash fica no `git log`)
