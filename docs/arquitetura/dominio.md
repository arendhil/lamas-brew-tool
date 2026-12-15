# Modelo de domínio

Tipos e constantes de `src/brewing/`. As fórmulas não são copiadas aqui. Elas estão no código (com as fontes
no comentário do topo de cada arquivo), nos testes com os valores de referência e nas tarefas.

## Estrutura

```mermaid
classDiagram
  class Quantity {
    base unit id
    minBase number
  }
  class Unit {
    symbol string
    factor number
    offset number
  }
  class Range {
    min number
    max number
  }
  class Limits {
    HYDROMETER_LIMITS
    REFRACTOMETER_LIMITS
    IBU_LIMITS
    CARBONATION_LIMITS
    YEAST_LIMITS
    RECIPE_LIMITS
  }
  class Hop {
    massKg number
    alphaPercent number
    minutes number
    form HopForm
  }
  class YeastProduct {
    kind dry ou liquid
    billionsPerGram number
    packKg number
    billionsPerPack number
  }
  class Wort {
    liters number
    gravity number
  }
  class Recipe {
    formatVersion 1
    name style notes string
    batchLiters efficiencyPct boilMinutes number
  }
  class Fermentable {
    kind FermentableKind
    massKg colorEbc extractPct number
  }
  class RecipeHop {
    massKg alphaPct number
    form HopForm
  }
  class OtherIngredient {
    amount string
  }
  class Timing {
    stage AdditionStage
    minute so na fervura
    day so na fermentacao
  }
  class MashStep {
    tempC minutes number
  }
  class RecipeYeast {
    attenuationPct number
  }
  Recipe "1" *-- "0..20" Fermentable
  Recipe "1" *-- "0..20" RecipeHop
  Recipe "1" *-- "0..20" OtherIngredient
  Recipe "1" *-- "0..10" MashStep
  Recipe "1" *-- "1" RecipeYeast
  RecipeHop *-- Timing
  OtherIngredient *-- Timing
  RecipeHop ..> Hop : estimateRecipe
  Quantity "1" *-- "1..*" Unit : QUANTITIES
  Limits "1" *-- "*" Range
  Hop ..> Wort : hopIbu
  YeastProduct ..> Wort : pitchYeast
```

- **Grandeza** (`Quantity`, em `QUANTITIES`):
  - convertíveis: temperatura, massa, volume, pressão e cor;
  - de uma unidade só, fora do conversor: densidade, Brix, fator, porcentagem, tempo, carbonatação (vol), taxa de inoculação (mi/mL/°P) e células (bi).

  Cada grandeza tem uma unidade base, que é a unidade interna, e um mínimo.
- **Unidade:** conversão afim para a base, `base = (valor + offset) × factor`. Brix ↔ SG não é afim, por isso
  fica em `src/brewing/refractometer.ts` e não na tabela de unidades.
- **Faixa** (`Range`): limites de um campo, na unidade base. `validate` e `inRange` usam `LIMIT_TOLERANCE`.
- **Limites de cada calculadora:** `HYDROMETER_LIMITS`, `REFRACTOMETER_LIMITS`, `IBU_LIMITS`,
  `CARBONATION_LIMITS`, `YEAST_LIMITS` e `RECIPE_LIMITS`. O volume de uma brassagem (`BATCH_VOLUME`, em
  `src/brewing/units.ts`) é comum ao IBU, à carbonatação, à inoculação e à receita; a OG do mosto
  (`WORT_GRAVITY`, 1,001–1,200) é usada na inoculação e nas estimativas da receita. `RECIPE_LIMITS` reaproveita
  as faixas do IBU (massa, alfa, minutos, máximo de lúpulos) e acrescenta os tamanhos de texto.
- **Listas de opções** (`as const`, a primeira é o padrão):
  - `ABV_FORMULAS` (hall, simple);
  - `FG_FORMULAS` (novotny, terrill);
  - `OG_SOURCES` (brix, sg);
  - `HOP_FORMS` (pellet, whole);
  - `PRIMING_SUGARS` (sucrose, dextrose, dme, honey);
  - `PITCH_PRESETS` (ale, aleStrong, lager, lagerStrong);
  - `FERMENTABLE_KINDS` (mash, dryExtract, liquidExtract, sugar);
  - `ADDITION_STAGES` (mash, boil, whirlpool, fermentation, packaging).
- **`YeastProduct`:** fermento seco (bilhões por grama e massa do sachê, em kg) ou líquido (bilhões por
  pacote). `YEAST_PRODUCTS` tem as marcas, com as fontes no comentário de `src/brewing/yeast.ts`.
- **`Hop` e `Wort`:** um lúpulo (massa em kg, alfa em %, minutos, formato) e o mosto (litros, densidade).
- **`Recipe`** (tarefa 0015): documento com versão de formato (`RECIPE_FORMAT_VERSION`), gravado em JSON.
  `Timing` diz o momento de uma adição: `minute` só na fervura (minutos antes do fim, até o tempo de fervura),
  `day` só na fermentação. `parseRecipe` lê o JSON salvo e devolve `ok` (com a lista `fixes` dos campos
  corrigidos), `newer` (formato mais novo que o do app) ou `damaged`; só `ok` pode ser editada
  (`canEdit`). `validateRecipe` usa a mesma leitura: lista vazia = receita válida.
- **`BrewSession`** (tarefa 0017): a brassagem em andamento, com versão de formato
  (`BREW_SESSION_FORMAT_VERSION`), uma cópia da receita, a etapa corrente, a fase (`waiting`, `running`,
  `paused`), o instante em que a etapa voltou a correr, o tempo corrido antes disso, os ids dos alarmes
  confirmados e a escolha da tela ligada. As etapas (`BrewStep`: rampas de mostura e fervura, cada uma com
  seus `BrewAlarm`) são montadas da receita por `buildBrewSteps`; depois da fervura vêm os lembretes
  (`brewReminders`). O tempo corrido fica sempre em [0, duração]. `parseBrewSession` devolve `ok`, `newer` ou
  `damaged`.

## Módulos de cálculo

| Arquivo | Funções principais | Valores de referência | Tarefa |
|---|---|---|---|
| `src/brewing/units.ts` | `convert`, `validate`, `inRange`, `unitsOf`, `baseSymbols` | `src/brewing/units.test.ts` | [0006](../tarefas/0006-conversor-de-unidades.md), e grandezas novas em 0010 e 0011 |
| `src/brewing/hydrometer.ts` | `correctHydrometerReading`, `needsCoolingWarning` | `src/brewing/hydrometer.test.ts` | [0007](../tarefas/0007-correcao-temperatura-densimetro.md) |
| `src/brewing/abv.ts` | `abvFromGravity`, `finalAboveOriginal` | `src/brewing/abv.test.ts` | [0009](../tarefas/0009-abv-densimetro.md) |
| `src/brewing/refractometer.ts` | `brixToGravity`, `gravityToBrix`, `correctBrix`, `ogBrixFor`, `estimateFinalGravity`, `finalBrixAboveOriginal` | `src/brewing/refractometer.test.ts` | [0010](../tarefas/0010-refratometro-wcf.md) |
| `src/brewing/ibu.ts` | `tinsethUtilization`, `hopIbu`, `totalIbu` | `src/brewing/ibu.test.ts` | [0011](../tarefas/0011-ibu.md) |
| `src/brewing/carbonation.ts` | `residualCo2`, `primingGrams`, `primingSugar`, `kegPressurePsi`, `kegPressure` | `src/brewing/carbonation.test.ts` | [0013](../tarefas/0013-carbonatacao.md) |
| `src/brewing/yeast.ts` | `cellsNeeded`, `billionsPerPack`, `pitchYeast` | `src/brewing/yeast.test.ts` | [0014](../tarefas/0014-inoculacao.md) |
| `src/brewing/recipe.ts` | `newRecipe`, `validateRecipe`, `parseRecipe`, `canEdit`, `copyRecipe`, `estimateRecipe`, `sameRecipe` (iguais até 1e-6 relativo: mudanças não salvas) | `src/brewing/recipe.test.ts` | [0015](../tarefas/0015-receitas.md), [0016](../tarefas/0016-telas-de-receita.md) |
| `src/brewing/brew-session.ts` | `buildBrewSteps`, `brewReminders`, `startBrew`, `confirmStepStart`, `pauseBrew`, `resumeBrew`, `skipStep`, `confirmAlarm`, `remainingMs`, `dueAlarms`, `futureAlarms`, `parseBrewSession` | `src/brewing/brew-session.test.ts` | [0017](../tarefas/0017-modo-brassagem.md) |

Regras comuns:
- As funções lançam `RangeError` só como guarda. As telas validam antes e mostram o erro, sem depender da
  exceção.
- As contas usam os valores sem arredondar. O arredondamento acontece só na exibição.
- Onde o legado errava, o teste fixa o valor corrigido e cita o valor antigo (`docs/legado.md`).
