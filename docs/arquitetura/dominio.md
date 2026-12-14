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
  }
  class Hop {
    massKg number
    alphaPercent number
    minutes number
    form HopForm
  }
  class Wort {
    liters number
    gravity number
  }
  Quantity "1" *-- "1..*" Unit : QUANTITIES
  Limits "1" *-- "*" Range
  Hop ..> Wort : hopIbu
```

- **Grandeza** (`Quantity`, em `QUANTITIES`):
  - convertíveis: temperatura, massa, volume, pressão e cor;
  - de uma unidade só, fora do conversor: densidade, Brix, fator, porcentagem, tempo e carbonatação (vol).

  Cada grandeza tem uma unidade base, que é a unidade interna, e um mínimo.
- **Unidade:** conversão afim para a base, `base = (valor + offset) × factor`. Brix ↔ SG não é afim, por isso
  fica em `src/brewing/refractometer.ts` e não na tabela de unidades.
- **Faixa** (`Range`): limites de um campo, na unidade base. `validate` e `inRange` usam `LIMIT_TOLERANCE`.
- **Limites de cada calculadora:** `HYDROMETER_LIMITS`, `REFRACTOMETER_LIMITS`, `IBU_LIMITS` e
  `CARBONATION_LIMITS`. O volume de uma brassagem (`BATCH_VOLUME`, em `src/brewing/units.ts`) é comum ao IBU e à
  carbonatação.
- **Listas de opções** (`as const`, a primeira é o padrão):
  - `ABV_FORMULAS` (hall, simple);
  - `FG_FORMULAS` (novotny, terrill);
  - `OG_SOURCES` (brix, sg);
  - `HOP_FORMS` (pellet, whole);
  - `PRIMING_SUGARS` (sucrose, dextrose, dme, honey).
- **`Hop` e `Wort`:** um lúpulo (massa em kg, alfa em %, minutos, formato) e o mosto (litros, densidade). A
  Fase 2 deve agregá-los numa receita.

## Módulos de cálculo

| Arquivo | Funções principais | Valores de referência | Tarefa |
|---|---|---|---|
| `src/brewing/units.ts` | `convert`, `validate`, `inRange`, `unitsOf`, `baseSymbols` | `src/brewing/units.test.ts` | [0006](../tarefas/0006-conversor-de-unidades.md), e grandezas novas em 0010 e 0011 |
| `src/brewing/hydrometer.ts` | `correctHydrometerReading`, `needsCoolingWarning` | `src/brewing/hydrometer.test.ts` | [0007](../tarefas/0007-correcao-temperatura-densimetro.md) |
| `src/brewing/abv.ts` | `abvFromGravity`, `finalAboveOriginal` | `src/brewing/abv.test.ts` | [0009](../tarefas/0009-abv-densimetro.md) |
| `src/brewing/refractometer.ts` | `brixToGravity`, `gravityToBrix`, `correctBrix`, `ogBrixFor`, `estimateFinalGravity`, `finalBrixAboveOriginal` | `src/brewing/refractometer.test.ts` | [0010](../tarefas/0010-refratometro-wcf.md) |
| `src/brewing/ibu.ts` | `tinsethUtilization`, `hopIbu`, `totalIbu` | `src/brewing/ibu.test.ts` | [0011](../tarefas/0011-ibu.md) |
| `src/brewing/carbonation.ts` | `residualCo2`, `primingGrams`, `primingSugar`, `kegPressurePsi`, `kegPressure` | `src/brewing/carbonation.test.ts` | [0013](../tarefas/0013-carbonatacao.md) |

Regras comuns:
- As funções lançam `RangeError` só como guarda. As telas validam antes e mostram o erro, sem depender da
  exceção.
- As contas usam os valores sem arredondar. O arredondamento acontece só na exibição.
- Onde o legado errava, o teste fixa o valor corrigido e cita o valor antigo (`docs/legado.md`).
