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
  app --> components
  app --> brewing
  app --> i18n
  app --> theme
  components --> brewing
  components --> i18n
  components --> theme
  storage --> brewing
```

**Regra de pureza:** `src/brewing/` e `src/i18n/` não importam React, React Native, Expo, `@/` nem `..`. Assim,
a lógica e os textos podem ser testados em Node e reaproveitados nas fases seguintes. A regra está no
`eslint.config.js` e roda no `npm run lint` (tarefa 0002).

`src/storage/` não é puro: importa o `expo-sqlite` (só em `src/storage/expo-database.ts`) e usa `@/brewing` para
validar e ler as receitas. A regra de pureza não se aplica a ele (tarefa 0015). As telas passam a usá-lo na
tarefa 0016.

Unidades: tudo é guardado na unidade base métrica de cada grandeza (L, kg, °C, SG…). A conversão acontece só na
entrada e na exibição (ver [fluxo de um campo](fluxo-de-um-campo.md)).

## Módulos

### `src/app/` (rotas do expo-router; cada arquivo é uma tela)
| Arquivo | Papel | Tarefa |
|---|---|---|
| `src/app/_layout.tsx` | pilha de navegação, títulos e tema do cabeçalho | 0004 |
| `src/app/index.tsx` | menu de calculadoras (lista `CALCULATORS`) | 0004, 0006 |
| `src/app/about.tsx` | Sobre (versão do app) | 0004 |
| `src/app/converter.tsx` | conversor de unidades | [0006](../tarefas/0006-conversor-de-unidades.md) |
| `src/app/hydrometer.tsx` | correção de temperatura do densímetro | [0007](../tarefas/0007-correcao-temperatura-densimetro.md) |
| `src/app/abv.tsx` | ABV por densímetro | [0009](../tarefas/0009-abv-densimetro.md) |
| `src/app/refractometer.tsx` | refratômetro com WCF | [0010](../tarefas/0010-refratometro-wcf.md) |
| `src/app/ibu.tsx` | IBU com vários lúpulos | [0011](../tarefas/0011-ibu.md) |
| `src/app/carbonation.tsx` | carbonatação: açúcar de priming na garrafa ou pressão no barril | [0013](../tarefas/0013-carbonatacao.md) |
| `src/app/yeast.tsx` | inoculação de fermento: células, gramas ou pacotes e taxa real | [0014](../tarefas/0014-inoculacao.md) |

### `src/components/`
| Arquivo | Papel |
|---|---|
| `src/components/quantity-field.tsx` | hook `useQuantityField` (texto, unidade, valor na base, erro) e o componente `QuantityField` |
| `src/components/quantity-input.ts` | leitura e formatação de um campo de grandeza: `readQuantity`, `formatInUnit`, `keyboardFor`, `errorMessage` |
| `src/components/option-buttons.tsx` | grupo de botões com uma opção marcada (unidades, fórmulas, formatos) |
| `src/components/hop-row.tsx` | um lúpulo da tela de IBU, com os próprios campos; devolve o IBU ao pai |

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

Detalhes, fontes e testes de cada um: [modelo de domínio](dominio.md).

### `src/storage/` (banco local, [0015](../tarefas/0015-receitas.md))
| Arquivo | Papel |
|---|---|
| `src/storage/database.ts` | interface `Database` (só parâmetros posicionais), `MIGRATIONS` e `migrate` numa transação exclusiva |
| `src/storage/expo-database.ts` | `openDatabase`: a interface sobre o `expo-sqlite` (arquivo `recipes.db`); não roda no Jest |
| `src/storage/recipes.ts` | `createRecipeStore` (listar, ler, criar, atualizar, excluir), `parseRecipeId` e os erros `RecipeNotFoundError` e `InvalidRecipeError` |

Tabela `recipes(id, updated_at, data)`: a receita inteira em JSON, com a versão do formato; `updated_at` em
epoch ms (UTC). Nos testes (`src/storage/recipes.test.ts`), a mesma interface roda sobre o `node:sqlite` em
memória, com o adaptador dentro do arquivo de teste para nunca entrar no bundle.

### `src/i18n/` (puro) e tema
| Arquivo | Papel |
|---|---|
| `src/i18n/index.ts` | `t(chave, parâmetros)`: texto da interface |
| `src/i18n/pt-BR.ts` | os textos em pt-BR |
| `src/i18n/number.ts` | `parseDecimal` (vírgula ou ponto) e `formatDecimal` (vírgula decimal) |
| `src/theme.ts` | paleta Lamas, cores por função (com contraste testado) e espaçamentos |

## Navegação

```mermaid
flowchart LR
  index["Inicio: menu"] --> converter["Conversor"]
  index --> hydrometer["Correcao do densimetro"]
  index --> abv["ABV por densimetro"]
  index --> refractometer["Refratometro"]
  index --> ibu["IBU"]
  index --> carbonation["Carbonatacao"]
  index --> yeast["Inoculacao"]
  index --> about["Sobre"]
```

Todas as telas ficam numa pilha (`Stack`), com o botão de voltar do cabeçalho. Toda rota pode ser aberta por
deep link (`scheme` `lamasbrewtool`); por isso nenhuma rota faz ação destrutiva a partir de parâmetros
(regra registrada no backlog para a Fase 2).
