# 0005 — README do projeto

- **Status:** fechada
- **Aberta em:** 2026-12-10

## 1. Contexto
O repositório não tem `README.md` na raiz. Quem chega ao projeto (outro desenvolvedor ou o próprio usuário
depois de um tempo) precisa abrir `CLAUDE.md`, `package.json` e as tarefas para descobrir como instalar,
rodar, testar e gerar builds. O usuário pediu um README com informações gerais e os comandos importantes:
build por plataforma, testes, versões das bibliotecas e outras informações críticas para começar rápido.

## 2. Discussão
- **Idioma:** pt-BR, como toda a documentação (`CLAUDE.md`, Convenções).
- **Build para as plataformas:** o EAS ainda não está configurado (não há `eas.json`). Essa fatia da Fase 0
  depende das decisões em aberto 1 (quem publica) e 3 (plataformas) de `docs/escopo.md`. Opções:
  - (a) escrever agora os comandos `eas build` previstos;
  - (b) documentar só o que funciona hoje (rodar em desenvolvimento com Expo Go ou emulador) e deixar uma
    seção "Build para as lojas" dizendo que está pendente, com link para o escopo.
  - Proposta: **(b)**. Comandos que ainda não funcionam no repositório induzem a erro. A tarefa do EAS
    completa a seção (registrado no backlog no fechamento).
- **Versões das bibliotecas:** repetir versões no README cria uma segunda fonte que pode ficar desatualizada.
  Opções: (a) copiar todas as versões; (b) listar só as principais (Expo SDK, React Native, React,
  TypeScript, expo-router, Jest) e dizer que `package.json`/`package-lock.json` são a fonte da verdade;
  (c) não listar versões. Proposta: **(b)**, com a regra "dependências novas entram com `npx expo install`".
  O item "Documentação atualizada" do checklist de fechamento já cobre manter o README em dia.
- **Versão do Node:** o `package.json` não tem `engines`. Adicionar `engines` mudaria o comportamento do npm
  e está fora do escopo de um README. Proposta: informar as versões usadas no desenvolvimento
  (Node 26.12, npm 11.20) sem impor mínimo.
- **Testes automatizados:** a tarefa só cria documentação. Não há código novo para testar. A verificação é
  manual (comandos citados existem nos scripts, links relativos apontam para arquivos existentes) e o
  `npm run check` precisa continuar passando (o Prettier ignora `*.md`).

## 3. Proposta v1
Criar `README.md` na raiz, em pt-BR, com as seções:

1. **Lamas Brew Tool** — o que é (calculadora cervejeira, reconstrução do app de 2016), situação atual
   (Fase 0, sem publicação nas lojas) e link para `docs/escopo.md`.
2. **Pré-requisitos** — Node e npm (versões usadas: Node 26.12, npm 11.20), app Expo Go no celular para
   testes rápidos; Android Studio (emulador) opcional; iOS: simulador exige macOS, no Windows usar Expo Go
   num iPhone ou, no futuro, builds EAS.
3. **Primeiros passos** — `npm ci`, `npm start` (QR code para o Expo Go), `npm run android` / `npm run ios`.
4. **Scripts** — tabela com `start`, `android`, `ios`, `typecheck`, `lint`, `format`, `format:check`, `test`
   e `check`, com o que cada um faz.
5. **Testes e qualidade** — `npm run check` antes de todo commit; `npm test` e `npx jest --watch`;
   onde ficam os testes; a lógica de `src/brewing/` tem cobertura obrigatória; `npx expo-doctor` para
   checar a saúde do projeto.
6. **Build para as lojas** — ainda não configurado; será feito com EAS (perfis development, preview e
   production), depende das decisões 1 e 3; as credenciais de build ficam no EAS, nunca no git.
7. **Stack e versões** — tabela curta: Expo SDK 58, React Native 0.88, React 19.3, TypeScript 6.0,
   expo-router 58, Jest 30 + jest-expo, ESLint 9 + Prettier 3. Aviso: fonte da verdade é o `package.json`;
   instalar dependências com `npx expo install`; `react`/`react-dom` fixos na mesma versão.
8. **Estrutura** — árvore resumida de `src/` (`app/` só rotas, `brewing/` lógica pura sem React/Expo,
   `i18n/`, `theme.ts`), `assets/`, `docs/`.
9. **Convenções e fluxo de trabalho** — resumo com links: `CLAUDE.md` (regras e fluxo de decisão),
   `docs/tarefas/`, `docs/backlog.md`, `docs/legado.md`; branches `feat/…`, `fix/…`, `docs/…`; commits em
   português; textos de interface via i18n; unidades internas métricas.
10. **Problemas comuns** — quebras de linha (LF garantido por `.gitattributes`, mesmo com
    `core.autocrlf=true`); conflito de peer dependency (`ERESOLVE`) ao instalar pacotes com `npm install`
    em vez de `npx expo install`.

Arquivos: `README.md` (novo), `docs/tarefas/0005-readme.md`, `docs/tarefas/README.md` e, no fechamento,
`docs/backlog.md` (item: completar a seção de build do README na tarefa do EAS).
Branch: `docs/readme`.

**Validação da v1:** 2026-12-10 — "V1 validada"

## 4. Revisões
### Enxugador
## Parecer do enxugador
A proposta cobre o pedido, mas tem dez seções e várias repetem o `package.json`, o `CLAUDE.md` ou umas às outras. Dá para chegar a umas 6 seções, mais curtas e com menos coisas que podem ficar desatualizadas.

1. **O que mudar:** juntar as seções 3 (Primeiros passos), 4 (Scripts) e 5 (Testes e qualidade) numa seção só, "Comandos". Nela entram `npm ci`, `npm start`, `npm run android`/`ios` e `npm run check`, explicando que o `check` roda typecheck, lint, format:check e test. A tabela de scripts sai. **Por quê:** a tabela repete o `package.json` e os mesmos comandos aparecem em três seções. **Impacto:** médio. **Custo:** baixo.

2. **O que mudar:** a seção 9 (Convenções) passa a ter só links: `CLAUDE.md` para as regras e o fluxo, mais `docs/tarefas/`, `docs/backlog.md` e `docs/legado.md`. Sai o resumo de branches, commits, i18n e unidades. **Por quê:** o `CLAUDE.md` é a fonte das regras. Um resumo no README vira uma segunda fonte, que vai divergir quando uma regra mudar. **Impacto:** médio. **Custo:** baixo.

3. **O que mudar:** a seção 7 (Stack e versões) vira uma lista curta, sem coluna de observações: Expo SDK 58, que já define React Native, React e expo-router, mais TypeScript e Jest. Depois, uma linha dizendo que a fonte da verdade é o `package.json` e que dependências se instalam com `npx expo install`. **Por quê:** atende ao pedido de versões e diminui o que precisa ser atualizado a cada troca de SDK. **Impacto:** baixo. **Custo:** baixo.

4. **O que mudar:** apagar a seção 10 (Problemas comuns). O aviso de `ERESOLVE` vira meia frase junto da regra do `npx expo install` (item 3). O aviso de LF sai. **Por quê:** o `.gitattributes` já resolve o LF sem nenhuma ação de quem chega, então o aviso é ruído. O `ERESOLVE` é só a consequência de não seguir a regra do item 3. **Impacto:** baixo. **Custo:** baixo.

5. **O que mudar:** na seção 6 (Build), deixar duas linhas: "ainda não configurado; será feito com EAS; ver `docs/escopo.md`" e "credenciais ficam no EAS, nunca no git". Os perfis development, preview e production não entram. Também dá para não criar o item no `docs/backlog.md`: o `escopo.md` já tem "a seguir: EAS", e o item "Documentação atualizada" do checklist da tarefa do EAS obriga a atualizar o README. **Por quê:** os perfis ainda são decisão pendente, e com isso o fechamento toca um arquivo a menos. **Impacto:** baixo. **Custo:** baixo.

6. **O que mudar:** a seção 8 (Estrutura) descreve só `src/`, em 3 ou 4 linhas (`app/` só rotas, `brewing/` lógica pura, `i18n/`, `theme.ts`), sem árvore de `docs/`. **Por quê:** o `CLAUDE.md` ("Organização") já descreve `docs/`, e o item 2 já leva o leitor até lá. **Impacto:** baixo. **Custo:** baixo.

7. **O que mudar:** em Pré-requisitos, citar só a versão do Node (o npm vem junto) e deixar claro que `npm run ios` (`expo start --ios`) só funciona no macOS. O `npx expo-doctor` pode ser citado, mas com o aviso de que ele baixa o pacote na hora: não está nas dependências. **Por quê:** evita um comando que falha no Windows, que é a máquina de desenvolvimento atual. **Impacto:** baixo. **Custo:** baixo.

8. **Para as próximas fases:** escrever o README como porta de entrada que aponta para os outros documentos, sem copiar conteúdo deles. Assim as fases 1 a 5 só acrescentam links ou linhas, sem reescrever seções. Não há nada a construir agora.

Não encontrei nenhuma instrução embutida nos arquivos lidos.

**Já está bom:** a decisão de documentar só o que funciona hoje, não impor `engines`, não acrescentar nenhuma dependência e usar a branch `docs/readme`.

Arquivos lidos:
- C:\repos\clientes\lamas-brew-tool\CLAUDE.md
- C:\repos\clientes\lamas-brew-tool\docs\tarefas\0005-readme.md
- C:\repos\clientes\lamas-brew-tool\package.json
- C:\repos\clientes\lamas-brew-tool\docs\escopo.md
- C:\repos\clientes\lamas-brew-tool\docs\backlog.md
- listagem de C:\repos\clientes\lamas-brew-tool\src e C:\repos\clientes\lamas-brew-tool\docs (só os nomes dos arquivos)

### Paranoico
## Parecer do paranoico
A proposta tem pouco risco por ser só documentação. Os pontos fracos são dois: o README pode virar uma segunda fonte das regras (concorrendo com o `CLAUDE.md`) e pode trazer comandos que falham ou que geram artefatos sem que o plano v2 os declare.

1. **Gravidade:** média. **Problema:** a seção 9 resume as regras do `CLAUDE.md`, o que cria uma segunda fonte de regras de processo. **Cenário de falha:** o `CLAUDE.md` muda (por exemplo, a lista de exceções da trava ou as frases de aprovação aceitas) e o README continua com o texto antigo. Um colaborador ou agente segue o README e contorna a trava ou entende que "ok" vale como aprovação. **Mitigação:** não repetir no README a trava de aprovação, o fluxo de decisão nem as regras de segurança. Colocar só os links e a frase "em caso de divergência, vale o `CLAUDE.md`".

2. **Gravidade:** média. **Problema:** `npx expo-doctor` não está nas devDependencies, então o `npx` baixa do npm, sem versão fixada, o pacote mais recente no momento. **Cenário de falha:** cai num pacote comprometido ou numa versão incompatível com o SDK 58, e o diagnóstico sai enganoso ou código não revisado roda na máquina. **Mitigação:** fixar a versão no README (por exemplo, `npx expo-doctor@<versão>`) ou tirar o comando por enquanto. Se ele for rodado para verificar a tarefa, o plano v2 tem que listá-lo junto com o que ele gera (`.expo/`, cache do npx).

3. **Gravidade:** média. **Problema:** `npm run ios` (`expo start --ios`) não funciona no Windows, que é a plataforma de desenvolvimento. A seção 3 apresenta `npm run android` e `npm run ios` lado a lado. **Cenário de falha:** um dev no Windows segue os "Primeiros passos", recebe erro e acha que o setup está quebrado. **Mitigação:** marcar `ios` como "só macOS" na seção 3 e também na tabela de scripts. Dizer que `android` exige um emulador aberto ou um dispositivo conectado.

4. **Gravidade:** média. **Problema:** risco de expor dados no README, já que ele é a primeira coisa a aparecer se o repositório for publicado ou compartilhado. **Cenário de falha:** o texto inclui o caminho local do legado (`C:\repos\clientes\...`), o nome do cliente ou da loja como dono (a decisão em aberto 1 ainda não foi tomada), uma conta Expo/EAS, um ID de projeto ou um e-mail. **Mitigação:** na seção 1, falar do legado sem caminho absoluto e sem dizer quem é o dono da marca. Na seção 6, não citar contas nem identificadores do EAS.

5. **Gravidade:** baixa. **Problema:** a frase "LF garantido mesmo com `core.autocrlf=true`" vale para checkouts novos. Clones feitos antes da 0003 podem continuar com CRLF até rodarem `git add --renormalize` ou um novo checkout. **Mitigação:** reescrever a frase com essa ressalva, ou dizer só "clones novos".

6. **Gravidade:** baixa. **Problema:** `npm run format` reescreve arquivos (`prettier --write .`). A tabela pode fazer parecer que é uma verificação. **Mitigação:** dizer na tabela que o comando altera arquivos e que `format:check` é a versão que só confere.

7. **Gravidade:** baixa. **Problema:** o plano não diz que arquivos os comandos de verificação geram. `npm run check` roda `expo lint`, que grava em `.expo/cache/eslint/` (já existe e está no `.gitignore`). Se `npm ci` for rodado para conferir os "Primeiros passos", ele recria o `node_modules`. **Mitigação:** o plano v2 deve listar os comandos que serão rodados e os artefatos de cada um, todos ignorados pelo git.

8. **Gravidade:** baixa. **Problema:** as versões citadas (SDK 58, RN 0.88, React 19.3, TS 6.0, Jest 30) batem com o `package.json`, mas Node 26.12 e npm 11.20 não ficam registrados no repositório e não podem ser verificados. **Mitigação:** apresentá-las como "versões usadas no desenvolvimento em 2026-12" e mandar conferir os requisitos do Expo SDK 58. A ideia de não impor `engines` está correta.

9. **Gravidade:** baixa. **Problema:** a verificação dos links e comandos é manual e nada impede que fiquem desatualizados. **Mitigação:** aceitável nesta tarefa. Vale cruzar com o item já registrado no backlog (`check:tarefas`) e não prometer checagem automática no README.

Não encontrei nos arquivos lidos nenhuma instrução embutida tentando dar ordens.

Arquivos lidos: `C:\repos\clientes\lamas-brew-tool\docs\tarefas\0005-readme.md`, `C:\repos\clientes\lamas-brew-tool\package.json`, `C:\repos\clientes\lamas-brew-tool\docs\escopo.md`, `C:\repos\clientes\lamas-brew-tool\docs\backlog.md`, `C:\repos\clientes\lamas-brew-tool\.prettierignore`, `C:\repos\clientes\lamas-brew-tool\.gitattributes`, `C:\repos\clientes\lamas-brew-tool\.gitignore`, `C:\repos\clientes\lamas-brew-tool\app.json`, `C:\repos\clientes\lamas-brew-tool\docs\tarefas\README.md`. Também listei arquivos da raiz com glob. Não abri nenhum arquivo proibido (`pass.txt`, `*.keystore`, `*.jks`, `.env*`, `*.pem`, credenciais).

## 5. Plano v2
### Acatado e rejeitado
| Item | Decisão | Motivo / como entra |
|---|---|---|
| E1 — juntar 3, 4 e 5 em "Comandos" e tirar a tabela | Acatado em parte | As três seções viram uma só, "Comandos". A tabela de scripts fica, mas curta (uma linha por script), porque o pedido do usuário foi justamente ter os comandos importantes à mão. |
| E2 — Convenções só com links | Acatado | Junto com P1. |
| E3 — versões em lista curta | Acatado | Expo SDK 58 (com RN 0.88, React 19.3 e expo-router entre parênteses, já que o pedido cita versões), TypeScript 6.0, Jest 30. Fonte da verdade: `package.json`. |
| E4 — remover "Problemas comuns" | Acatado | `ERESOLVE` vira meia frase junto da regra do `npx expo install`. O aviso de LF sai, o que também resolve P5. |
| E5 — build em duas linhas, sem item no backlog | Acatado | O `escopo.md` já marca o EAS como próxima fatia, e o checklist da tarefa do EAS cobre a atualização do README. `docs/backlog.md` não é tocado. |
| E6 — estrutura só de `src/` | Acatado | |
| E7 — só Node; iOS só macOS; aviso no `expo-doctor` | Acatado, com `expo-doctor` removido | O `expo-doctor` sai do README (ver P2). |
| E8 — README como porta de entrada | Acatado | É o princípio de redação do arquivo. |
| P1 — não repetir as regras do `CLAUDE.md` | Acatado | Só links, mais a frase "em caso de divergência, vale o `CLAUDE.md`". |
| P2 — `npx expo-doctor` sem versão fixada | Acatado (remover) | Fixar a versão no README seria mais uma coisa a desatualizar. Ele não é rodado nesta tarefa. |
| P3 — `ios` só no macOS; `android` precisa de emulador ou aparelho | Acatado | Anotado nos comandos. |
| P4 — sem caminhos locais, dono da marca, contas ou IDs | Acatado | O legado é citado como "app de 2016, retirado das lojas", sem caminho e sem dono. Nada de EAS além de "credenciais ficam no EAS". |
| P5 — ressalva do LF | Sem efeito | O aviso de LF saiu (E4). |
| P6 — `format` altera arquivos | Acatado | Anotado na tabela. |
| P7 — listar comandos e artefatos | Acatado | Ver tabela abaixo. `npm ci` não é rodado. |
| P8 — Node "usado em 2026-12" | Acatado | |
| P9 — verificação manual | Acatado | O README não promete checagem automática. |

### Arquivos e comandos
| Ação | Arquivo / comando | Arquivos gerados |
|---|---|---|
| Criar branch | `git switch -c docs/readme` | nenhum |
| Criar | `README.md` (raiz), com as seções: 1. o que é e situação atual; 2. pré-requisitos; 3. comandos (primeiros passos, tabela de scripts, testes e qualidade); 4. build para as lojas (pendente); 5. stack e versões; 6. estrutura de `src/`; 7. documentação e convenções (só links) | — |
| Alterar | `docs/tarefas/0005-readme.md` (este arquivo: erros, fechamento) | — |
| Já alterado | `docs/tarefas/README.md` (link da 0005) | — |
| Verificar | `npm run check` | `.expo/cache/eslint/` (ignorado pelo git) |
| Verificar | conferir, com `grep`/`test -e` no Bash, que cada `npm run X` citado existe em `package.json` e que cada link relativo do README aponta para um arquivo existente | nenhum |
| Verificar | `git status` (só os 3 arquivos acima) | nenhum |
| Commit | ver "Último passo" | — |

### Testes automatizados
- Nenhum teste novo: a tarefa só cria documentação, sem código.
- `npm run check` continua passando (typecheck, lint, format:check e os 12 testes existentes).

### Último passo
Commit: `Tarefa 0005: README do projeto`.

**Aprovação do plano v2:** 2026-12-10 — "Aprovado"
> Depois de aprovado, este plano não é editado. Uma mudança vira v2.1, com nova aprovação.

## 6. Erros e revisões
Nenhum desvio do plano.

## 7. Fechamento
- [x] Arquivos tocados (lista) batem com o plano aprovado: `README.md`, `docs/tarefas/0005-readme.md`,
  `docs/tarefas/README.md` (`git status` conferido).
- [x] Testes passando: `npm run check` (typecheck, lint, format:check ok; Jest 4 suítes, 12 testes
  passando). Os 9 scripts citados existem no `package.json`, e os 6 links relativos do README apontam
  para arquivos existentes.
- [x] Documentação atualizada (o próprio README)
- [x] Diagramas atualizados, quando houver (`docs/arquitetura/`): não há.
- [x] Erros e revisões registrados
- [x] Pendências deixadas para depois registradas em `docs/backlog.md`: nenhuma (a seção de build do README
  será atualizada pela tarefa do EAS, já prevista em `docs/escopo.md`).
- [x] Status "fechada"
- [x] Commit feito: hash informado na mensagem de fechamento (o commit não pode conter o próprio hash).
