# Arquitetura

Documentação navegável do app (tarefa 0012). O GitHub desenha os diagramas Mermaid. No VS Code, o preview de
Markdown precisa de uma extensão de Mermaid.

Páginas:
- [Módulos e navegação](README.md): esta página.
- [Modelo de domínio](dominio.md): grandezas, unidades, limites e os tipos das calculadoras.
- [Fluxo de um campo](fluxo-de-um-campo.md): do texto digitado ao resultado na tela.

Um teste (`src/__tests__/architecture-docs.test.ts`) confere que todo arquivo de código de `src/` é citado
nestas páginas pelo caminho. Um módulo novo sem documentação quebra o `npm run check`.

## Camadas

```mermaid
flowchart TD
  app["src/app: telas e rotas"]
  components["src/components: campos e componentes"]
  brewing["src/brewing: logica cervejeira pura"]
  i18n["src/i18n: textos e numeros, puro"]
  theme["src/theme.ts: cores e espacamentos"]
  storage["src/storage: banco local (expo-sqlite)"]
  brew["src/brew: avisos da brassagem (notificacoes, som, permissoes)"]
  content["src/content: dados da Lamas (lojas)"]
  app --> components
  app --> brewing
  app --> i18n
  app --> theme
  components --> brewing
  components --> i18n
  components --> theme
  storage --> brewing
  app --> storage
  components --> storage
  app --> brew
  components --> brew
  app --> content
```

**Regra de pureza:** `src/brewing/` e `src/i18n/` não importam React, React Native, Expo, `@/` nem `..`. Assim,
a lógica e os textos podem ser testados em Node e reaproveitados nas fases seguintes. A regra está no
`eslint.config.js` e roda no `npm run lint` (tarefa 0002).

`src/storage/` não é puro: importa o `expo-sqlite` (só em `src/storage/expo-database.ts`) e usa `@/brewing` para
validar e ler as receitas. A regra de pureza não se aplica a ele (tarefa 0015). Desde as abas (tarefa 0018), o
banco abre na partida, em `AppTabs` (`src/components/app-tabs.tsx`), porque as abas nativas montam todas ao
abrir. Só as abas Receitas e Brassagem usam o banco, atrás do `StoreGate`; as calculadoras e o Sobre não o
importam e funcionam com o banco carregando ou em erro.

`src/brew/` (tarefa 0017) também não é puro: `src/brew/expo-brew-alerts.ts` importa o `expo-notifications` e o
`expo-audio`, e só `src/app/_layout.tsx` o importa. As telas recebem os avisos pela interface
`BrewAlerts`, por contexto, como recebem o banco.

**Código só de teste:** `node:*` e `src/storage/node-database.ts` não podem ser importados por nenhum arquivo de
`src/` fora dos testes (bloco no `eslint.config.js`, antes do de pureza, tarefa 0016). Também são só de teste
`src/brew/fake-brew-alerts.ts` (avisos falsos), `src/testing/render-app.tsx` (o app inteiro com o banco em memória,
tarefa 0018, fora do bloco no `eslint.config.js`) e `__mocks__/expo-notifications.ts`, na raiz do projeto: o Jest
usa esse arquivo no lugar do `expo-notifications` em todos os testes, porque os substitutos que o `jest-expo`
dá ao módulo nativo não devolvem o que a biblioteca espera (tarefa 0017, plano v2.2).

Unidades: tudo é guardado na unidade base métrica de cada grandeza (L, kg, °C, SG…). A conversão acontece só na
entrada e na exibição (ver [fluxo de um campo](fluxo-de-um-campo.md)).

## Módulos

### `src/app/` (rotas do expo-router; cada arquivo é uma tela)
| Arquivo | Papel | Tarefa |
|---|---|---|
| `src/app/_layout.tsx` | `AppTabs` com o `openDatabase` do aparelho e os avisos do Expo (`expoBrewAlerts`) | 0004, 0016, 0017, [0018](../tarefas/0018-abas.md) |
| `src/app/(calculators)/_layout.tsx` | pilha da aba Calculadoras; o grupo não muda os endereços (`/`, `/converter`…) | [0018](../tarefas/0018-abas.md) |
| `src/app/(calculators)/index.tsx` | menu das calculadoras (lista `CALCULATORS`) | 0004, 0006, 0016, 0018 |
| `src/app/(calculators)/converter.tsx` | conversor de unidades | [0006](../tarefas/0006-conversor-de-unidades.md) |
| `src/app/(calculators)/hydrometer.tsx` | correção de temperatura do densímetro | [0007](../tarefas/0007-correcao-temperatura-densimetro.md) |
| `src/app/(calculators)/abv.tsx` | ABV por densímetro | [0009](../tarefas/0009-abv-densimetro.md) |
| `src/app/(calculators)/refractometer.tsx` | refratômetro com WCF | [0010](../tarefas/0010-refratometro-wcf.md) |
| `src/app/(calculators)/ibu.tsx` | IBU com vários lúpulos | [0011](../tarefas/0011-ibu.md) |
| `src/app/(calculators)/carbonation.tsx` | carbonatação: açúcar de priming na garrafa ou pressão no barril | [0013](../tarefas/0013-carbonatacao.md) |
| `src/app/(calculators)/yeast.tsx` | inoculação de fermento: células, gramas ou pacotes e taxa real | [0014](../tarefas/0014-inoculacao.md) |
| `src/app/recipes/_layout.tsx` | pilha da aba Receitas, com o `StoreGate`; a lista fica sempre por baixo (`initialRouteName`) | [0016](../tarefas/0016-telas-de-receita.md), [0018](../tarefas/0018-abas.md) |
| `src/app/recipes/index.tsx` | lista de receitas (recarrega ao voltar), com os avisos de danificada e de versão mais nova; no topo, a brassagem em andamento | [0016](../tarefas/0016-telas-de-receita.md), [0017](../tarefas/0017-modo-brassagem.md) |
| `src/app/recipes/[id].tsx` | receita só leitura, com estimativas; Editar, Duplicar, Começar brassagem e Excluir (com confirmação) | [0016](../tarefas/0016-telas-de-receita.md), [0017](../tarefas/0017-modo-brassagem.md) |
| `src/app/recipes/edit.tsx` | editor: sem `id` cria; com `id` só edita receita existente e editável; estimativas fixas no topo | [0016](../tarefas/0016-telas-de-receita.md) |
| `src/app/brew/_layout.tsx` | pilha da aba Brassagem, com o `StoreGate` | [0018](../tarefas/0018-abas.md) |
| `src/app/brew/index.tsx` | modo brassagem: com brassagem ativa, o andamento (etapa, cronômetro, alarmes com "Feito", pausar, pular, encerrar, tela ligada); sem ela e com `recipeId`, o preparo (permissões e tela ligada). Fica montada em qualquer aba: o som e a tela ligada valem em todas, e um alarme novo traz o app para a aba | [0017](../tarefas/0017-modo-brassagem.md), [0018](../tarefas/0018-abas.md) |
| `src/app/about/_layout.tsx` | pilha da aba Sobre (Sobre e Lojas) | [0018](../tarefas/0018-abas.md) |
| `src/app/about/index.tsx` | Sobre (versão do app) e o botão "Lojas" | 0004, [0020](../tarefas/0020-lojas.md) |
| `src/app/about/shops.tsx` | Lojas: a loja virtual e as lojas físicas, cada dado abre o site, o mapa, o discador, o WhatsApp ou o e-mail (`Linking.openURL`; se falhar, avisa); `openExternal` | [0020](../tarefas/0020-lojas.md) |

### `src/components/`
| Arquivo | Papel |
|---|---|
| `src/components/quantity-field.tsx` | hook `useQuantityField` (texto, unidade, valor na base, erro) e o componente `QuantityField` |
| `src/components/quantity-input.ts` | leitura e formatação de um campo de grandeza: `readQuantity`, `formatInUnit`, `keyboardFor`, `errorMessage` |
| `src/components/option-buttons.tsx` | grupo de botões com uma opção marcada (unidades, fórmulas, formatos) |
| `src/components/hop-row.tsx` | um lúpulo da tela de IBU, com os próprios campos; devolve o IBU ao pai |
| `src/components/use-item-list.ts` | hook `useItemList`: ids das linhas, adicionar, remover e os valores (undefined se uma linha está incompleta); IBU e editor de receita |
| `src/components/list-item-card.tsx` | cartão de uma linha de lista: título numerado e "remover" |
| `src/components/text-field.tsx` | campo de texto com rótulo, limite de caracteres e erro |
| `src/components/timing-field.tsx` | hook `useTimingField` e `TimingField`: etapa da adição, minuto da fervura (até o tempo de fervura) ou dia da fermentação |
| `src/components/fermentable-row.tsx` | um fermentável do editor; o % de extrato segue a sugestão do tipo enquanto não for digitado outro |
| `src/components/recipe-hop-row.tsx` | um lúpulo do editor de receita |
| `src/components/other-row.tsx` | outro ingrediente do editor (quantidade em texto livre) |
| `src/components/mash-step-row.tsx` | uma rampa de mostura do editor |
| `src/components/recipe-estimates.tsx` | faixa de estimativas (OG, FG, ABV, IBU, cor, BU:GU), no editor e na tela da receita |
| `src/components/app-tabs.tsx` | `AppTabs`: as quatro abas nativas (ícones Material no Android, SF Symbols no iOS), os providers do banco e dos avisos da brassagem, a `StatusBar` e o toque numa notificação; `StoreGate`: carregando ou erro do banco, nas pilhas de Receitas e Brassagem (tarefa 0018) |

### `src/brewing/` (puro)
| Arquivo | Papel |
|---|---|
| `src/brewing/index.ts` | reexporta os módulos e define `INTERNAL_UNITS` |
| `src/brewing/units.ts` | grandezas, unidades, conversão, faixas e validação |
| `src/brewing/hydrometer.ts` | correção de temperatura do densímetro |
| `src/brewing/abv.ts` | ABV por OG e FG |
| `src/brewing/refractometer.ts` | Brix ↔ SG, WCF e FG estimada |
| `src/brewing/ibu.ts` | utilização de Tinseth e IBU por lúpulo |
| `src/brewing/carbonation.ts` | CO₂ residual, açúcar de priming e pressão no barril |
| `src/brewing/yeast.ts` | células necessárias, contagens por marca e pacotes de fermento |
| `src/brewing/recipe.ts` | modelo da receita, validação, leitura do JSON salvo, cópia e estimativas (OG, FG, ABV, IBU, cor, BU:GU) |
| `src/brewing/brew-session.ts` | modo brassagem: etapas montadas da receita, estado e transições com o instante `now`, alarmes vencidos e futuros, lembretes e leitura do JSON salvo |

Detalhes, fontes e testes de cada um: [modelo de domínio](dominio.md).

### `src/storage/` (banco local, [0015](../tarefas/0015-receitas.md), [0016](../tarefas/0016-telas-de-receita.md) e [0017](../tarefas/0017-modo-brassagem.md))
| Arquivo | Papel |
|---|---|
| `src/storage/database.ts` | interface `Database` (só parâmetros posicionais), `MIGRATIONS`, `migrate` numa transação exclusiva e `memoizeOpen` (abre uma vez; tenta de novo depois de falha) |
| `src/storage/expo-database.ts` | `openDatabase`: a interface sobre o `expo-sqlite` (arquivo `recipes.db`), aberta uma vez só; não roda no Jest |
| `src/storage/node-database.ts` | `nodeDatabase`: a interface sobre o `node:sqlite` em memória, só para testes |
| `src/storage/recipe-store-context.tsx` | `RecipeStoreProvider` (recebe a função que abre o banco), `useRecipeStoreState`, `useRecipeStore` e `useActiveBrewStore` |
| `src/storage/recipes.ts` | `createRecipeStore` (listar, ler, criar, atualizar, excluir), `parseRecipeId` e os erros `RecipeNotFoundError` e `InvalidRecipeError` |
| `src/storage/active-brew.ts` | `createActiveBrewStore`: a brassagem ativa (ler, começar só com `INSERT`, gravar, apagar) e os erros `ActiveBrewExistsError` e `NoActiveBrewError` |

Tabela `recipes(id, updated_at, data)`: a receita inteira em JSON, com a versão do formato; `updated_at` em
epoch ms (UTC). Migração 2 (tarefa 0017): tabela `app_state(key, updated_at, data)`, estado do app em
chave/valor; a brassagem ativa é a chave `active_brew`, e a chave primária garante uma brassagem por vez. Nos testes (`src/storage/recipes.test.ts` e os testes de tela), a mesma interface roda sobre o
`node:sqlite` em memória (`node-database.ts`). Os testes de tela montam o app por `renderApp`
(`src/testing/render-app.tsx`): `AppTabs` com esse banco e os avisos falsos no lugar de `src/app/_layout.tsx`.

### `src/content/` (dados da Lamas, [0020](../tarefas/0020-lojas.md))
| Arquivo | Papel |
|---|---|
| `src/content/shops.ts` | as lojas (dados enviados pelo usuário em 2026-12-17) e `shopActions`, que monta os links de cada uma (mapa, `tel:`, `wa.me`, `mailto:`, site); recusa telefone sem 10 ou 11 dígitos. Sem React |

Os dados (nomes, endereços, horários) ficam aqui porque são da Lamas; os textos da interface, inclusive os
horários montados, ficam no i18n.

### `src/i18n/` (puro) e tema
| Arquivo | Papel |
|---|---|
| `src/i18n/index.ts` | `t(chave, parâmetros)`: texto da interface |
| `src/i18n/pt-BR.ts` | os textos em pt-BR |
| `src/i18n/number.ts` | `parseDecimal` (vírgula ou ponto) e `formatDecimal` (vírgula decimal) |
| `src/i18n/recipe-text.ts` | textos de partes da receita: `timingText` ("Fervura, 10 min") e `fermentableKindText` (tarefa 0016) |
| `src/theme.ts` | paleta Lamas, cores por função (com contraste testado), espaçamentos, `stackScreenOptions` (cabeçalho das pilhas) e `tabBarColors` (tarefa 0018) |

### `src/brew/` (avisos do modo brassagem, [0017](../tarefas/0017-modo-brassagem.md))
| Arquivo | Papel |
|---|---|
| `src/brew/brew-alerts.tsx` | interface `BrewAlerts` (`syncAlarms`, som, permissões), `BrewAlertsProvider` e `useBrewAlerts` |
| `src/brew/expo-brew-alerts.ts` | `expoBrewAlerts`: canal `brew-alarm-v1`, notificações agendadas por data, som em repetição (`expo-audio`) e alarme exato; não roda no Jest |
| `src/brew/fake-brew-alerts.ts` | `fakeBrewAlerts`: avisos falsos para os testes de tela |
| `src/brew/notification-tap.ts` | `useBrewNotificationTap`: o toque numa notificação abre a aba Brassagem (`BREW_ROUTE`, `/brew`), sem ler os dados dela; usa o `useRouter`, que já existe na partida a frio |

`syncAlarms` cancela todas as notificações agendadas e agenda as que `futureAlarms` devolve. A tela grava o
estado no banco e só depois sincroniza; sincroniza também ao abrir e quando o app volta ao primeiro plano. Se o
app morrer entre as duas coisas, a próxima sincronização conserta.

## Navegação

```mermaid
flowchart LR
  subgraph tabs["Abas (NativeTabs)"]
    calc["Calculadoras"]
    recipes["Receitas"]
    brew["Brassagem"]
    about["Sobre"]
  end
  calc --> converter["Conversor"]
  calc --> hydrometer["Correcao do densimetro"]
  calc --> abv["ABV por densimetro"]
  calc --> refractometer["Refratometro"]
  calc --> ibu["IBU"]
  calc --> carbonation["Carbonatacao"]
  calc --> yeast["Inoculacao"]
  about --> shops["Lojas"]
  shops -. "toque" .-> external(["Mapa, discador, WhatsApp, e-mail, site"])
  recipes --> recipe["Receita"]
  recipes --> edit["Editor (nova)"]
  recipe --> edit2["Editor (editar)"]
  recipe --> copy["Copia aberta"]
  recipe -. "navigate" .-> brew
  recipes -. "navigate" .-> brew
  notification(["Toque numa notificacao"]) -.-> brew
  alarm(["Alarme novo vencido"]) -.-> brew
```

Quatro abas nativas (tarefa 0018), cada uma com a sua pilha (`Stack`) e o botão de voltar do cabeçalho. As abas
montam todas ao abrir; trocar de aba mantém a tela aberta em cada uma. Tudo que leva à brassagem usa
`router.navigate` para `/brew`, nunca `push`, para não empilhar outra tela de brassagem. O Android aceita até 5
abas: sobra uma vaga. O registro por lote da Fase 3 deve entrar na aba Brassagem, sem criar outra aba.

Toda rota pode ser aberta por deep link (`scheme` `lamasbrewtool`); por isso nenhuma rota faz ação destrutiva a
partir de parâmetros. Nas receitas (tarefa 0016), o `id` só escolhe o que mostrar: duplicar, excluir e salvar
dependem de um toque, e o editor com `id` inválido, inexistente ou de receita não editável mostra o aviso e nunca
entra no modo criar. Na brassagem (tarefa 0017), o `recipeId` só abre o preparo: começar depende de um toque, e a
tela limpa o parâmetro ao começar e ao encerrar (tarefa 0018).
