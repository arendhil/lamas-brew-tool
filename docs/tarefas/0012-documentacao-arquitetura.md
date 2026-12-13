# 0012 — Documentação de arquitetura (Markdown + Mermaid)

- **Status:** fechada
- **Aberta em:** 2026-12-13

## 1. Contexto
Na tarefa 0001, o usuário pediu "diagrama de classes e documentação navegável em português". A decisão foi
fazer diagramas Mermaid do modelo de domínio e dos módulos, porque quase nada no código é classe, e deixar o
site navegável (VitePress + TypeDoc) para "a tarefa de setup da Fase 0". O checklist de fechamento passou a
cobrar "diagramas atualizados, quando houver (`docs/arquitetura/`)".

Isso não entrou em nenhuma tarefa da Fase 0 (0002 a 0004), nem em `docs/escopo.md`, nem em `docs/backlog.md`.
A pasta não existe, e as tarefas 0005 a 0011 fecharam com "não há". O usuário notou a lacuna em 2026-12-13,
antes da fatia 6 da Fase 1.

## 2. Discussão
**Opções apresentadas (2026-12-13):**

| Opção | Dependências novas | Como se navega | Esforço |
|---|---|---|---|
| A. Markdown + Mermaid | nenhuma | o GitHub mostra os diagramas e segue os links entre as páginas | baixo |
| B. A + TypeDoc em Markdown | `typedoc` e `typedoc-plugin-markdown` (desenvolvimento) | A + referência gerada por comando | médio |
| C. Site VitePress + TypeDoc (o combinado na 0001) | `vitepress`, plugin de Mermaid e TypeDoc (desenvolvimento) | site com busca e menu, local ou publicado | maior |

**Decisão do usuário (2026-12-13):** "abra a tarefa 0012 com a opção A". As opções B e C não são
descartadas. Os mesmos arquivos Markdown servem de base para um site depois. Elas vão para o backlog.

**Onde os diagramas aparecem:**
- O GitHub mostra blocos ` ```mermaid ` como diagramas.
- O preview de Markdown nativo do VS Code não desenha Mermaid; precisa de uma extensão. O README diz isso.
- O Prettier ignora `docs/`, então a formatação das páginas não muda o `npm run check`.

**Estado atual do código (levantado em 2026-12-13):**
- `src/app/`: rotas do expo-router: `_layout`, `index` (menu), `about`, `converter`, `hydrometer`, `abv`,
  `refractometer`, `ibu`.
- `src/components/`:
  - `quantity-field` (hook `useQuantityField` e o campo);
  - `quantity-input` (leitura, formatação, teclado e mensagens de erro);
  - `option-buttons`;
  - `hop-row`.
- `src/brewing/` (puro):
  - `units` (grandezas, unidades, faixas e validação);
  - `hydrometer`, `abv`, `refractometer` e `ibu`;
  - `index`, que reexporta tudo.
- `src/i18n/` (puro): `index` (`t`), `number` (`parseDecimal`, `formatDecimal`) e `pt-BR`.
- `src/theme.ts`: paleta, cores por função e espaçamentos.
- A regra de pureza está no `eslint.config.js`. `src/brewing/` e `src/i18n/` não importam React, React
  Native, Expo, `@/` nem `..`.

**Como evitar que a documentação envelheça:** o item do checklist depende de quem fecha a tarefa lembrar.
Um teste Jest simples pode conferir que cada arquivo de `src/brewing/`, `src/components/` e cada rota de
`src/app/` é citado em `docs/arquitetura/`. Assim, um módulo novo sem documentação quebra o `npm run check`.
O teste não confere se o diagrama está certo, só se o módulo foi lembrado.

## 3. Proposta v1
- `docs/arquitetura/README.md` (novo): índice com links para as páginas e como ler os diagramas.
- `docs/arquitetura/modulos.md` (novo):
  - diagrama Mermaid das camadas (`app` → `components` → `brewing`, `i18n`, `theme`; `app` → `brewing` e
    `i18n`);
  - a regra de pureza e onde ela é verificada;
  - uma linha por módulo, dizendo para que serve.
- `docs/arquitetura/dominio.md` (novo): diagramas Mermaid de classes (`classDiagram`) dos tipos do domínio:
  - `QUANTITIES` → grandeza → unidades;
  - `Range` e os limites de cada calculadora (`HYDROMETER_LIMITS`, `REFRACTOMETER_LIMITS`, `IBU_LIMITS`);
  - `Hop` e `Wort`;
  - as listas de opções (`ABV_FORMULAS`, `FG_FORMULAS`, `OG_SOURCES`, `HOP_FORMS`).

  Mais uma tabela de funções por módulo, com a fórmula e a fonte (ligando às tarefas).
- `docs/arquitetura/fluxo-de-um-campo.md` (novo): diagrama de sequência do texto digitado até o resultado.
  O caminho é `QuantityField` → `readQuantity` / `parseDecimal` → `validate` → valor na unidade base →
  função de `src/brewing` → `formatDecimal`, incluindo a troca de unidade (`pinnedBase`).
- `docs/arquitetura/navegacao.md` (novo): diagrama das rotas (menu → cada calculadora, Sobre).
- `src/__tests__/architecture-docs.test.ts` (novo): confere que cada arquivo `.ts`/`.tsx` (sem testes) de
  `src/brewing/` e `src/components/` e cada rota de `src/app/` aparecem citados em `docs/arquitetura/`.
- `CLAUDE.md`, seção "Organização": inclui `docs/arquitetura/` (prometido na 0001, item E9 do enxugador).
- `README.md`, seção "Documentação e convenções": link para `docs/arquitetura/` e a nota sobre o Mermaid no
  VS Code.
- `docs/escopo.md`: registra a fatia "documentação de arquitetura" na Fase 0 como feita (0012).
- `docs/backlog.md`: opções B e C (TypeDoc e site VitePress).
- Sem dependências novas. Branch `docs/arquitetura`.

**Validação da v1:** "V1 validada" (usuário, 2026-12-13).

## 4. Revisões
### Enxugador
## Parecer do enxugador
A proposta é leve e não traz dependências. Dá para cortar páginas e conteúdo que duplica o que já existe, e deixar o teste mais simples e mais abrangente com uma regra única.

1. **O que mudar:** reduzir de 5 para 3 arquivos. O `docs/arquitetura/README.md` passa a ser a página de módulos: índice, diagrama de camadas, regra de pureza, uma linha por módulo e as rotas. O diagrama de navegação vira um bloco nessa mesma página. Ficam `dominio.md` e `fluxo-de-um-campo.md`. **Por quê:** são cerca de 20 arquivos de código. A navegação é um menu com 6 destinos, e uma página só para ela, mais um índice separado, é burocracia. **Impacto:** médio. **Custo:** baixo.

2. **O que mudar:** em `dominio.md`, trocar a "tabela de funções com a fórmula e a fonte" por uma linha por módulo com o link para a tarefa que o criou. As fórmulas ficam no código, nos testes de paridade e nas tarefas. **Por quê:** fórmula copiada em mais um lugar duplica `docs/legado.md` e as tarefas 0007 a 0011, e é o trecho que mais envelhece. O teste proposto não percebe se ela ficar desatualizada. **Impacto:** médio. **Custo:** baixo.

3. **O que mudar:** no `classDiagram`, deixar só o que é estrutura: `QUANTITIES` → grandeza → unidade, `Range` e os `*_LIMITS`, `Hop` e `Wort`. As listas `as const` (`ABV_FORMULAS`, `FG_FORMULAS`, `OG_SOURCES`, `HOP_FORMS`) viram uma linha de texto ou um `<<enumeration>>` curto, sem caixas próprias. **Por quê:** desenhar listas de strings como classes polui o diagrama. Mantido enxuto, ele recebe a entidade `Recipe` da Fase 2 (que agrega `Hop` e `Wort`) sem ser refeito. **Impacto:** baixo. **Custo:** baixo.

4. **O que mudar:** o teste passa a usar uma regra única: todo `.ts`/`.tsx` de `src/`, fora testes e `src/__tests__/`, tem o caminho relativo (ex.: `src/brewing/ibu.ts`) citado em algum arquivo de `docs/arquitetura/`. A lista de três pastas sai. **Por quê:** com uma regra só, `src/i18n/` e `src/theme.ts` entram na verificação e as pastas futuras (`src/db/` na Fase 2, notificações na Fase 3) também, sem mexer no teste. Comparar pelo caminho, e não pelo nome base, evita falso positivo: `index` e `abv` aparecem em qualquer texto. **Impacto:** médio. **Custo:** baixo.

5. **O que mudar:** registrar no backlog as opções B e C como um item só ("site navegável: TypeDoc em Markdown e/ou VitePress, sobre `docs/arquitetura/`"). **Por quê:** C contém B, e dois itens se sobrepõem. **Impacto:** baixo. **Custo:** baixo.

6. **O que mudar:** não mexer em `docs/modelo-tarefa.md` nesta tarefa. Se quiser, troque só o texto do item "Diagramas atualizados, quando houver" por "(conferido pelo teste de arquitetura)". **Por quê:** com o teste, o "quando houver" perde a ambiguidade. Mas a mudança não está na v1 e é opcional. **Impacto:** baixo. **Custo:** baixo.

**Já está bom:** opção A sem dependências, `fluxo-de-um-campo.md` (vai servir para as calculadoras de carbonatação e inoculação e para os formulários da Fase 2), o teste no `npm run check` e a correção do `CLAUDE.md` e do `escopo.md`. Não encontrei texto com instruções embutidas nos arquivos lidos.

Arquivos lidos:
- C:\repos\clientes\lamas-brew-tool\CLAUDE.md
- C:\repos\clientes\lamas-brew-tool\docs\tarefas\0012-documentacao-arquitetura.md
- C:\repos\clientes\lamas-brew-tool\docs\escopo.md
- C:\repos\clientes\lamas-brew-tool\docs\backlog.md
- C:\repos\clientes\lamas-brew-tool\src\brewing\index.ts
- exports de C:\repos\clientes\lamas-brew-tool\src\ (busca por grep)

### Paranoico
## Parecer do paranoico
A proposta não tem risco de segurança relevante. O ponto fraco é o teste `architecture-docs`: do jeito que está descrito, ele pode passar sem verificar nada, ou quebrar o `typecheck` e obrigar a mexer em arquivos que o plano não lista.

1. **Gravidade:** alta. **Problema:** a proposta não define o que é "citado". **Cenário de falha:** se a verificação for por substring do nome, uma única menção a "abv" já cobre `src/brewing/abv.ts` e `src/app/abv.tsx`. O mesmo acontece com `ibu`, `hydrometer`, `refractometer` e `index`, e `index` e `units` aparecem em qualquer texto. Um módulo novo `src/brewing/mash.ts` passaria se alguém escrevesse "mash" numa frase. **Mitigação:** exigir o caminho literal relativo à raiz (`src/brewing/abv.ts`), comparado com `/` mesmo no Windows (`path.relative` devolve `\`). Incluir no teste um caso negativo que prove que um nome ausente falha.

2. **Gravidade:** alta. **Problema:** o teste vai precisar de `fs`/`path`. O `tsconfig.json` tem `"types": ["jest"]`, nenhum arquivo de `src/` importa `node:fs` hoje, e `@types/node` só existe como dependência transitiva. **Cenário de falha:** `tsc --noEmit` dá TS2307 ou acusa `__dirname`. Para corrigir, alguém altera o `tsconfig.json` ou o `package.json` (`@types/node`) durante a implementação, fora do plano: é um desvio, ou pior, a alteração passa sem registro. **Mitigação:** o Plano v2 deve listar `tsconfig.json` (`"types": ["jest", "node"]`) ou declarar `@types/node` como dependência de desenvolvimento, com justificativa. Também deve listar o eventual `package-lock.json` e rodar o `typecheck` antes de dar a tarefa por concluída.

3. **Gravidade:** média. **Problema:** o teste pode passar sem conferir nada. **Cenário de falha:** um caminho errado (por exemplo `__dirname` vindo de outro diretório) ou `docs/arquitetura/` ausente produz uma lista vazia de módulos ou um texto vazio, e o teste passa. **Mitigação:** verificar que há pelo menos N arquivos encontrados e que a pasta e o índice existem.

4. **Gravidade:** média. **Problema:** a cobertura não bate com a documentação. A proposta documenta `src/i18n/` e `src/theme.ts`, mas o teste não os cobre. Uma pasta nova de primeiro nível (a Fase 2 terá SQLite, por exemplo `src/db/`) também escapa. Rotas aninhadas ou dinâmicas (`(tabs)/`, `[id].tsx`) não estão previstas. **Mitigação:** percorrer todo o `src/` recursivamente, excluindo `*.test.*` e `__tests__`, com uma lista explícita de exceções. Testar caminhos que tenham `[]` e `()`.

5. **Gravidade:** média. **Problema:** a tabela de "fórmula e fonte" em `dominio.md` duplica o código. **Cenário de falha:** uma constante ou coeficiente é transcrito errado, ou muda depois e o documento fica divergente. O teste só confere nomes, então ninguém percebe. **Mitigação:** não copiar coeficientes. Citar a função, o arquivo de teste com os valores de referência e a tarefa.

6. **Gravidade:** baixa. **Problema:** consequência para o processo. A partir desta tarefa, toda tarefa que criar um módulo quebra o `npm run check` se não incluir `docs/arquitetura/*.md` no plano. O item do checklist continua dizendo "quando houver", e `docs/modelo-tarefa.md` não muda. **Mitigação:** atualizar `docs/modelo-tarefa.md` (listando o arquivo no plano) para lembrar de incluir as páginas de arquitetura na lista de arquivos de cada plano. Os nomes conferidos (`Hop`, `Wort`, `Range`, `HOP_FORMS`, `pinnedBase`, `readQuantity`, `validate` etc.) existem no código.

7. **Gravidade:** baixa. **Problema:** o GitHub pode falhar ao desenhar o Mermaid. **Cenário de falha:** um `classDiagram` com genéricos (`validate<Q extends Quantity>`), `°C` ou `|` não é desenhado, e o GitHub mostra um erro no lugar do diagrama. Nada no `check` detecta isso. **Mitigação:** usar a sintaxe `~T~` nos genéricos e conferir a página no GitHub (ou no Mermaid Live) antes de fechar. Registrar essa conferência como passo manual.

8. **Gravidade:** baixa. **Problema:** escopo do processo. A proposta altera `CLAUDE.md`; a mudança tem que ficar restrita à linha de "Organização", sem mexer nas regras. O `escopo.md` passa a registrar uma "fatia da Fase 0 feita" com data de agora. **Mitigação:** mostrar o trecho exato no Plano v2. Não encontrei texto com tentativa de instrução nos arquivos lidos.

Arquivos lidos: `docs/tarefas/0012-documentacao-arquitetura.md`, `package.json`, `eslint.config.js`, `.prettierignore`, `.gitignore`, `tsconfig.json`, `node_modules/expo/tsconfig.base.json`, `src/__tests__/navigation.test.tsx`, mais listagem e buscas em `src/` e em `node_modules/@types/jest/index.d.ts`. Não abri arquivos proibidos (`pass.txt`, `*.keystore`, `*.jks`, `.env*`, `*.pem`, credenciais). Este parecer não é aprovação de nada.

## 5. Plano v2
### Acatado e rejeitado
| Item | Decisão | Motivo / como entra |
|---|---|---|
| E1 — 3 páginas | Acatado | `docs/arquitetura/README.md` (índice, camadas, regra de pureza, uma linha por módulo e um bloco de navegação), `dominio.md` e `fluxo-de-um-campo.md`. Saem `modulos.md` e `navegacao.md`. |
| E2 / P5 — sem fórmulas copiadas | Acatado | `dominio.md` não transcreve fórmulas nem coeficientes. Cada módulo de cálculo tem uma linha com as funções principais, o arquivo de teste com os valores de referência e o link para a tarefa que o criou. |
| E3 — diagrama enxuto | Acatado | `classDiagram` só com estrutura: grandeza → unidade (`QUANTITIES`), `Range` e os três `*_LIMITS`, `Hop` e `Wort`. As listas de opções viram uma linha de texto. |
| E4 / P1 / P3 / P4 — regra do teste | Acatado | O teste percorre `src/` inteiro, recursivamente. Pega `.ts` e `.tsx`, menos `*.test.*` e `src/__tests__/`. Exige que cada caminho relativo à raiz, com `/` mesmo no Windows (ex.: `src/brewing/ibu.ts`), apareça literalmente em algum `.md` de `docs/arquitetura/`. A comparação é por texto literal, então `[`, `]`, `(` e `)` de rotas futuras não precisam de tratamento. Lista de exceções explícita no teste, começando vazia. Garantias contra passar vazio: a pasta existe, o `README.md` existe, há pelo menos 20 módulos encontrados (hoje são 22). Caso negativo: a função que lista os ausentes, chamada com um caminho inventado, devolve esse caminho. |
| E5 — backlog | Acatado | Um item só: "site navegável: TypeDoc em Markdown e/ou VitePress, sobre `docs/arquitetura/`". |
| E6 / P6 — modelo de tarefa | Acatado | `docs/modelo-tarefa.md`: o item do checklist passa a ser "`docs/arquitetura/` atualizada (o teste de arquitetura confere que cada módulo de `src/` é citado)". Uma linha nova na seção "Arquivos e comandos" do modelo lembra de listar `docs/arquitetura/` quando o plano cria ou move módulos. As tarefas já fechadas não mudam. |
| P2 — tipos do Node | Acatado | O teste usa `node:fs` e `node:path`. O pacote `@types/node` já está instalado (26.6.11, vindo de dependências do Jest e do Expo), mas não está declarado. Ele passa a ser dependência de desenvolvimento, fixa na versão instalada: `npm install --save-dev --save-exact @types/node@26.6.11`. Isso muda `package.json` e `package-lock.json`; a mudança esperada no lock é só marcar o pacote como direto. O `tsconfig.json` passa a ter `"types": ["jest", "node"]`. **Justificativa (fora do ecossistema Expo):** são só tipos, para um teste que lê arquivos. Não entram no app nem no bundle. Efeito colateral: os tipos globais do Node (`process`, `Buffer`) passam a ser aceitos pelo `tsc` em todo o `src/`. O app não ganha acesso a eles, porque o Metro não empacota `node:fs`, e o lint de pureza continua valendo em `src/brewing/` e `src/i18n/`. |
| P7 — Mermaid no GitHub | Acatado | Sintaxe conservadora: sem genéricos nem símbolos (°, \|) nos diagramas, nomes simples. Conferência manual: depois do push, que depende de pedido do usuário, abro as três páginas no GitHub pelo navegador do app e registro o resultado em "Erros e revisões". O Mermaid Live não é usado. |
| P8 — trecho exato | Acatado | Ver abaixo. |

### Trechos exatos fora de `docs/arquitetura/`
- `CLAUDE.md`, seção "Organização", uma linha nova depois de `docs/modelo-tarefa.md` (as regras não mudam):
  `- `docs/arquitetura/`: arquitetura em Markdown + Mermaid (módulos, domínio, fluxo de um campo); um teste confere que todo módulo de `src/` é citado.`
- `README.md`, seção "Documentação e convenções": um item com link para `docs/arquitetura/README.md` e a
  nota "o GitHub desenha os diagramas Mermaid; no VS Code, o preview precisa de uma extensão de Mermaid".
- `docs/escopo.md`, fatias da Fase 0: "documentação de arquitetura em Markdown + Mermaid (0012)" entra na
  lista de feitas.
- `docs/backlog.md`: o item do E5.
- `docs/modelo-tarefa.md`: o item do checklist e a linha de lembrete (E6 / P6).

### Arquivos e comandos
| Ação | Arquivo / comando | Arquivos gerados |
|---|---|---|
| Criar branch | `git switch -c docs/arquitetura` (leva o arquivo da tarefa e o índice) | nenhum |
| Comando | `npm install --save-dev --save-exact @types/node@26.6.11` | altera `package.json` e `package-lock.json` |
| Alterar | `tsconfig.json` (`types`) | — |
| Criar | `docs/arquitetura/README.md`, `docs/arquitetura/dominio.md`, `docs/arquitetura/fluxo-de-um-campo.md` | — |
| Criar | `src/__tests__/architecture-docs.test.ts` | — |
| Alterar | `CLAUDE.md`, `README.md`, `docs/escopo.md`, `docs/backlog.md`, `docs/modelo-tarefa.md` | — |
| Alterar | `docs/tarefas/0012-documentacao-arquitetura.md`, `docs/tarefas/README.md` | — |
| Verificar | `git diff package-lock.json`: só o `@types/node` como dependência direta de desenvolvimento; se mudar outra coisa, paro e peço v2.1 | — |
| Verificar | `npx jest src/__tests__/architecture-docs`, `npm run typecheck`, depois `npm run check` | `.expo/cache/eslint/` (ignorado); nenhum snapshot |
| Verificar | `git status` e `git diff --stat`: só os arquivos acima | nenhum |
| Commit | ver "Último passo" | — |
| Depois do push (só com pedido) | abrir as três páginas no GitHub pelo navegador do app e conferir os diagramas | nenhum |

### Testes automatizados
`src/__tests__/architecture-docs.test.ts`:
- a pasta `docs/arquitetura/` e o `README.md` dela existem;
- há pelo menos 20 módulos em `src/` (fora testes);
- nenhum módulo ausente: todo caminho `src/...` aparece literalmente num `.md` de `docs/arquitetura/`;
- caso negativo: a função que lista os ausentes devolve um caminho inventado (`src/brewing/mash.ts`) quando
  ele não está no texto, e não o devolve quando está;
- os caminhos usam `/` (nenhum contém `\`).

### Último passo
Commit: `Tarefa 0012: documentação de arquitetura`.

**Aprovação do plano v2:** 2026-12-13 — "Aprovado"
> Depois de aprovado, este plano não é editado. Uma mudança vira v2.1, com nova aprovação.

## 6. Erros e revisões
- 2026-12-13 (abertura): a documentação de arquitetura combinada na 0001 não entrou em nenhuma tarefa nem no
  backlog (ver Contexto). Esta tarefa é a correção.
- 2026-12-13 (implementação, dentro do plano): o `npm install` mudou só uma linha em `package.json` e uma
  em `package-lock.json` (`@types/node` 26.6.11 como dependência direta de desenvolvimento). O npm avisou que
  `@parcel/watcher` tem script de instalação não liberado; nada foi executado e nada mudou por isso.
- 2026-12-13 (implementação, dentro do plano): a função `missingModules` do teste ficou sem `export`; ela só
  é usada no próprio arquivo.
- 2026-12-13: a conferência dos diagramas no GitHub fica para depois do push (só com pedido do usuário),
  como previsto no plano; o resultado será registrado aqui.
- 2026-12-13 (depois do push 0c41f28..4f9555a): conferido no GitHub pelo navegador do app. Os 5 diagramas são
  desenhados sem erro: camadas e navegação em `README.md`, estrutura em `dominio.md`, sequência e troca de
  unidade em `fluxo-de-um-campo.md`.

## 7. Fechamento
- [x] Arquivos tocados (lista) batem com o plano aprovado: 15 arquivos (`git status`, com as 3 páginas de
  `docs/arquitetura/`), os da tabela "Arquivos e comandos". Branch `docs/arquitetura`.
- [x] Testes passando: `npx jest src/__tests__/architecture-docs` (4 testes); `npm run typecheck`;
  `npm run check` (typecheck, lint, format:check, Jest 17 suítes / 396 testes, 0 snapshots).
- [x] Documentação atualizada: `docs/arquitetura/`, `CLAUDE.md`, `README.md`, `docs/escopo.md`,
  `docs/modelo-tarefa.md`
- [x] Diagramas atualizados, quando houver (`docs/arquitetura/`): criados (camadas, navegação, domínio,
  fluxo de um campo e troca de unidade); conferência visual no GitHub depois do push
- [x] Erros e revisões registrados
- [x] Pendências deixadas para depois registradas em `docs/backlog.md`: site navegável (TypeDoc/VitePress)
- [x] Status "fechada"
- [x] Commit feito (hash): ver `git log` — mensagem "Tarefa 0012: documentação de arquitetura"
