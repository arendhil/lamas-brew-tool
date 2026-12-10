# 0004 — Navegação, i18n e tema básico

- **Status:** fechada
- **Aberta em:** 2026-12-10

## 1. Contexto
Fatia seguinte da Fase 0 (`docs/escopo.md`): navegação com expo-router, i18n em pt-BR desde o início
(`CLAUDE.md`) e um tema visual básico a partir da identidade Lamas. Hoje o app é o `App.tsx` do template
(SDK 58), com texto fixo em inglês.

Referências consultadas (só leitura): `docs/legado.md` (navegação e ativos), CSS do legado
(`lamas-app-src/www/css/*.css`, só para levantar as cores) e as skills do plugin Expo
(`expo-overview`, `expo-project-structure`, `expo-router`). O servidor MCP do Expo não conectou nesta sessão.

## 2. Discussão

### 2.1 Navegação
- O legado é um **menu principal** que abre cada ferramenta; "voltar" no Android volta ao menu.
- Opções:
  - **A) Stack com tela inicial de menu.** Igual ao legado; cada fase acrescenta entradas no menu.
  - **B) Abas** (Calculadoras, Receitas, Brassagem). Faz sentido quando houver Receitas (Fase 2); hoje
    teria abas vazias.
- Recomendação: **A** agora. A troca para abas, se vier, é uma tarefa da Fase 2 (as rotas continuam as
  mesmas dentro de um grupo).
- Rotas em `src/app/` (só rotas, conforme a skill `expo-project-structure`), com alias `@/*` → `src/*`.
  `App.tsx` e `index.ts` saem; `main` passa a `expo-router/entry`.
- Telas desta tarefa: **Início** (menu, ainda sem ferramentas: só o título e a entrada "Sobre") e **Sobre**
  (nome, versão do app, créditos, aviso de que é uma reconstrução). Nenhuma tela de calculadora vazia: elas
  chegam na Fase 1.

### 2.2 i18n
- O escopo deixa em aberto se haverá en/es (decisão 6). O `CLAUDE.md` pede i18n desde o início.
- Opções:
  - **A) Módulo próprio e tipado** em `src/i18n/`: dicionário `pt-BR` como fonte das chaves, função
    `t(chave, parâmetros)` com chaves verificadas pelo TypeScript, interpolação simples e `Intl` (já no Hermes)
    para números e plurais. Sem dependência nova. `expo-localization` só entra quando houver um 2º idioma.
  - **B) `i18next` + `react-i18next`.** Completo (plurais, namespaces, detecção), mas são duas dependências
    de fora do ecossistema Expo para um único idioma.
  - **C) `i18n-js` + `expo-localization`** (o exemplo da documentação do Expo). Chaves não tipadas.
- Recomendação: **A**. Mantém a regra de dependências do `CLAUDE.md`, pega chave errada na compilação e é
  fácil de trocar por B depois, se o app ganhar vários idiomas.
- O módulo de i18n não depende de React: segue a mesma ideia de pureza de `src/brewing/` e é testado em
  ambiente node.

### 2.3 Tema
- Cores levantadas do CSS do legado: amarelo `#FECC00`, creme `#F9E6AC`, marrom `#4C4126`, laranja
  `#F7941E`, verde `#4B946A`, sombra `#A89767`, cinza-escuro `#333333`. O legado tem visual de quadro-negro
  (fonte "tiza", de giz).
- Fontes de marca (Blackflower, tiza3) dependem da decisão 7 (licença) e **não** entram agora: fontes do
  sistema. Nenhum arquivo é copiado do legado (`CLAUDE.md`), só os valores das cores.
- `src/theme.ts` com tokens: cores (nomes por função: fundo, texto, destaque…), espaçamento, tamanhos de
  fonte e raio. As telas usam só os tokens, nunca cores soltas.
- Claro e escuro: o `app.json` hoje força `light`. Opções: só um tema agora (claro, com as cores Lamas) ou
  já os dois. Recomendação: **um tema só agora**, com os tokens organizados para permitir o escuro depois
  (entra no backlog).

### 2.4 Testes
- Unidade (node): `t()` (interpolação, chave com parâmetro faltando), formatação de número pt-BR.
- Interface: testar a navegação (Início → Sobre) exige `@testing-library/react-native` (fora do ecossistema
  Expo, mas é a biblioteca usada pela própria documentação do Expo, e o `expo-router` traz utilitários de
  teste para ela). Opções: incluir agora ou deixar testes de interface para quando houver telas com lógica.
  Recomendação: **incluir agora**, com um teste que renderiza o Início e navega para o Sobre; isso deixa a
  base pronta para a Fase 1.

### 2.5 Regra de pureza
Com o alias `@/*`, um arquivo de `src/brewing/` poderia importar `@/components/...` e escapar da regra
atual, que só barra `../`. A regra passa a barrar também `@/*` (exceto `@/brewing/*`). A mesma regra vale
para `src/i18n/`, que não pode importar React/Expo.

### 2.6 Perguntas ao usuário
1. Navegação em pilha com menu inicial (A)?
2. Telas desta tarefa só Início e Sobre?
3. i18n com módulo próprio tipado (A)?
4. Tema único (claro) agora, com tema escuro no backlog?
5. Incluir `@testing-library/react-native` e o teste de navegação agora?

## 3. Proposta v1
- Dependências via `npx expo install`: `expo-router`, `react-native-safe-area-context`, `react-native-screens`,
  `expo-linking`, `expo-constants` (o `expo-status-bar` já existe); de desenvolvimento:
  `@testing-library/react-native`.
- `package.json`: `main` → `expo-router/entry`. `app.json`: `scheme` (`lamasbrewtool`), plugin `expo-router`.
  `tsconfig.json`: `paths` `@/*` → `./src/*`.
- Apagar `App.tsx` e `index.ts`.
- Criar:
  - `src/app/_layout.tsx` (Stack, títulos via `t()`, cores do tema no cabeçalho);
  - `src/app/index.tsx` (Início) e `src/app/about.tsx` (Sobre);
  - `src/theme.ts` (tokens);
  - `src/i18n/index.ts` (`t()`, formatação de número) e `src/i18n/pt-BR.ts` (textos);
  - testes: `src/i18n/index.test.ts` e `src/app/navigation.test.tsx` (ou em `src/screens/`, conforme o
    enxugador).
- `eslint.config.js`: regra de pureza ampliada (2.5) e aplicada também a `src/i18n/`.
- `docs/escopo.md`: marcar esta fatia como feita; `docs/backlog.md`: tema escuro, troca para abas na Fase 2.
- Verificação: `npm run check`, `npx expo-doctor@1.21.9`, prova da regra de pureza via `eslint --stdin`.
  Rodar o app em emulador/aparelho continua fora: nesta máquina não há SDK Android (`ANDROID_HOME` vazio,
  sem `adb` nem `emulator`), e iOS exige macOS. Ver o app de verdade fica para o usuário (Expo Go no
  celular, via `npx expo start`) ou para uma tarefa própria de ambiente.

**Validação da v1:** 2026-12-10, "V1 validada". Respostas de 2.6: as recomendações (pilha com menu inicial;
só Início e Sobre; i18n próprio tipado; tema único claro, escuro no backlog; `@testing-library/react-native`
e teste de navegação agora).

## 4. Revisões
### Enxugador
A v1 está bem dimensionada. Dá para enxugá-la mais: tirar o que ainda não tem quem use (formatação de número, escala de tokens), juntar as regras de pureza num bloco só e definir onde ficam os testes. Também falta listar os arquivos que o expo-router gera.

1. **O que mudar:** não colocar formatação de número nem plurais via `Intl` em `src/i18n/` agora. O `t()` fica só com a busca da chave e a interpolação `{param}`, e o teste cobre só isso. **Por quê:** Início e Sobre não formatam número. A formatação chega com a primeira calculadora (Fase 1), já com um caso de uso real e com o comportamento do `Intl` no Hermes conferido. **Impacto:** médio. **Custo:** baixo.

2. **O que mudar:** dicionário `pt-BR` plano e `as const`, com chaves do tipo `"about.title"` e `type Key = keyof typeof ptBR`. Sem tipagem de parâmetros por chave. Fica registrado no código o que acontece quando falta um parâmetro: o `{x}` continua visível. **Por quê:** é o mínimo que pega chave errada na compilação. Tipos recursivos para chaves aninhadas e parâmetros tipados não se pagam com duas telas. **Impacto:** médio. **Custo:** baixo.

3. **O que mudar:** um único bloco de pureza com `files: ["src/brewing/**", "src/i18n/**"]` e mensagem genérica. Nele ficam barrados `../`, `@/*` (sem a exceção `@/brewing/*`), `require` e `import()`. **Por quê:** fica um bloco em vez de dois quase iguais, e sem a exceção a regra é mais simples de provar. Dentro da pasta, o import relativo `./` já basta. **Impacto:** médio. **Custo:** baixo.

4. **O que mudar:** o teste de navegação fica em `src/__tests__/navigation.test.tsx`, usa `renderRouter` de `expo-router/testing-library` e importa as telas reais. Nada de `src/screens/`. **Por quê:** arquivo de teste dentro de `src/app/` vira rota (ou gera aviso) no expo-router. Uma pasta `screens/` só para isso seria uma camada a mais. **Impacto:** médio. **Custo:** baixo.

5. **O que mudar:** `src/theme.ts` só com os tokens que as duas telas usam: algumas cores por função e talvez um `spacing`. A paleta Lamas completa entra como comentário ou constante, sem escala de fontes e raios por enquanto. Nada de estrutura para o tema escuro: o backlog já registra esse item. **Por quê:** os tokens crescem junto com as telas da Fase 1, e montar a estrutura de claro/escuro antes da hora é construir antecipado. **Impacto:** baixo. **Custo:** baixo.

6. **O que mudar:** listar no plano v2 os arquivos gerados. `npx expo start` e `expo-doctor` com expo-router geram `expo-env.d.ts` e `.expo/` (os dois já estão no `.gitignore`, linhas 2 e 6). Decidir se o `tsconfig.json` precisa de `include` para eles. **Por quê:** a regra de desvio do `CLAUDE.md` para o trabalho se aparecer um arquivo gerado fora da lista. **Impacto:** alto (evita parada). **Custo:** baixo.

7. **O que mudar:** avaliar `experiments.typedRoutes` no `app.json`. Ele dá `href` tipado sem dependência nova e combina com a escolha de i18n tipado. Se entrar, gera `.expo/types/` (ver item 6). **Por quê:** pega rota errada na compilação, o que ajuda quando a Fase 1 acrescentar várias telas. **Impacto:** baixo. **Custo:** baixo.

8. **O que mudar:** a versão no Sobre deve vir de `Constants.expoConfig?.version` (o `expo-constants` já é exigido pelo router) e não de `expo-application`. **Por quê:** não traz dependência extra. **Impacto:** baixo. **Custo:** baixo.

**Já está bom:** módulo de i18n próprio e sem React, testado em node, pilha com menu inicial, alias `@/*` e nenhuma tela de calculadora vazia.

Nenhum texto com instrução embutida foi encontrado nos arquivos lidos.

Arquivos lidos:
- C:\repos\clientes\lamas-brew-tool\docs\tarefas\0004-navegacao-i18n-tema.md
- C:\repos\clientes\lamas-brew-tool\docs\escopo.md
- C:\repos\clientes\lamas-brew-tool\docs\backlog.md
- C:\repos\clientes\lamas-brew-tool\package.json
- C:\repos\clientes\lamas-brew-tool\app.json
- C:\repos\clientes\lamas-brew-tool\tsconfig.json
- C:\repos\clientes\lamas-brew-tool\eslint.config.js
- C:\repos\clientes\lamas-brew-tool\src\brewing\index.test.ts
- C:\repos\clientes\lamas-brew-tool\.gitignore (só busca por `expo-env`/`.expo`)
### Paranoico
A proposta v1 tem riscos baixos de segurança. As falhas reais estão em três pontos: a regra de pureza (padrão de glob que deixa passar imports), arquivos gerados ou alterados por comandos que o plano não lista, e o typecheck num clone limpo se `typedRoutes` entrar.

1. **Gravidade:** alta. **Problema:** no `no-restricted-imports`, os padrões seguem a sintaxe do gitignore, em que `*` não atravessa `/`. Um padrão só `@/*` não barra `@/components/Button`. **Cenário de falha:** `src/brewing/abv.ts` importa `@/components/x` e o lint passa. **Mitigação:** usar `["@/*", "@/**"]`, como o bloco atual já faz com `../`. Provar via `eslint --stdin` com import aninhado (`@/a/b`), com `./../x` e com `export * from "@/a/b"`, tanto em `src/brewing/` quanto em `src/i18n/`.

2. **Gravidade:** média. **Problema:** comandos que alteram arquivos fora da lista. `npx expo install expo-router` adiciona sozinho o plugin ao `app.json`, o que pode duplicar a edição manual. O `package-lock.json` muda e não está listado. **Cenário de falha:** o plugin fica duplicado ou aparece no lockfile uma alteração não prevista, e a regra de desvio para o trabalho. **Mitigação:** o v2 lista `package-lock.json`, diz que o `app.json` pode ser alterado pelo install e fixa a ordem: instalar primeiro, depois editar e conferir.

3. **Gravidade:** média. **Problema:** o `@testing-library/react-native` pode entrar em conflito de peer com o React 19.3 (versões antigas exigem `react-test-renderer`). **Cenário de falha:** o install falha e alguém usa `--legacy-peer-deps` ou `--force` fora do plano. **Mitigação:** o v2 fixa a versão compatível e proíbe essas flags sem nova versão do plano.

4. **Gravidade:** média. **Problema:** se `typedRoutes` (item 7 do enxugador) entrar, o typecheck passa a depender de `.expo/types` e `expo-env.d.ts`, que estão no `.gitignore` e só são gerados pelo `expo start`. **Cenário de falha:** num clone limpo ou numa CI, `npm run check` falha ou passa sem os tipos de rota. **Mitigação:** rejeitar `typedRoutes` agora, ou documentar e testar `npm run check` sem `.expo/`.

5. **Gravidade:** baixa. **Problema:** se a interpolação de `t()` usar `String.replace` com string, sequências como `$&` e `$1` no valor são interpretadas. Também pode haver substituição recursiva quando o valor contém `{x}`. **Cenário de falha:** um nome de receita (Fase 2) com `$&` aparece corrompido. **Mitigação:** usar um replacer em função e uma única passada, com testes para `$&` e para um valor com `{x}`.

6. **Gravidade:** baixa. **Problema:** `Constants.expoConfig?.version` pode vir `undefined`, e a versão existe em dois lugares (`package.json` e `app.json`). **Cenário de falha:** o Sobre mostra "undefined", ou uma versão diferente da loja. **Mitigação:** ter um texto de fallback e definir uma única fonte da versão (`app.json`).

7. **Gravidade:** baixa. **Problema:** com o `scheme`, toda rota pode ser aberta por deep link, inclusive a `_sitemap` de depuração do expo-router. **Cenário de falha:** na Fase 2, uma rota que age ao montar a partir de parâmetros (ex.: excluir receita) é disparada por um link externo. **Mitigação:** registrar como regra que rotas não executam ações destrutivas a partir de parâmetros, e verificar ou desativar a `_sitemap` em produção.

8. **Gravidade:** baixa. **Problema:** ambiguidades no texto. A linha 89 ainda diz "(ou em `src/screens/`, conforme o enxugador)". Os testes de i18n precisam do docblock `@jest-environment node`, porque o preset `jest-expo` não é node. **Mitigação:** o v2 fixa o caminho e o docblock.

9. **Gravidade:** baixa. **Problema:** contraste da paleta. Amarelo `#FECC00` ou laranja sobre creme fica ilegível. **Mitigação:** tokens por função, com pares texto/fundo de contraste verificado (AA).

10. **Gravidade:** baixa. **Problema:** com o edge-to-edge obrigatório no Android, uma tela sem header ou sem safe-area fica sob a barra de status. **Mitigação:** usar o header da Stack ou `SafeAreaView` em todas as telas.

Não encontrei texto com instrução embutida nos arquivos lidos.

Arquivos lidos (não abri nenhum arquivo proibido, nem `.env*`, keystores ou credenciais, e não busquei termos sensíveis):
- C:\repos\clientes\lamas-brew-tool\docs\tarefas\0004-navegacao-i18n-tema.md
- C:\repos\clientes\lamas-brew-tool\docs\escopo.md
- C:\repos\clientes\lamas-brew-tool\package.json
- C:\repos\clientes\lamas-brew-tool\eslint.config.js
- C:\repos\clientes\lamas-brew-tool\app.json
- C:\repos\clientes\lamas-brew-tool\tsconfig.json
- C:\repos\clientes\lamas-brew-tool\.gitignore
- C:\repos\clientes\lamas-brew-tool\src\brewing\index.test.ts
- listagem (glob) de C:\repos\clientes\lamas-brew-tool\src e da raiz

## 5. Plano v2

Versões conferidas em 2026-12-10 (`expo/bundledNativeModules.json` do SDK 58 e npm):
`expo-router` ~58.0.35, `react-native-safe-area-context` ~5.11.1, `react-native-screens` ~4.31.0,
`expo-linking` ~58.0.17, `expo-constants` ~58.0.16, `@expo/metro-runtime` ~58.0.19 (peer obrigatório do
router); `@expo/log-box` (outro peer obrigatório) já vem com o `expo`. `@testing-library/react-native` 14.1.1
pede `react >=19`, `react-native >=0.78`, `jest >=29` e o peer `test-renderer ^1` (1.3.3, `react ^19`):
compatível com React 19.3 / RN 0.88 / Jest 30, sem `react-test-renderer`.

### Acatado e rejeitado
| Item | Decisão | Motivo / como entra |
|---|---|---|
| E1 sem `Intl` agora | Acatado | `t()` só busca a chave e interpola. Formatação de número fica para a 1ª calculadora. |
| E2 dicionário plano `as const` | Acatado | `pt-BR.ts` com chaves `"about.title"`; `type Key = keyof typeof ptBR`. Parâmetro faltando deixa `{x}` visível (comentado no código e testado). |
| E3 um bloco de pureza | Acatado | `files: ["src/brewing/**", "src/i18n/**"]`, sem exceção `@/brewing/*`, mensagem genérica. |
| P1 padrões que não atravessam `/` | Acatado | `@/*` + `@/**` e `../*` + `../**`; além disso, `no-restricted-syntax` com regex para qualquer `..` no caminho em `import`/`export … from` (cobre `./../x`). Prova via `eslint --stdin` nas duas pastas (passo 10). |
| E4 / P8 local dos testes | Acatado | `src/__tests__/navigation.test.tsx` com `renderRouter` de `expo-router/testing-library`. Testes de i18n e tema com `/** @jest-environment node */`. Sem `src/screens/`. |
| E5 tokens mínimos | Acatado | `src/theme.ts` só com o que as duas telas usam; paleta Lamas como constante. Sem estrutura de tema escuro. |
| P9 contraste | Acatado | Os tokens formam pares texto/fundo; `src/theme.test.ts` calcula o contraste WCAG e exige ≥ 4,5 em cada par. |
| E6 arquivos gerados | Acatado | `.expo/` e `expo-env.d.ts` (já ignorados). Sem `include` novo no `tsconfig.json`, porque `typedRoutes` não entra. |
| E7 `typedRoutes` | Rejeitado | Por P4: o typecheck passaria a depender de arquivos gerados e ignorados. Vai para o backlog. |
| P4 | Acatado | Ver E7. |
| E8 / P6 versão no Sobre | Acatado | `Constants.expoConfig?.version`, com fallback "—". A fonte da versão é o `app.json` (comentado no Sobre); o `version` do `package.json` não é usado pelo app. |
| P2 ordem e arquivos dos installs | Acatado | Instalar primeiro, depois editar `app.json`, conferindo que o plugin `expo-router` aparece uma vez só. `package-lock.json` listado. |
| P3 peer do testing-library | Acatado | Versões acima, instaladas juntas. `--force` e `--legacy-peer-deps` proibidos. Se o `expo install` puser os pacotes em `dependencies`, eles são movidos para `devDependencies` (como na 0002). |
| P5 interpolação | Acatado | `replace(/\{(\w+)\}/g, função)` numa passada; testes com `$&` e com valor contendo `{x}`. |
| P7 deep links e `_sitemap` | Acatado em parte | Nenhuma rota desta tarefa age a partir de parâmetros. Registrados no backlog: a regra "rotas não executam ações destrutivas a partir de parâmetros" (para a Fase 2) e "conferir/desativar a `_sitemap` em produção" (antes da Fase 5). |
| P10 safe area | Acatado | As duas telas usam o header da Stack e `ScrollView` com `contentInsetAdjustmentBehavior="automatic"`. |

### Arquivos
- **Criados:** `src/app/_layout.tsx`, `src/app/index.tsx`, `src/app/about.tsx`, `src/theme.ts`,
  `src/theme.test.ts`, `src/i18n/index.ts`, `src/i18n/pt-BR.ts`, `src/i18n/index.test.ts`,
  `src/__tests__/navigation.test.tsx`.
- **Apagados:** `App.tsx`, `index.ts`.
- **Alterados:** `package.json`, `package-lock.json`, `app.json`, `tsconfig.json`, `eslint.config.js`,
  `docs/escopo.md`, `docs/backlog.md`, `docs/tarefas/README.md`, este arquivo.
- **Gerados e ignorados:** `node_modules/`, `.expo/`, possivelmente `expo-env.d.ts`.

Conteúdo das edições:
- `package.json`: `"main": "expo-router/entry"`.
- `app.json`: `"scheme": "lamasbrewtool"`, `"plugins": ["expo-router"]` (uma vez).
- `tsconfig.json`: `"paths": { "@/*": ["./src/*"] }`.
- `docs/escopo.md`: a fatia "navegação, i18n e tema" passa para "feitas" (0004).
- `docs/backlog.md`, novas linhas (origem 0004): tema escuro; troca da pilha por abas quando houver
  Receitas (Fase 2); `typedRoutes`; regra de rotas sem ação destrutiva por parâmetro (Fase 2); conferir ou
  desativar a `_sitemap` em produção (antes da Fase 5).

### Comandos
| Passo | Comando | Arquivos gerados / alterados |
|---|---|---|
| 1 | `git switch -c feat/navegacao-i18n-tema` | nenhum |
| 2 | `npx expo install expo-router react-native-safe-area-context react-native-screens expo-linking expo-constants @expo/metro-runtime` | `package.json`, `package-lock.json`, talvez `app.json` (plugin) |
| 3 | `npx expo install @testing-library/react-native@^14.1.1 test-renderer@^1.3.3 -- --save-dev` | `package.json`, `package-lock.json` |
| 4 | Conferir `app.json` e `package.json`; aplicar as edições acima e a do `tsconfig.json` | — |
| 5 | Apagar `App.tsx` e `index.ts`; criar os arquivos de `src/` | listados acima |
| 6 | Editar `eslint.config.js` (bloco único de pureza) | — |
| 7 | Editar `docs/escopo.md`, `docs/backlog.md` e este arquivo | — |
| 8 | `npm run format` | reformata arquivos já listados |
| 9 | `npm run check`; `npx expo-doctor@1.21.9` | `.expo/` (ignorado) |
| 10 | Prova da pureza: `npx eslint --stdin --stdin-filename src/brewing/probe.ts` e `… src/i18n/probe.ts`, com a mesma entrada: `import React from 'react'`, `import a from '@/a/b'`, `import b from './../x'`, `import c from '../ui/x'`, `export * from '@/a/b'`, `require('x')`, `import('y')`. Espera erro de pureza em cada uma das 7 linhas, nas duas pastas. | nada gravado |
| 11 | `npm audit` (só registro); conferir que todo `resolved` do lock aponta para `registry.npmjs.org`; `git status --short -uall` só com os arquivos listados | — |
| 12 | Commit | — |

Se algum passo exigir arquivo, dependência ou flag fora desta lista, o trabalho para e vira v2.1.

### Testes automatizados
- `src/i18n/index.test.ts` (node): chave simples; interpolação de um e de vários parâmetros; parâmetro
  faltando mantém `{x}`; valor com `$&` sai literal; valor contendo `{x}` não é reinterpolado.
- `src/theme.test.ts` (node): todo par texto/fundo do tema tem contraste ≥ 4,5 (WCAG AA).
- `src/__tests__/navigation.test.tsx`: renderiza o Início com `renderRouter`, encontra a entrada "Sobre"
  (texto vindo de `t()`), toca nela e confere a rota `/about` e o título do Sobre.
- `src/brewing/index.test.ts` continua passando.
- Lint como teste de arquitetura: passo 10.

### Último passo
Commit na branch `feat/navegacao-i18n-tema`: `Tarefa 0004: navegação com expo-router, i18n pt-BR e tema`.
Sem push e sem merge.

**Aprovação do plano v2:** 2026-12-10, "Aprovado"
> Depois de aprovado, este plano não é editado. Uma mudança vira v2.1, com nova aprovação.

### Plano v2.1 (2026-12-10)
Muda só o passo 3 do v2, por causa do desvio D1. O resto do v2 continua valendo.

| Passo | Comando | Arquivos gerados / alterados |
|---|---|---|
| 3a (novo) | `npx expo install react-dom` — instala a versão do SDK 58 (`19.3.0`, conferida em `expo/bundledNativeModules.json`), igual à do `react`, como dependência do app | `package.json`, `package-lock.json` |
| 3b | `npx expo install @testing-library/react-native@^14.1.1 test-renderer@^1.3.3 -- --save-dev` (o mesmo do v2) | `package.json`, `package-lock.json` |
| 3c | Se os dois pacotes de teste ficarem em `dependencies` (o `expo install` já os escreveu lá antes de falhar), movê-los para `devDependencies` e rodar `npm install`, como o v2 já previa | `package.json`, `package-lock.json` |

Justificativa: o `react-dom` não é dependência nova de fato, já está na árvore como peer do router; o que muda é
fixá-lo na versão do SDK. Conferido sem gravar nada: `npm install --save-dev --dry-run` com
`react-dom@19.3.0` resolve sem erro. Continuam proibidos `--force` e `--legacy-peer-deps`.

**Aprovação do plano v2.1:** 2026-12-10, "Aprovado"

## 6. Erros e revisões
- **2026-12-10, D1 — instalação do testing-library falhou (desvio, trabalho parado).** Passos 1 e 2 feitos:
  branch criada; o `expo install` do router instalou os 6 pacotes e acrescentou sozinho
  `"plugins": ["expo-router"]` ao `app.json` (uma vez só; ele também reformatou `platforms` em várias
  linhas, o que o `npm run format` desfaz). No passo 3, `npm install --save-dev` falhou com `ERESOLVE`:
  - os pacotes `@radix-ui/*` do `expo-router` e o `@expo/metro-runtime` têm `react-dom` como peer; o
    npm instalou automaticamente `react-dom@19.3.1` no passo 2, e ele exige `react@^19.3.1`;
  - o SDK 58 fixa `react@19.3.0` (e `react-dom@19.3.0`), então a árvore ficou com um peer inválido e
    qualquer instalação seguinte é recusada;
  - antes de falhar, o `expo install` escreveu `@testing-library/react-native` e `test-renderer` em
    `dependencies` do `package.json`.
  A correção exige instalar `react-dom` na versão do SDK, fora do plano → v2.1.
- **2026-12-10, execução do v2.1.** `npx expo install react-dom` instalou `react-dom@19.3.0`; o
  testing-library instalou em seguida. Os dois pacotes de teste estavam em `dependencies` e foram movidos
  para `devDependencies` (passo 3c); o lock confirma.

## 7. Fechamento
Arquivos tocados (`git status --short -uall`, 2026-12-10), iguais à lista do v2/v2.1:
- criados: `src/app/_layout.tsx`, `src/app/index.tsx`, `src/app/about.tsx`, `src/theme.ts`, `src/theme.test.ts`,
  `src/i18n/index.ts`, `src/i18n/pt-BR.ts`, `src/i18n/index.test.ts`, `src/__tests__/navigation.test.tsx`,
  este arquivo;
- apagados: `App.tsx`, `index.ts`;
- alterados: `package.json`, `package-lock.json`, `app.json`, `tsconfig.json`, `eslint.config.js`,
  `docs/escopo.md`, `docs/backlog.md`, `docs/tarefas/README.md`;
- gerado e ignorado: `.expo/`. O `expo-env.d.ts` não foi gerado.

Verificações (2026-12-10):
- `npm run check`: typecheck e lint sem erros; `format:check` ok; Jest 4 suítes / 12 testes passando
  (i18n 6, tema 4, navegação 1, brewing 1).
- `npx expo-doctor@1.21.9`: "20/20 checks passed. No issues detected!"
- Prova da pureza (`eslint --stdin`, nada gravado) em `src/brewing/probe.ts` e `src/i18n/probe.ts`: erro de
  pureza nas 7 linhas da entrada (`react`, `@/a/b`, `./../x`, `../ui/x`, `export * from '@/a/b'`,
  `require`, `import()`), nas duas pastas.
- `package-lock.json`: 1366 entradas `resolved`, 0 fora de `https://registry.npmjs.org/`.
- `npm audit`: as mesmas 22 vulnerabilidades moderadas da 0002 (já no backlog); nada novo.
- Nenhum `--force` nem `--legacy-peer-deps`.
- O app não foi aberto em aparelho/emulador (não há SDK Android aqui); para ver: `npx expo start` e Expo Go.

- [x] Arquivos tocados (lista) batem com o plano aprovado (v2 + v2.1)
- [x] Testes passando (`npm run check`, ver acima)
- [x] Documentação atualizada (`docs/escopo.md`, `docs/backlog.md`, índice)
- [x] Diagramas atualizados, quando houver (não há)
- [x] Erros e revisões registrados
- [x] Pendências deixadas para depois registradas em `docs/backlog.md` (5 itens novos)
- [x] Status "fechada"
- [x] Commit feito: na branch `feat/navegacao-i18n-tema` (o hash fica no `git log`)
