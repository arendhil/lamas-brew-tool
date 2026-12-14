# 0016 — Telas de receita

- **Status:** fechada
- **Aberta em:** 2026-12-14

## 1. Contexto
Fatia 2 da Fase 2 (`docs/escopo.md`): as telas que usam o modelo e o banco da tarefa 0015. A pessoa cria,
vê, edita, duplica e exclui receitas no aparelho. O modo brassagem é a 0017.

Requisitos que vieram da 0015 (`docs/backlog.md`, 2026-12-14):
- cartão genérico para as linhas do editor, extraído do `hop-row.tsx` (enxugador, item 5);
- avisar antes de salvar uma receita lida com correções; `newer`/`damaged` só podem ser excluídas
  (paranoico, item 1);
- "Salvar" desabilitado enquanto salva, o editor só fecha depois de salvar, `RecipeNotFoundError` vira
  mensagem (paranoico, item 7);
- rotas com `parseRecipeId` e "receita não encontrada"; nenhum parâmetro duplica ou exclui (paranoico,
  item 8);
- "mudanças não salvas" compara valores métricos com tolerância (paranoico, item 11).

## 2. Discussão

### Decisões do usuário (2026-12-14)
| Pergunta | Resposta |
|---|---|
| Organização do editor | **Uma página com seções**, como a tela de IBU, com um "Salvar" para a receita inteira. |
| Estimativas no editor | **Faixa fixa no topo**, sempre visível acima da rolagem, atualizada a cada campo. |
| Unidades nos campos | **Por campo**, com o mesmo componente das calculadoras; gravado em métrico; a escolha não é lembrada entre aberturas (vai para o backlog). |
| Catálogo de ingredientes | Primeira resposta: **lista curta de maltes e lúpulos, com a opção "outro"**. Revista antes da validação da v1: **sem catálogo, só preenchimento manual**, porque cor, extrato e alfa variam muito entre fontes e lotes. |

### Ingredientes (sem catálogo)
- Não há lista de maltes nem de lúpulos. As fichas dos fabricantes dão faixas largas (ex.: Pilsen Weyermann
  com 2–3,5 EBC), e o alfa do mesmo lúpulo muda conforme a fonte (ex.: Cascade com 4,5–7 % numa e 5,5–9 % em
  outra). Um valor "típico" pareceria um dado confiável. A pessoa digita os dados do lote que tem em mãos.
- "Adicionar fermentável" cria uma linha em branco do tipo "mostura", com o % de extrato sugerido pelo tipo
  (`SUGGESTED_EXTRACT_PCT`, 0015). Enquanto a pessoa não digitar outro valor, trocar o tipo troca o % pela
  sugestão do novo tipo. O campo avisa que o valor é uma sugestão.
- "Adicionar lúpulo" cria uma linha em branco, e o campo de alfa pede o valor impresso no pacote.
- O formato da receita da 0015 não muda.

### Acesso ao banco nas telas
- `src/storage/recipe-store-context.tsx`: um `RecipeStoreProvider` no `_layout.tsx` abre o banco
  (`openDatabase`, 0015) só quando uma tela de receita pede, e expõe `useRecipeStore()` com estado de
  carregando, pronto ou erro. O menu e as calculadoras não abrem o banco.
- O provider aceita a função de abertura como parâmetro. Nos testes de tela, as telas são montadas com o
  banco `node:sqlite` em memória, sem `jest.mock` do `expo-sqlite`.
- O adaptador do `node:sqlite`, hoje dentro de `src/storage/recipes.test.ts`, passa para um arquivo próprio
  usado só pelos testes. Uma regra do ESLint impede que `src/app/` e `src/components/` importem `node:*`,
  para ele nunca entrar no bundle.
- O teste de navegação que abre "Receitas" usa o mesmo provider com o banco de teste.

### Telas
- **Menu inicial:** "Receitas" acima das calculadoras.
- **Lista** (`src/app/recipes/index.tsx`): nome, estilo e data da última edição (no fuso do aparelho), da
  mais recente para a mais antiga; recarrega ao voltar para a tela (`useFocusEffect`). Receita `damaged`
  aparece como "Receita danificada" e `newer` como "Criada por uma versão mais nova do app". Lista vazia
  mostra um convite para criar a primeira. Botão "Nova receita".
- **Receita** (`src/app/recipes/[id].tsx`): estimativas, dados gerais, ingredientes, rampas e notas, só
  leitura; botões "Editar", "Duplicar" e "Excluir". Excluir pede confirmação (`Alert`). `newer` e `damaged`
  mostram a explicação e só "Excluir". Id inválido ou inexistente mostra "Receita não encontrada".
- **Editor** (`src/app/recipes/edit.tsx`; sem `id` cria, com `id` edita):
  - faixa fixa no topo: OG, FG, ABV, IBU, cor (EBC) e BU:GU, com "—" quando falta dado;
  - seções: geral (nome, estilo, volume, eficiência, fervura, notas), fermentáveis, lúpulos, fermento
    (nome e atenuação), outros ingredientes e rampas de mostura;
  - cada item de lista é um cartão (`ListItemCard`, extraído do `hop-row.tsx`) com título numerado e
    "remover". A linha recebe o item inicial e devolve o item lido, ou `undefined` se algum campo está
    inválido, pelo mesmo padrão do `HopRow`;
  - o momento da adição: botões de etapa (mostura, fervura, whirlpool, fermentação, envase), com o campo
    "minuto" só na fervura e "dia" só na fermentação;
  - "Salvar" só fica ativo com a receita válida; enquanto salva, fica desabilitado; o editor só fecha depois
    de o banco confirmar; falha mostra a mensagem e mantém o que foi digitado;
  - receita aberta com correções: um aviso no topo lista os campos corrigidos, e "Salvar" pede confirmação;
  - sair com mudanças não salvas (voltar do cabeçalho ou do Android) pergunta se quer descartar
    (`usePreventRemove` do expo-router). A comparação usa os valores métricos com tolerância.
- **Duplicar:** `copyRecipe` com o sufixo " (cópia)" do i18n, `create` e abre a cópia.
- **Rotas e deep link:** o `id` só escolhe o que mostrar. Nenhuma rota grava, duplica ou exclui sem toque
  da pessoa.

### Componentes novos (`src/components/`)
- `list-item-card.tsx`: o cartão com título numerado e "remover" (também usado pelo `hop-row.tsx`).
- `fermentable-row.tsx`, `recipe-hop-row.tsx`, `other-row.tsx`, `mash-step-row.tsx`: as linhas do editor.
- `timing-field.tsx`: a etapa e o minuto ou o dia de uma adição.
- `recipe-estimates.tsx`: a faixa de estimativas, usada no editor e na tela da receita. Resolve também o
  item do backlog da 0013 (estilos de resultado copiados) só para estas telas; as calculadoras ficam como
  estão.

### Riscos e limites
- É a maior tela do app. Os testes de tela cobrem o fluxo inteiro com o banco de teste, mas o
  `expo-sqlite` de verdade só é exercitado no aparelho; a conferência no Expo Go entra no backlog.
- A faixa fixa no topo ocupa espaço em celular pequeno; ela fica em duas linhas compactas.

## 3. Proposta v1
1. **Banco nas telas:** `src/storage/recipe-store-context.tsx`; adaptador de teste em arquivo próprio
   (`src/storage/node-database.ts`), com `src/storage/recipes.test.ts` passando a usá-lo; regra do ESLint
   contra `node:*` em `src/app/` e `src/components/`.
2. **Componentes:** os listados acima; `hop-row.tsx` passa a usar o `ListItemCard`, sem mudar o
   comportamento da tela de IBU.
3. **Telas:** `src/app/recipes/index.tsx`, `src/app/recipes/[id].tsx`, `src/app/recipes/edit.tsx`;
   "Receitas" em `src/app/index.tsx`; títulos e provider em `src/app/_layout.tsx`; textos em
   `src/i18n/pt-BR.ts`.
4. **Testes de tela:** `src/__tests__/recipes.test.tsx` (lista vazia, criar, sugestão de extrato por
   tipo, estimativas na faixa, editar, duplicar, excluir com confirmação, sair sem salvar, falha ao
   salvar, receita com correções, `newer`/`damaged`, id inválido); `navigation.test.tsx`; a tela de IBU
   continua passando.
5. **Documentação:** `docs/arquitetura/` (telas, componentes, provider), `docs/escopo.md`
   (fatia 2 feita), `docs/backlog.md` (lembrar a unidade escolhida; conferir as telas no Expo Go;
   catálogo de ingredientes, se aparecer uma fonte confiável), este
   arquivo e `docs/tarefas/README.md`.
6. **Último passo:** commit.

Sem dependência nova: `Alert`, `useFocusEffect` e `usePreventRemove` já vêm no React Native e no
expo-router.

Não entra: modo brassagem e abas (0017); PDF; estilos BJCP; lembrar a unidade escolhida; catálogo de ingredientes.

**Validação da v1:** 2026-12-14 — "V1 validada"

## 4. Revisões
### Enxugador
## Parecer do enxugador
A v1 está bem amarrada aos requisitos da 0015. Os ganhos principais estão em onde colocar o provider, em não repetir a lista de linhas cinco vezes e em tirar da tela as regras que podem ser funções puras.

1. **O que mudar:** pôr o `RecipeStoreProvider` em `src/app/recipes/_layout.tsx` (Stack aninhado, com `headerShown: false` no pai), e não no `_layout.tsx` raiz com abertura sob demanda. O layout mostra carregando ou erro uma vez só e entrega às telas um store já pronto. **Por quê:** some a lógica de "abrir só quando pedir" e sai o estado carregando/erro de cada uma das três telas. O layout raiz e as calculadoras não importam `expo-sqlite`. No teste, o `renderRouter` recebe um `recipes/_layout` com o banco de teste. Na 0017, a aba "Receitas" fica com a pilha dela sem precisar mexer de novo. **Impacto:** alto. **Custo:** baixo.

2. **O que mudar:** extrair de `src/app/ibu.tsx` (ids por contador, `Map` id→valor, add/remove com máximo) um hook genérico, por exemplo `useItemList<T>(initial, max)`, que devolve os ids, as ações e `values` (`undefined` se alguma linha for inválida). Ele serve às quatro listas do editor e à tela de IBU. **Por quê:** sem ele, a mesma lógica fica copiada cinco vezes. **Impacto:** médio. **Custo:** baixo.

3. **O que mudar:** acrescentar `src/components/text-field.tsx` (rótulo, `maxLength` vindo de `RECIPE_LIMITS.text`, multilinha opcional). **Por quê:** hoje só existe o `QuantityField`. Nome, estilo, notas, nome de ingrediente e `amount` repetiriam `TextInput` e estilos em umas seis telas ou linhas. **Impacto:** médio. **Custo:** baixo.

4. **O que mudar:** a comparação de "mudanças não salvas" vira uma função pura em `src/brewing/recipe.ts` (ex.: `sameRecipe(a, b)`, com tolerância relativa), coberta no Jest. A regra fica `sujo = rascunho inválido || !sameRecipe(rascunho, inicial)`. **Por quê:** a tolerância é testada sem a tela, e as fases seguintes (PDF, lote) podem reusar a função. **Impacto:** médio. **Custo:** baixo.

5. **O que mudar:** a sugestão de extrato não precisa de um estado de "tocado". Ao trocar o tipo, se o % atual é igual a `SUGGESTED_EXTRACT_PCT[tipoAntigo]`, ele passa para a sugestão do novo tipo. **Por quê:** a regra não guarda estado e funciona também ao editar uma receita já salva. **Impacto:** baixo. **Custo:** baixo.

6. **O que mudar:** uma regra só contra `node:*` em `src/**`, com exceção de `*.test.*` e de `src/storage/node-database.ts`, em vez de listar `app/` e `components/`. **Atenção:** no flat config, um bloco posterior que configure `no-restricted-imports` para os mesmos arquivos **substitui** a regra de pureza de `src/brewing/`. O bloco novo tem de ficar antes do bloco de pureza, e `node:*` entra também no grupo da pureza. **Por quê:** a regra também protege `src/storage/recipe-store-context.tsx` e qualquer pasta futura. **Impacto:** médio. **Custo:** baixo.

7. **O que mudar:** os textos que descrevem a receita (momento da adição, como "fervura, 10 min", e o resumo dos ingredientes) ficam como funções puras, em `src/i18n/` ou num módulo pequeno, e não dentro de `[id].tsx`. **Por quê:** o modo brassagem (0017) e o PDF (Fase 4) vão mostrar os mesmos textos. Fica pronto para reuso sem construir nada antes da hora. **Impacto:** médio. **Custo:** baixo.

8. **Ponto a decidir no v2:** com linhas que devolvem `undefined`, uma única linha em branco apaga toda a faixa de estimativas ("—" em tudo). Isso segue o padrão do IBU, mas vale registrar como escolha consciente ou calcular só com as linhas válidas. **Impacto:** médio. **Custo:** baixo.

Não encontrei texto com instruções embutidas nos arquivos lidos.

**Já está bom:** não há dependência nova, `ListItemCard` e `recipe-estimates.tsx` são reaproveitados de verdade, a mesma tela cria e edita, e os testes usam o banco real em memória sem `jest.mock`.

Arquivos lidos:
- C:\repos\clientes\lamas-brew-tool\CLAUDE.md
- C:\repos\clientes\lamas-brew-tool\docs\tarefas\0016-telas-de-receita.md
- C:\repos\clientes\lamas-brew-tool\docs\escopo.md
- C:\repos\clientes\lamas-brew-tool\docs\backlog.md
- C:\repos\clientes\lamas-brew-tool\src\components\hop-row.tsx
- C:\repos\clientes\lamas-brew-tool\src\components\quantity-field.tsx
- C:\repos\clientes\lamas-brew-tool\src\app\ibu.tsx
- C:\repos\clientes\lamas-brew-tool\src\app\_layout.tsx
- C:\repos\clientes\lamas-brew-tool\src\storage\recipes.ts
- C:\repos\clientes\lamas-brew-tool\src\storage\database.ts
- C:\repos\clientes\lamas-brew-tool\src\storage\expo-database.ts
- C:\repos\clientes\lamas-brew-tool\src\storage\recipes.test.ts (por busca)
- C:\repos\clientes\lamas-brew-tool\src\brewing\recipe.ts (trechos)
- C:\repos\clientes\lamas-brew-tool\src\__tests__\navigation.test.tsx
- C:\repos\clientes\lamas-brew-tool\src\__tests__\architecture-docs.test.ts
- C:\repos\clientes\lamas-brew-tool\eslint.config.js

### Paranoico
## Parecer do paranoico
A proposta cobre os requisitos herdados da 0015, mas deixa abertos pontos que podem levar a sobrescrever receitas e a erros de validação sem mensagem. Também não define como os testes injetam o banco no `_layout` real.

1. **Gravidade:** alta. **Problema:** `edit.tsx` decide "sem `id` cria, com `id` edita", mas a proposta não diz o que acontece com `id` inválido, inexistente, `newer` ou `damaged`. O app tem o scheme `lamasbrewtool` (app.json), então esse deep link é real. **Cenário de falha:** `lamasbrewtool://recipes/edit?id=7`, com a 7 marcada como `newer`, abre o editor em branco ou com padrões. A pessoa salva, `update(7, …)` grava por cima, e a receita da versão nova se perde. Com `id=abc`, o editor cai no modo "criar" sem aviso. **Mitigação:** com o parâmetro `id` presente, o editor só monta se `parseRecipeId` der certo, a receita existir e `canEdit` for verdadeiro. Fora disso, mostra "não encontrada" ou "não editável" e nunca passa para o modo criar. Faltam testes para esses quatro casos na rota de edição, não só em `[id]`.

2. **Gravidade:** média. **Problema:** dependência entre campos. O minuto de fervura de lúpulos e outros ingredientes vai de 0 até `boilMinutes` (`recipe.ts`, `timing`). As linhas devolvem "item ou `undefined`" sozinhas. **Cenário de falha:** a pessoa reduz a fervura de 60 para 30, e o lúpulo de 60 min continua "válido" na linha. "Salvar" fica ativo, e `create` ou `update` lança `InvalidRecipeError`. A proposta só prevê mensagem para `RecipeNotFoundError`. **Mitigação:** "Salvar" ativo só quando `validateRecipe(receitaMontada)` vier vazio, que é a fonte única. Passar `boilMinutes` ao `TimingField` como faixa. Tratar `InvalidRecipeError` e erro genérico com mensagem. Criar um teste dedicado.

3. **Gravidade:** média. **Problema:** só "Salvar" tem proteção contra toque duplo. **Cenário de falha:** dois toques em "Duplicar" criam duas cópias. "Excluir" confirmado duas vezes cai em `RecipeNotFoundError` não tratado. **Mitigação:** desabilitar "Duplicar" e "Excluir" durante a operação e mostrar mensagem para `RecipeNotFoundError` nos dois casos.

4. **Gravidade:** média. **Problema:** a injeção do banco nos testes está ambígua. O `_layout.tsx` real cria o provider com o `openDatabase` do `expo-database.ts`, que importa `expo-sqlite`. O `navigation.test.tsx` renderiza o `RootLayout` real. **Cenário de falha:** para usar o `node:sqlite`, o teste troca o layout por um layout de teste, e o layout real deixa de ser testado. Outra saída seria acabar usando `jest.mock`, o que contradiz a proposta. **Mitigação:** o plano v2 deve dizer exatamente como a função de abertura chega ao provider nos testes, por exemplo um provider externo que o layout respeita, e qual layout é testado.

5. **Gravidade:** média. **Problema:** o provider ainda não tem regras de concorrência nem de erro. **Cenário de falha:** duas telas pedem o banco ao mesmo tempo e o app roda `openDatabaseAsync` e `migrate` duas vezes em paralelo. Ou acontece um `NewerDatabaseError` depois de instalar uma versão mais antiga, e o erro aparece genérico ou é repetido sem parar. **Mitigação:** guardar a promessa de abertura e reaproveitá-la. Ter uma mensagem própria para `NewerDatabaseError` e nenhuma ação destrutiva nesse estado. Definir se há "tentar de novo".

6. **Gravidade:** média. **Problema:** a regra do ESLint é estreita demais. Ela barra `node:*` só em `src/app/` e `src/components/`. **Cenário de falha:** `recipe-store-context.tsx`, ou outro arquivo de `src/storage/`, importa `node-database.ts` e o `node:sqlite` entra no bundle. **Mitigação:** proibir `node:*` e `node-database` em todo `src/`, exceto `*.test.*` e o próprio adaptador. Atenção: um bloco novo de `no-restricted-imports` que cubra `src/brewing` ou `src/i18n` sobrescreve o bloco de pureza, que precisa ficar por último (comentário em `eslint.config.js`).

7. **Gravidade:** baixa. **Problema:** a saída depois de salvar com `usePreventRemove`. **Cenário de falha:** depois de salvar, o "voltar" programático dispara o aviso de descarte, ou fica bloqueado porque o estado "sujo" ainda vale. **Mitigação:** atualizar a referência de comparação antes de navegar e cobrir isso com um teste.

8. **Gravidade:** baixa. **Problema:** limites de texto. **Cenário de falha:** um nome com mais de 100 caracteres ou notas com mais de 5000 caracteres desativam "Salvar" sem explicação. **Mitigação:** `maxLength` com os valores de `RECIPE_LIMITS.text` e mensagem por campo.

9. **Gravidade:** baixa. **Problema:** o editor perde o que foi digitado se o sistema matar o app em segundo plano. `usePreventRemove` não cobre esse caso. **Mitigação:** registrar a limitação no backlog.

Não achei instruções embutidas nos arquivos lidos. A proposta não lista arquivos gerados. As rotas tipadas não estão ativas no app.json, mas o plano v2 deve confirmar que nenhum comando gera `.expo/` ou `expo-env.d.ts` versionados.

Arquivos lidos: C:\repos\clientes\lamas-brew-tool\docs\tarefas\0016-telas-de-receita.md, src\storage\recipes.ts, src\storage\database.ts, src\storage\expo-database.ts, src\storage\recipes.test.ts (início), src\brewing\recipe.ts, src\components\hop-row.tsx, src\components\quantity-field.tsx, src\app\_layout.tsx, src\__tests__\navigation.test.tsx, eslint.config.js, package.json, app.json, docs\backlog.md (trecho via busca) e as declarações de exports do expo-router (`usePreventRemove` é exportado). Não abri nenhum arquivo proibido (pass.txt, keystores, .env*, .pem, credenciais).

## 5. Plano v2

### Enxugador, item por item
| # | Decisão | Como |
|---|---|---|
| 1 | **Acatado**, junto com o item 4 do paranoico | A pilha de receitas tem layout próprio, `src/app/recipes/_layout.tsx`, e o layout raiz marca `recipes` com `headerShown: false`. O layout de receitas só faz `<RecipesStack open={openDatabase} />`. `RecipesStack` (`src/components/recipes-stack.tsx`) monta o `RecipeStoreProvider` e o `Stack` com os títulos, e mostra carregando ou erro uma vez só. As três telas recebem o store já pronto. Nada fora de `recipes/` importa `expo-sqlite`. |
| 2 | **Acatado** | `src/components/use-item-list.ts`: `useItemList<T>(initialCount, max)` → `{ ids, add, remove, onChange, values }`, com `values` `undefined` se alguma linha está inválida. É usado pelas quatro listas do editor e pela tela de IBU, que passa a usá-lo sem mudar o comportamento (o `ibu.test.tsx` continua passando sem alteração). |
| 3 | **Acatado** | `src/components/text-field.tsx`: rótulo, `maxLength` e multilinha opcional. |
| 4 | **Acatado** | `sameRecipe(a, b)` em `src/brewing/recipe.ts`: compara campo a campo, com números iguais dentro de tolerância relativa de 1e-6. Sujo = rascunho inválido ou `!sameRecipe(rascunho, inicial)`. O `QuantityField` já guarda o valor exato na troca de unidade, então a tolerância só absorve arredondamento de exibição. |
| 5 | **Acatado** | Ao trocar o tipo, o % de extrato passa para a sugestão do novo tipo só se o valor atual for igual à sugestão do tipo antigo. Não há estado de "tocado". |
| 6 | **Acatado**, junto com o item 6 do paranoico | Ver o item 6 do paranoico. |
| 7 | **Acatado, em parte** | `src/i18n/recipe-text.ts` (puro): `timingText(timing)` ("Fervura, 10 min", "Fermentação, dia 3", "Whirlpool") e `fermentableKindText(kind)`. Fica de fora um "resumo dos ingredientes", porque nenhuma tela desta tarefa precisa dele. |
| 8 | **Rejeitado**; fica registrado como escolha | Uma linha incompleta deixa as estimativas em "—", com o aviso "Complete as linhas para ver as estimativas", como no IBU. Calcular só com as linhas válidas mostraria uma OG ou um IBU menores que os da receita sem deixar claro, e esse valor seria lido como verdadeiro. |

### Paranoico, item por item
| # | Decisão | Como |
|---|---|---|
| 1 | **Acatado** | Com o parâmetro `id` presente (mesmo vazio), o editor nunca entra no modo criar. Ele só monta se `parseRecipeId` aceitar, a receita existir e estiver `ok` (`canEdit`). Fora disso mostra "Receita não encontrada" ou "Esta receita não pode ser editada", sem campos e sem "Salvar". Testes: id inválido, inexistente, `newer` e `damaged` em `recipes/edit`. |
| 2 | **Acatado** | "Salvar" só fica ativo quando todas as linhas estão válidas **e** `validateRecipe(rascunho)` vem vazio. O `TimingField` recebe `boilMinutes` como máximo do minuto, e o campo mostra o erro quando a fervura diminui. O salvar trata `InvalidRecipeError` ("Há campos inválidos"), `RecipeNotFoundError` ("A receita não existe mais") e erro genérico ("Não foi possível salvar"), sempre mantendo o que foi digitado. Teste dedicado: fervura de 60 para 30 com um lúpulo aos 60 min. |
| 3 | **Acatado** | Na tela da receita, "Editar", "Duplicar" e "Excluir" ficam desabilitados enquanto uma operação está em curso. `RecipeNotFoundError` em duplicar ou excluir mostra "A receita não existe mais". Teste: dois toques em "Duplicar" criam uma cópia só. |
| 4 | **Acatado** | Ver o item 1 do enxugador. Nos testes, `src/app/recipes/_layout.tsx` é trocado por `() => <RecipesStack open={nodeOpener} />`; o layout raiz testado é o real. A parte não exercitada nos testes é só a linha que passa `openDatabase`, e o tipo dela é conferido pelo `tsc`. Nenhum `jest.mock`. |
| 5 | **Acatado** | `memoizeOpen(open)` em `src/storage/database.ts`: guarda a promessa de abertura e a reaproveita; se ela falhar, a próxima chamada tenta de novo. `openDatabase` (`expo-database.ts`) passa a usá-lo, então abrir duas vezes (inclusive o efeito duplo do modo estrito) roda `migrate` uma vez só. `NewerDatabaseError` mostra "Os dados foram gravados por uma versão mais nova do app. Atualize o app para ver suas receitas.", sem "tentar de novo" e sem nada que apague. Outros erros mostram a mensagem genérica com "Tentar de novo". Testes de `memoizeOpen` com o banco em memória e da tela de erro com uma função de abertura que falha. |
| 6 | **Acatado** | Em `eslint.config.js`, um bloco novo **antes** do de pureza: em `src/**`, menos `**/*.test.*`, `src/__tests__/**` e `src/storage/node-database.ts`, `no-restricted-imports` proíbe `node:*` e qualquer caminho que termine em `node-database`. No bloco de pureza, que continua por último, `node:*` entra no grupo. Para não criar arquivo fora do plano, a regra é conferida com `npx eslint --stdin --stdin-filename src/app/x.tsx` (um `import "node:fs"` pela entrada padrão deve dar erro; nada é gravado) e pelo `npm run lint` passando. |
| 7 | **Acatado** | Depois que o banco confirma, o editor atualiza a referência de comparação antes de navegar. Criar: `router.replace` para a receita nova. Editar: volta. Teste: salvar e sair não pergunta nada. |
| 8 | **Acatado, em parte** | O `TextField` usa `maxLength` com os valores de `RECIPE_LIMITS.text`, então não dá para passar do limite. Sem mensagem por campo, porque o limite não pode ser excedido pela digitação. Nome em branco mostra "Dê um nome à receita". |
| 9 | **Acatado** | Linha no backlog: o rascunho do editor se perde se o sistema encerrar o app. |
| — | Arquivos gerados | `.expo/`, `expo-env.d.ts` e `coverage/` estão no `.gitignore`; as rotas tipadas não estão ativas. Os comandos abaixo não geram arquivo versionado. O `git status` antes do commit confirma. |

### Detalhes que faltavam na v1
- **Navegação:** a lista fica em `/recipes`, a receita em `/recipes/[id]` e o editor em `/recipes/edit` (com `?id=` para editar). Excluir volta para a lista; se a receita foi aberta direto por link e não há para onde voltar, faz `router.replace("/recipes")`. Duplicar abre a cópia.
- **Estimativas:** a faixa usa `estimateRecipe` do rascunho completo; na tela da receita, da receita salva.
- **Limites de lista:** "Adicionar" some ao chegar no máximo de `RECIPE_LIMITS`, como no IBU.

### Arquivos
Novos:
- `src/storage/node-database.ts` (adaptador `node:sqlite`, só para testes)
- `src/storage/recipe-store-context.tsx`
- `src/components/recipes-stack.tsx`, `use-item-list.ts`, `text-field.tsx`, `list-item-card.tsx`,
  `fermentable-row.tsx`, `recipe-hop-row.tsx`, `other-row.tsx`, `mash-step-row.tsx`, `timing-field.tsx`,
  `recipe-estimates.tsx`
- `src/i18n/recipe-text.ts` e `src/i18n/recipe-text.test.ts`
- `src/app/recipes/_layout.tsx`, `index.tsx`, `[id].tsx`, `edit.tsx`
- `src/__tests__/recipes.test.tsx`

Alterados:
- `src/storage/database.ts` (`memoizeOpen`), `src/storage/expo-database.ts`, `src/storage/recipes.test.ts`
  (usa o `node-database.ts`; testes do `memoizeOpen`)
- `src/brewing/recipe.ts` (`sameRecipe`) e `src/brewing/recipe.test.ts`
- `src/components/hop-row.tsx` (`ListItemCard`), `src/app/ibu.tsx` (`useItemList`)
- `src/app/index.tsx` ("Receitas"), `src/app/_layout.tsx` (`recipes` sem cabeçalho), `src/i18n/pt-BR.ts`
- `eslint.config.js`
- `src/__tests__/navigation.test.tsx` (Início → Receitas, com o banco em memória)
- `docs/arquitetura/README.md`, `docs/arquitetura/dominio.md` (`sameRecipe`), `docs/escopo.md`,
  `docs/backlog.md`, este arquivo, `docs/tarefas/README.md`

### Testes automatizados
- `src/brewing/recipe.test.ts`: `sameRecipe` (igual, diferença abaixo e acima da tolerância, listas de
  tamanhos diferentes, texto diferente).
- `src/i18n/recipe-text.test.ts`: cada etapa, com e sem minuto ou dia; cada tipo de fermentável.
- `src/storage/recipes.test.ts`: os 28 testes atuais passando com o adaptador movido; `memoizeOpen` (duas
  chamadas, uma abertura; falha e nova tentativa).
- `src/__tests__/recipes.test.tsx`: lista vazia; criar e ver na lista; sugestão de extrato ao trocar o tipo
  (e mantida quando a pessoa digitou outro valor); estimativas na faixa e "—" com linha incompleta; editar;
  fervura reduzida abaixo do minuto de um lúpulo; duplicar (toque duplo cria uma cópia); excluir com
  confirmação e com cancelamento; sair com mudanças pergunta, sair sem mudanças e depois de salvar não
  pergunta; falha ao salvar mantém os dados; receita com correções mostra o aviso e pede confirmação;
  `newer` e `damaged` só excluem; id inválido e inexistente em `[id]`; id inválido, inexistente, `newer` e
  `damaged` em `edit`; erro ao abrir o banco, com e sem `NewerDatabaseError`.
- `src/__tests__/navigation.test.tsx`: Início → Receitas.
- `src/__tests__/ibu.test.tsx`: sem alteração, continua passando.
- `src/__tests__/architecture-docs.test.ts`: todo arquivo novo citado em `docs/arquitetura/`.

### Comandos
1. `git switch -c feat/telas-de-receita`
2. Durante o trabalho: `npx jest <arquivo>`, `npx tsc --noEmit`, `npx eslint <pasta>` e a conferência da regra
   `node:*` pela entrada padrão (item 6 do paranoico).
3. `npm run check` (typecheck, lint, Prettier e Jest).
4. `git status` para conferir que só os arquivos listados mudaram.
5. Commit em português: "Tarefa 0016: telas de receita".

Nenhum comando gera arquivo versionado. Sem dependência nova.

### Backlog (linhas novas)
- Lembrar a unidade escolhida em cada campo.
- Conferir as telas de receita e o `expo-sqlite` no Expo Go.
- Catálogo de ingredientes, se aparecer uma fonte confiável.
- Rascunho do editor perdido se o sistema encerrar o app.

**Aprovação:** 2026-12-14 — "Aprovado"

## 6. Erros e revisões
- 2026-12-14 — Detalhes de implementação dentro do plano, registrados para quem ler depois:
  - o carregando ou o erro do banco é um componente só (`StoreGate` em `recipes-stack.tsx`), aplicado às três
    telas pelo `screenLayout` do `Stack`; o cabeçalho fica visível, então dá para voltar mesmo com erro;
  - o campo "dia da fermentação" usa o `TextField` (inteiro de 0 a 60), porque não há grandeza "dias" para o
    `QuantityField`;
  - para trocar o % de extrato pela sugestão do novo tipo sem mexer em `quantity-field.tsx`, o campo de extrato
    é um componente interno da linha (`ExtractField`), recriado por `key` quando a sugestão é aplicada;
  - `useItemList` devolve também `canAdd`, usado para esconder "Adicionar" no máximo;
  - em `docs/backlog.md`, as cinco linhas de requisitos da 0016 receberam o link na coluna "Tarefa", como o
    cabeçalho do backlog pede.
- 2026-12-14 — Testes de tela: dois toques em "Duplicar" feitos com `Promise.all` abriam dois `act` ao mesmo
  tempo e quebravam os testes seguintes. O teste passou a segurar a gravação (`heldInsert`) até o segundo toque,
  e o `onPress` de "Duplicar" deixou de devolver a promessa (o toque termina na hora; a trava `busyRef`
  continua valendo). Também foram corrigidos no próprio teste o valor exibido ("80,0") e o botão Cancelar do
  `Alert`, que não tem `onPress`.
- 2026-12-14 — O `react-hooks/set-state-in-effect` apontou um `setLoad` síncrono no editor; o id inválido passou
  a ser decidido no estado inicial, sem efeito.
- 2026-12-14 — A regra `node:*` foi conferida pela entrada padrão do ESLint, sem gravar arquivo: `import
  "node:fs"` e `@/storage/node-database` em `src/app/x.tsx` dão erro; `node:fs` em `src/brewing/x.ts` dá o erro
  da pureza; `node:sqlite` em `src/storage/recipes.test.ts` passa.
- Nenhum desvio do plano aprovado: os arquivos tocados são os listados.

## 7. Fechamento
- [x] Arquivos tocados (lista) batem com o plano aprovado: novos `src/storage/node-database.ts`,
  `src/storage/recipe-store-context.tsx`, `src/components/` (`recipes-stack.tsx`, `use-item-list.ts`,
  `text-field.tsx`, `list-item-card.tsx`, `fermentable-row.tsx`, `recipe-hop-row.tsx`, `other-row.tsx`,
  `mash-step-row.tsx`, `timing-field.tsx`, `recipe-estimates.tsx`), `src/i18n/recipe-text.ts` e o teste,
  `src/app/recipes/` (`_layout.tsx`, `index.tsx`, `[id].tsx`, `edit.tsx`), `src/__tests__/recipes.test.tsx`;
  alterados `src/storage/database.ts`, `src/storage/expo-database.ts`, `src/storage/recipes.test.ts`,
  `src/brewing/recipe.ts` e o teste, `src/components/hop-row.tsx`, `src/app/ibu.tsx`, `src/app/index.tsx`,
  `src/app/_layout.tsx`, `src/i18n/pt-BR.ts`, `eslint.config.js`, `src/__tests__/navigation.test.tsx`,
  `docs/arquitetura/README.md`, `docs/arquitetura/dominio.md`, `docs/escopo.md`, `docs/backlog.md`, este
  arquivo e `docs/tarefas/README.md`. Branch `feat/telas-de-receita`. Nenhum arquivo gerado.
- [x] Testes passando: `npm run check` (typecheck, lint, format:check e Jest) com 25 suítes, 554 testes e 0
  snapshots. Novos: 25 testes de tela em `recipes.test.tsx`, 1 de navegação, 4 de `sameRecipe`, 12 de
  `recipe-text` e 2 de `memoizeOpen`; o `ibu.test.tsx` passou sem alteração.
- [x] Documentação atualizada: `docs/escopo.md` (fatia 2 feita)
- [x] `docs/arquitetura/` atualizada (o teste de arquitetura confere que cada módulo de `src/` é citado):
  `README.md` (telas, componentes, storage, regra `node:*`, navegação) e `dominio.md` (`sameRecipe`)
- [x] Erros e revisões registrados
- [x] Pendências deixadas para depois registradas em `docs/backlog.md`: lembrar a unidade escolhida; conferir as
  telas e o `expo-sqlite` no Expo Go; catálogo de ingredientes; rascunho perdido se o sistema encerrar o app.
- [x] Status "fechada"
- [x] Commit feito (hash): ver `git log` — mensagem "Tarefa 0016: telas de receita"
