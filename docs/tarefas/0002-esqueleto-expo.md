# 0002 — Esqueleto do projeto Expo

- **Status:** fechada
- **Aberta em:** 2026-12-09

## 1. Contexto
O repositório só tem documentação e configuração do Claude (tarefa 0001). A Fase 0 de `docs/escopo.md`
pede: projeto Expo + TypeScript strict, ESLint/Prettier, Jest, `src/brewing/`, `src/i18n/`, expo-router,
EAS e tema visual. É coisa demais para uma tarefa só, e partes dela dependem de decisões em aberto
(marca, plataformas, conta de publicação).

Ambiente conferido em 2026-12-09: Node 26.12.1, npm 11.20.0, git 2.55; sem pnpm, yarn nem `eas-cli`.

## 2. Discussão

### 2.1 Fatiar a Fase 0
Proposta de fatias, uma tarefa cada:
- **0002 (esta):** esqueleto Expo + TypeScript strict + ESLint/Prettier + Jest, com `src/brewing/` vazio
  mas protegido por regra de lint (sem importar React/Expo).
- **0003:** navegação (expo-router), i18n (pt-BR) e tema básico.
- **0004:** EAS (perfis development/preview/production). Depende das decisões 1 e 3 do escopo (quem
  publica e em quais plataformas), porque exige conta Expo e identificadores do app.
- **Depois:** script `check:tarefas` (pendência da 0001), quando já houver `package.json`.

### 2.2 Como gerar o projeto
- **A) `create-expo-app` com o template `blank-typescript`** numa pasta temporária (fora do repositório)
  e cópia para o repositório só dos arquivos listados no plano. Mínimo de arquivos, sem telas de exemplo.
- **B) Template `default`**: já traz expo-router e abas, mas também muitas telas, componentes e assets de
  demonstração para apagar. Mistura esta tarefa com a 0003.
- **C) Montar à mão** (`npm init` + dependências). Mais controle, mas arrisca versões incompatíveis entre
  si; o template do Expo já vem alinhado ao SDK.

Recomendação: **A**. O `create-expo-app` não roda direto no repositório porque ele não está vazio.

### 2.3 Gerenciador de pacotes
npm (já instalado, padrão do Expo e do EAS). pnpm/yarn exigiriam `corepack` e trazem casos especiais no
Metro. Recomendação: **npm**, com `package-lock.json` versionado.

### 2.4 Lint, formatação e testes
- ESLint: `eslint-config-expo` (do ecossistema Expo, instalado por `npx expo lint`), com regra
  `no-restricted-imports` em `src/brewing/**` proibindo `react`, `react-native` e `expo*`.
- Prettier: `prettier` + `eslint-config-prettier` (fora do ecossistema Expo; justificativa: é o padrão
  de formatação do mercado e evita conflito entre as duas ferramentas).
- Jest: `jest-expo` (preset oficial) + `@types/jest`. Um teste inicial que garante a regra de pureza:
  roda o ESLint sobre um arquivo de exemplo em `src/brewing/` que importa `react` e espera erro.
  Alternativa mais simples: só o lint, sem teste. A escolha fica para o enxugador.
- TypeScript: `strict: true` (o template já liga) e mais `noUncheckedIndexedAccess`, útil em cálculos
  sobre listas (lúpulos, maltes).

### 2.5 Perguntas ao usuário
1. A divisão da Fase 0 em 0002/0003/0004 está boa?
2. Template `blank-typescript` (A)?
3. npm?
4. Plataformas: Android e iOS, e web? Isso define se entram `react-dom` e `react-native-web` já agora.
   Recomendação: só Android e iOS nesta tarefa; web fica para quando a decisão 3 do escopo for tomada.
5. `noUncheckedIndexedAccess` ligado?

## 3. Proposta v1
Gerar o projeto com `npx create-expo-app@latest` (template `blank-typescript`, SDK estável mais recente)
numa pasta do scratchpad, fora do repositório, e trazer para o repositório:
- `package.json`, `package-lock.json`, `app.json`, `tsconfig.json`, `index.ts`, `App.tsx`, `assets/`
  (ícone e splash padrão, trocados na Fase 5);
- `app.json`: nome "Lamas Brew Tool", `slug` `lamas-brew-tool`, só Android e iOS; sem `bundleIdentifier`
  nem `package` (ficam para a 0004);
- `App.tsx` mínimo, com um texto de boas-vindas (a tela real vem na 0003).

Depois, no repositório:
- `npx expo lint` para criar `eslint.config.js`; acrescentar a regra de pureza de `src/brewing/`;
- instalar `prettier`, `eslint-config-prettier`, `jest-expo`, `jest`, `@types/jest` via
  `npx expo install` / `npm install -D`; criar `.prettierrc`;
- `src/brewing/index.ts` vazio (com comentário de propósito);
- scripts no `package.json`: `lint`, `format`, `typecheck` (`tsc --noEmit`), `test`;
- teste inicial do Jest (ver 2.4);
- atualizar `docs/escopo.md` (fatias da Fase 0) e o índice de tarefas.

Comandos de verificação: `npm run typecheck`, `npm run lint`, `npm test`, `npx expo-doctor`.
Não inclui: rodar o app em aparelho/emulador, expo-router, i18n, tema, EAS.

**Validação da v1:** 2026-12-09, "V1 validada". Respostas às perguntas de 2.5: as recomendações
(fatias 0002/0003/0004; template `blank-typescript`; npm; só Android e iOS; `noUncheckedIndexedAccess`).

## 4. Revisões
### Enxugador
A v1 está bem enxuta. Os principais cortes são o teste de pureza feito com Jest + ESLint, que entra em conflito com o próprio lint, e alguns arquivos e passos que dá para evitar ou juntar.

1. **O que mudar:** remover o teste do Jest que roda o ESLint sobre um arquivo que importa `react`. A regra `no-restricted-imports` no `eslint.config.js` já basta. Para conferir que ela funciona, basta um teste manual registrado no fechamento: criar o import, ver o erro e desfazer. **Por quê:** esse arquivo de exemplo dentro de `src/brewing/` faria o `npm run lint` falhar. Para não falhar, ele teria de ficar fora do lint, e aí a pasta ganharia uma exceção permanente. O teste também chamaria a API do ESLint de dentro do Jest, que é mais configuração para manter. **Impacto:** médio. **Custo:** baixo.

2. **O que mudar:** sem aquele teste, o `npm test` fica sem nenhum teste e o Jest falha com "No tests found". Trocar por um smoke test mínimo (`src/brewing/index.test.ts`, que importa o módulo e faz uma asserção trivial). Não usar `--passWithNoTests`. **Por quê:** o smoke test prova que `jest-expo` + TypeScript funcionam. O `--passWithNoTests` esconderia uma configuração quebrada. **Impacto:** médio. **Custo:** baixo.

3. **O que mudar:** pôr a configuração do Jest (`"jest": { "preset": "jest-expo" }`) dentro do `package.json`, sem criar `jest.config.js`. Tirar também o `.prettierrc`, se os padrões do Prettier servirem. O Prettier 3 já respeita o `.gitignore`, então `.prettierignore` também não é preciso. **Por quê:** menos arquivos de configuração. **Impacto:** baixo. **Custo:** baixo.

4. **O que mudar:** criar um script `check` (`typecheck && lint && test`) e citar só ele como comando de verificação. O `expo-doctor` continua à parte. **Por quê:** é um comando único para o fechamento de toda tarefa, para o futuro `check:tarefas` (que pode ser encadeado nele) e para uma CI futura. **Impacto:** médio. **Custo:** baixo.

5. **O que mudar:** não copiar o `.gitignore` do template. Juntar ao `.gitignore` atual só as linhas que faltam (por exemplo `ios/`, `android/`, `*.tsbuildinfo`, `expo-env.d.ts`, `.metro-health-check*`) e listá-las no plano. Rodar `npm ci` no repositório a partir do lockfile copiado, sem trazer `node_modules`. **Por quê:** o `.gitignore` atual tem as regras de segredos e não pode ser sobrescrito. O plano também precisa listar todos os arquivos copiados. **Impacto:** médio. **Custo:** baixo.

6. **O que mudar:** deixar claro que `App.tsx` e `index.ts` são descartáveis. Na 0003, o expo-router troca o `main` por `expo-router/entry` e passa a usar `app/`. Manter o `App.tsx` do template quase como vem, sem texto próprio. **Por quê:** um texto de boas-vindas agora pediria i18n, que só chega na 0003, ou criaria uma string fora do i18n para apagar depois. **Impacto:** baixo. **Custo:** baixo.

7. **O que mudar:** juntar as instalações num só `npx expo install prettier eslint-config-prettier jest-expo jest @types/jest -- --save-dev`. **Por quê:** o `expo install` alinha ao SDK as versões de `jest-expo`, `jest` e `@types/jest`. Com um `npm install -D` separado, elas podem sair desalinhadas. **Impacto:** baixo. **Custo:** baixo.

**Já está bom:** o fatiamento 0002/0003/0004, o template `blank-typescript` gerado fora do repositório, o npm com lockfile, só Android e iOS sem `bundleIdentifier`, e a pureza de `src/brewing/` garantida por lint.

Nenhum texto com instruções foi encontrado nos arquivos lidos.

Arquivos lidos: C:\repos\clientes\lamas-brew-tool\docs\tarefas\0002-esqueleto-expo.md, C:\repos\clientes\lamas-brew-tool\docs\escopo.md, C:\repos\clientes\lamas-brew-tool\.gitignore
### Paranoico
A v1 não traz risco grave de segredos. As falhas que podem quebrar a trava de aprovação são duas: comandos que escrevem arquivos fora da lista do plano (sobretudo `format` e a "verificação manual") e uma regra de pureza que dá para contornar.

1. **Gravidade:** alta. **Problema:** o script `format` (`prettier --write .`), sem `.prettierignore` (o enxugador sugere não criar), reformata `docs/**/*.md`, `CLAUDE.md` e `.claude/agents/*.md`. **Cenário de falha:** um `npm run format` reescreve a tabela ou as quebras de linha do Plano v2 já aprovado, o que viola "o plano não é editado", e altera arquivos fora do plano. **Mitigação:** limitar o script a `src/` e aos arquivos de configuração, ou criar um `.prettierignore` com `docs/`, `.claude/` e `CLAUDE.md`. Esse arquivo então entra na lista do plano.

2. **Gravidade:** média. **Problema:** a verificação manual da regra ("criar o import, ver o erro, desfazer") cria um arquivo que não está no plano, e isso é desvio. **Mitigação:** usar `npx eslint --stdin --stdin-filename src/brewing/probe.ts`, que não grava nada, e registrar a saída no fechamento.

3. **Gravidade:** média. **Problema:** `no-restricted-imports` não cobre `require()`, `import()` dinâmico nem import transitivo (`src/brewing` importando `../ui/x`, que importa `react`). O padrão `expo*` também deixa passar `@expo/*`, `@react-native/*`, `react-native-*` e `react/jsx-runtime`. Em flat config, um bloco posterior pode ainda sobrescrever a regra. **Mitigação:** usar padrões `react`, `react/*`, `react-native`, `react-native-*`, `@react-native/*`, `expo`, `expo-*` e `@expo/*`, proibir imports relativos que saiam de `src/brewing` (`../*` com `group`) e ligar `no-restricted-syntax` para `require` e `ImportExpression`. O bloco da regra fica por último no `eslint.config.js`.

4. **Gravidade:** média. **Problema:** comandos geram arquivos que a v1 não lista. `npx expo lint` instala `eslint` e `eslint-config-expo` e altera `package.json` e `package-lock.json`. `npx expo install` e `npm ci` também mexem no lock. O `create-expo-app` traz `.gitignore` e talvez `.npmrc`. `tsc` com `incremental` gera `*.tsbuildinfo`. **Mitigação:** o Plano v2 lista, por comando, cada arquivo criado ou alterado. Antes do commit, conferir com `git status` que nada além disso apareceu. Não copiar nenhum `.npmrc`.

5. **Gravidade:** média. **Problema:** `@latest` e `npx expo-doctor` sem versão fixa tornam o resultado irreprodutível. Além disso, Node 26 não é LTS e pode não ser suportado pelo SDK. **Cenário de falha:** o lockfile é gerado com uma combinação que o EAS (que usa Node LTS) não reproduz, ou um SDK recém-lançado chega com bugs. **Mitigação:** registrar no plano a versão exata do SDK (`--template blank-typescript@sdk-NN`) e do `expo-doctor`. Avaliar fixar a versão do Node (`engines` ou `.nvmrc`, listado no plano) e registrar o aviso se o Node 26 não for suportado.

6. **Gravidade:** média. **Problema:** o `package.json` copiado do scratchpad leva no `name` o nome da pasta temporária, e o lock fica com o mesmo nome. Um `private: true` ausente permitiria `npm publish` acidental. As URLs `resolved` do lock podem apontar para um registry local. **Mitigação:** fixar `name: "lamas-brew-tool"` e `private: true`, regenerar o lock e conferir que todo `resolved` aponta para `registry.npmjs.org`.

7. **Gravidade:** média. **Problema:** `npm ci` e `create-expo-app` executam scripts de `postinstall` de terceiros (cadeia de suprimentos). Um conflito de peer deps pode tentar o usuário a usar `--legacy-peer-deps` ou `--force` sem registro. **Mitigação:** o plano proíbe esses flags (se forem precisos, é desvio). Rodar `npm audit` e registrar o resultado.

8. **Gravidade:** média. **Problema:** o `.gitignore` atual não tem `ios/` e `android/`. **Cenário de falha:** um `expo prebuild` ou `expo run:*` futuro gera as pastas nativas, que podem conter config de assinatura, e elas são commitadas. **Mitigação:** acatar o item 5 do enxugador e incluir também `*.tsbuildinfo` e `.kotlin/`.

9. **Gravidade:** baixa. **Problema:** o processo não diz em qual branch se trabalha. O `git status` mostra a branch `main`, e a convenção pede `feat/…`. **Mitigação:** o plano nomeia a branch (por exemplo `feat/esqueleto-expo`) e o commit final vai para ela.

10. **Gravidade:** baixa. **Problema:** `.claude/settings.json` permite `Edit/Write(docs/tarefas/**)`, mais do que a exceção da trava, que só cobre a tarefa corrente e o `README.md`. Dá para editar a 0001, já fechada, sem pedido de permissão. **Mitigação:** registrar como pendência de processo, fora desta tarefa.

11. **Gravidade:** baixa. **Problema:** o `jest-expo` usa o ambiente React Native, de modo que o smoke test de `src/brewing` não prova que o módulo é puro. **Mitigação:** aceitável agora. No futuro, avaliar `@jest-environment node` nos testes de `src/brewing`.

Não encontrei texto com instruções nos arquivos lidos.

Arquivos lidos: C:\repos\clientes\lamas-brew-tool\docs\tarefas\0002-esqueleto-expo.md, C:\repos\clientes\lamas-brew-tool\docs\escopo.md, C:\repos\clientes\lamas-brew-tool\.gitignore, C:\repos\clientes\lamas-brew-tool\.claude\settings.json, C:\repos\clientes\lamas-brew-tool\docs\tarefas\README.md (mais a listagem de arquivos do repositório). Não abri nenhum arquivo proibido (`pass.txt`, `*.keystore`, `*.jks`, `.env*`, `*.pem`, credenciais).

## 5. Plano v2

Versões consultadas no npm em 2026-12-09: `expo` latest = 58.1.2 (SDK 58), `create-expo-app` 5.0.0,
`expo-doctor` 1.21.9. O `expo@58` declara `engines.node` `^22.13.0 || ^24.3.0 || ^26.0.0 || >=27.0.0`,
então o Node 26.12.1 local é suportado (e o Node 26 é LTS desde out/2026).

### Acatado e rejeitado
| Item | Decisão | Motivo / como entra |
|---|---|---|
| E1 teste Jest rodando ESLint | Acatado | Sai o teste; a regra fica só no `eslint.config.js`. A prova é a verificação sem arquivo de P2. |
| E2 smoke test | Acatado | `src/brewing/index.test.ts`; sem `--passWithNoTests`. |
| E3 Jest no `package.json`, sem `.prettierrc`/`.prettierignore` | Parcial | Jest no `package.json` e sem `.prettierrc`: acatados. `.prettierignore` rejeitado por causa de P1 (é criado). |
| E4 script `check` | Acatado | `check` = `typecheck` + `lint` + `test`. |
| E5 não copiar `.gitignore` do template; `npm ci` | Parcial | `.gitignore` atual recebe só as linhas listadas abaixo. Em vez de `npm ci` com lock copiado, o lock é gerado no repositório (P6). |
| E6 `App.tsx`/`index.ts` descartáveis | Acatado | Ficam como vêm do template; serão trocados na 0003. |
| E7 instalação única via `expo install` | Acatado | Um `npx expo install … -- --save-dev` para todas as dependências de desenvolvimento, incluindo `eslint` e `eslint-config-expo` (no lugar de `npx expo lint`, ver P4). |
| P1 `format` reescreve docs | Acatado | `.prettierignore` com `docs/`, `.claude/` e `*.md`. |
| P2 verificação manual grava arquivo | Acatado | `eslint --stdin --stdin-filename src/brewing/probe.ts`; saída registrada no fechamento. |
| P3 regra de pureza contornável | Acatado | Padrões de P3 em `no-restricted-imports` (incluindo `../*`), `no-restricted-syntax` para `require()` e `import()`; bloco por último no `eslint.config.js`. |
| P4 arquivos não listados | Acatado | Tabela abaixo, por comando. `npx expo lint` não é usado (comportamento interativo); o `eslint.config.js` é escrito à mão. `git status` conferido antes do commit. Nenhum `.npmrc`. |
| P5 versões fixas | Acatado em parte | `create-expo-app@5.0.0`, template `blank-typescript@sdk-58`, `expo-doctor@1.21.9`. Node: sem `.nvmrc`/`engines` agora (Node 26 é suportado); a versão do Node do EAS fica para a 0004. |
| P6 `name`, `private`, registry | Acatado | `name: "lamas-brew-tool"`, `private: true`; lock gerado no repositório; conferir que todo `resolved` aponta para `registry.npmjs.org`. |
| P7 postinstall, flags perigosas | Acatado | Template gerado com `--no-install`. Proibidos `--force` e `--legacy-peer-deps` (se forem precisos, é desvio). `npm audit` roda e o resultado é registrado, sem `npm audit fix`. |
| P8 `ios/`, `android/` no `.gitignore` | Acatado | Ver linhas abaixo. |
| P9 branch | Acatado | Branch `feat/esqueleto-expo`. |
| P10 `settings.json` libera toda `docs/tarefas/**` | Fora do escopo | Registrado em `docs/escopo.md` como pendência de processo, para tarefa própria. |
| P11 smoke test em ambiente RN | Acatado | O smoke test usa `/** @jest-environment node */`. |

Linhas novas no `.gitignore`: `ios/`, `android/`, `.kotlin/`, `*.tsbuildinfo`, `expo-env.d.ts`,
`.metro-health-check*`, `npm-debug.*`, `*.orig.*`.

### Arquivos e comandos
| Ação | Arquivo / comando | Arquivos gerados |
|---|---|---|
| 1 | `git switch -c feat/esqueleto-expo` | nenhum |
| 2 | No scratchpad (fora do repositório): `npx create-expo-app@5.0.0 lamas-brew-tool --template blank-typescript@sdk-58 --no-install` | só no scratchpad |
| 3 | Copiar do scratchpad para o repositório: `package.json`, `app.json`, `tsconfig.json`, `index.ts`, `App.tsx` e as imagens de `assets/` referenciadas pelo `app.json` (sem favicon de web). Nada mais (nem `.gitignore`, nem `.npmrc`). | esses arquivos |
| 4 | Editar `package.json` (`name`, `private`, scripts `typecheck`, `lint`, `format`, `test`, `check`; bloco `"jest": {"preset": "jest-expo"}`), `app.json` (nome "Lamas Brew Tool", `slug` `lamas-brew-tool`, `platforms` `["ios","android"]`, sem bloco `web`), `tsconfig.json` (`noUncheckedIndexedAccess`) | — |
| 5 | `npm install` | `package-lock.json`, `node_modules/` (ignorado) |
| 6 | `npx expo install eslint eslint-config-expo prettier eslint-config-prettier jest-expo jest @types/jest -- --save-dev` | altera `package.json`, `package-lock.json` |
| 7 | Criar `eslint.config.js`, `.prettierignore`, `src/brewing/index.ts`, `src/brewing/index.test.ts` | esses arquivos |
| 8 | Editar `.gitignore` (linhas acima), `docs/escopo.md` (fatias da Fase 0 e pendência P10) e este arquivo | — |
| 9 | `npm run format` (só alcança o que não está no `.prettierignore` nem no `.gitignore`) | reformata arquivos já listados |
| 10 | Verificação: `npm run check`, `npx expo-doctor@1.21.9`, `npx eslint --stdin --stdin-filename src/brewing/probe.ts` (entrada com `import React from 'react'`, `require('expo')`, `import('../x')` e `import x from '../ui/x'`; espera 4 erros), `npm audit`, busca por `resolved` fora de `registry.npmjs.org` no lock | `.expo/` (ignorado), possivelmente `*.tsbuildinfo` (ignorado) |
| 11 | `git status`: só os arquivos desta tabela | — |
| 12 | Commit | — |

Se qualquer comando criar ou alterar arquivo fora desta tabela, ou pedir flag proibida, o trabalho para
e vira registro em "Erros e revisões" com pedido de v2.1.

### Testes automatizados
- `src/brewing/index.test.ts` (ambiente node): importa o módulo e confirma que ele carrega. Prova que
  `jest-expo` + TypeScript funcionam.
- Lint como teste de arquitetura: `npm run lint` passa no projeto; a entrada de prova do passo 10 gera os
  4 erros esperados.
- Nenhuma fórmula do legado é portada nesta tarefa.

### Último passo
Commit na branch `feat/esqueleto-expo`: `Tarefa 0002: esqueleto Expo SDK 58 com TypeScript, lint e Jest`.
Sem push e sem merge na `main` (pedidos à parte).

**Aprovação do plano v2:** 2026-12-10, "Aprovado"
> Depois de aprovado, este plano não é editado. Uma mudança vira v2.1, com nova aprovação.

### Plano v2.1 (2026-12-10)
Muda só dois arquivos já listados no v2, por causa dos desvios D1 e D2 de "Erros e revisões". O resto do
v2 continua valendo.
| Ação | Arquivo | Mudança |
|---|---|---|
| 4 (complemento) | `tsconfig.json` | acrescentar `"types": ["jest"]` (o TypeScript 6 não carrega mais `@types/*` automaticamente) |
| 7 (complemento) | `src/brewing/index.ts` | em vez de `export {}`, exportar `INTERNAL_UNITS` (`volume: 'L'`, `mass: 'kg'`, `temperature: '°C'`, `gravity: 'SG'`, `as const`), que documenta a convenção métrica do `CLAUDE.md` |
| 7 (complemento) | `src/brewing/index.test.ts` | o smoke test confere `INTERNAL_UNITS` em vez de `toBeDefined()` |

Depois, os passos 9 a 12 do v2 são refeitos (format, verificações, `git status`, commit).

**Aprovação do plano v2.1:** 2026-12-10, "Aprovado"

## 6. Erros e revisões
- **2026-12-10, D1 — `typecheck` falhou (desvio, trabalho parado).** `npm run check` deu `TS2593: Cannot find
  name 'describe'` em `src/brewing/index.test.ts`. O TypeScript 6.0.3 do template não inclui mais os
  `@types/*` por padrão, e o `expo/tsconfig.base` não define `types`. Conferido sem gravar arquivo:
  `npx tsc --noEmit --types jest` passa. A correção exige mudar `tsconfig.json` além do previsto → v2.1.
- **2026-12-10, D2 — lint falhou (desvio, trabalho parado).** `import/namespace` (do `eslint-config-expo`)
  acusa "No exported names found in module './index'" no smoke test, porque `index.ts` só tinha `export {}`.
  Não dá para trocar por `require()` ou `import()` no teste, porque a regra de pureza proíbe os dois em
  `src/brewing/`. A correção exige mudar o conteúdo de `index.ts` → v2.1.
- **2026-12-10, observações (dentro do plano):**
  - `npx expo install … -- --save-dev` pôs `@types/jest`, `eslint-config-expo`, `jest` e `jest-expo` em
    `dependencies`. Foram movidos à mão para `devDependencies` no `package.json` e o lock foi atualizado com
    `npm install`. Mesmos arquivos do plano.
  - O script `web` do template foi retirado do `package.json` (só Android e iOS).
  - O npm 11 bloqueou o script de instalação de `@parcel/watcher@2.6.0` (dependência transitiva) por não
    estar em `allowScripts`. Não foi liberado; o `npm test` passou sem ele.
  - O template trouxe também `AGENTS.md`, `LICENSE`, `.claude/settings.json`, `.gitignore`,
    `assets/splash-icon.png` e `assets/favicon.png`. Nenhum foi copiado (o `splash-icon.png` não é
    referenciado pelo `app.json`).
  - `npm test` já passa (1 teste). `npm run format` reformatou `App.tsx`, `index.ts`, `eslint.config.js` e
    `src/brewing/index.test.ts` (aspas duplas, padrão do Prettier).

## 7. Fechamento
Arquivos tocados (conferidos com `git status --short -uall` em 2026-12-10):
- criados: `package.json`, `package-lock.json`, `app.json`, `tsconfig.json`, `index.ts`, `App.tsx`,
  `assets/icon.png`, `assets/android-icon-foreground.png`, `assets/android-icon-background.png`,
  `assets/android-icon-monochrome.png`, `eslint.config.js`, `.prettierignore`, `src/brewing/index.ts`,
  `src/brewing/index.test.ts`, este arquivo;
- alterados: `.gitignore`, `docs/escopo.md`, `docs/tarefas/README.md`;
- não versionados (ignorados): `node_modules/`, `.expo/`.

Verificações (2026-12-10):
- `npm run check`: `tsc --noEmit` sem erros, `expo lint` sem erros, Jest 1 suíte / 1 teste passando.
- `npx expo-doctor@1.21.9`: "20/20 checks passed. No issues detected!"
- Prova da regra de pureza (`npx eslint --stdin --stdin-filename src/brewing/probe.ts`, nada gravado): os 4
  erros esperados apareceram — `no-restricted-imports` para `react` e para `../ui/x`, `no-restricted-syntax`
  para `require('expo')` e para `import('../x')` (além de avisos de outras regras do `eslint-config-expo`).
- `package-lock.json`: 1292 entradas `resolved`, 0 fora de `https://registry.npmjs.org/`.
- `npm audit`: 22 vulnerabilidades moderadas, todas via `minimatch` antigo em dependências de `jest`/`jest-expo`
  e de `@expo/fingerprint` (dentro do `expo`). O `audit fix --force` rebaixaria para `expo@52`; não aplicado,
  conforme o plano. Só ferramentas de desenvolvimento/build; reavaliar quando o SDK atualizar.
- Nenhum `--force` nem `--legacy-peer-deps` usado.

- [x] Arquivos tocados (lista) batem com o plano aprovado (v2 + v2.1)
- [x] Testes passando (`npm run check`, ver acima)
- [x] Documentação atualizada (`docs/escopo.md`, índice)
- [x] Diagramas atualizados, quando houver (não há)
- [x] Erros e revisões registrados
- [x] Status "fechada"
- [x] Commit feito: na branch `feat/esqueleto-expo` (o hash não cabe no próprio commit; fica no `git log`)
