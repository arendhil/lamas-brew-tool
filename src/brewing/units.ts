// Tabela de unidades: cada unidade é um dado afim em relação à unidade base da grandeza.
//   base = (valor + offset) × factor      valor = base / factor − offset
// Ida e volta usam a mesma constante, então fecham por construção.
// Constantes exatas das definições (tarefa 0006; o legado usava aproximações, ver docs/legado.md).

type UnitDef = {
  readonly symbol: string;
  readonly factor: number;
  readonly offset?: number;
};

type QuantityDef = {
  readonly base: string;
  /** Menor valor aceito, na unidade base. */
  readonly minBase: number;
  readonly units: Readonly<Record<string, UnitDef>>;
};

const POUND_KG = 0.45359237;
const STANDARD_GRAVITY = 9.80665; // m/s²
const INCH_M = 0.0254;
const PASCALS_PER_BAR = 100_000;

export const QUANTITIES = {
  temperature: {
    base: "C",
    minBase: -273.15,
    units: {
      C: { symbol: "°C", factor: 1 },
      F: { symbol: "°F", factor: 5 / 9, offset: -32 },
    },
  },
  mass: {
    base: "kg",
    minBase: 0,
    units: {
      kg: { symbol: "kg", factor: 1 },
      g: { symbol: "g", factor: 0.001 },
      lb: { symbol: "lb", factor: POUND_KG },
      oz: { symbol: "oz", factor: POUND_KG / 16 },
    },
  },
  volume: {
    base: "L",
    minBase: 0,
    units: {
      L: { symbol: "L", factor: 1 },
      mL: { symbol: "mL", factor: 0.001 },
      gal: { symbol: "gal (EUA)", factor: 3.785411784 },
    },
  },
  pressure: {
    base: "bar",
    minBase: 0,
    units: {
      bar: { symbol: "bar", factor: 1 },
      psi: {
        symbol: "psi",
        factor: (POUND_KG * STANDARD_GRAVITY) / INCH_M ** 2 / PASCALS_PER_BAR,
      },
      kgfcm2: {
        symbol: "kgf/cm²",
        factor: (STANDARD_GRAVITY * 10_000) / PASCALS_PER_BAR,
      },
    },
  },
  color: {
    base: "EBC",
    minBase: 0,
    units: {
      EBC: { symbol: "EBC", factor: 1 },
      SRM: { symbol: "SRM", factor: 1.97 },
    },
  },
  gravity: {
    base: "SG",
    minBase: 0,
    units: {
      SG: { symbol: "SG", factor: 1 },
    },
  },
  // Leitura do refratômetro (tarefa 0010). Brix ↔ SG não é afim: a conversão fica em refractometer.ts.
  brix: {
    base: "Bx",
    minBase: 0,
    units: {
      Bx: { symbol: "°Bx", factor: 1 },
    },
  },
  // Fator adimensional, ex.: o WCF do refratômetro (tarefa 0010).
  factor: {
    base: "x",
    minBase: 0,
    units: {
      x: { symbol: "×", factor: 1 },
    },
  },
  // Porcentagem, ex.: o alfa-ácido do lúpulo (tarefa 0011).
  percent: {
    base: "pct",
    minBase: 0,
    units: {
      pct: { symbol: "%", factor: 1 },
    },
  },
  // Carbonatação em volumes de CO₂ (tarefa 0013).
  co2: {
    base: "vol",
    minBase: 0,
    units: {
      vol: { symbol: "vol", factor: 1 },
    },
  },
  // Taxa de inoculação em milhões de células por mL e por °P (tarefa 0014).
  pitchRate: {
    base: "MmLP",
    minBase: 0,
    units: {
      MmLP: { symbol: "mi/mL/°P", factor: 1 },
    },
  },
  // Contagem de células de fermento, em bilhões (tarefa 0014).
  cells: {
    base: "bn",
    minBase: 0,
    units: {
      bn: { symbol: "bi", factor: 1 },
    },
  },
  // Duração, ex.: o tempo de fervura (tarefa 0011). Unidade base em minutos.
  time: {
    base: "min",
    minBase: 0,
    units: {
      min: { symbol: "min", factor: 1 },
    },
  },
} as const satisfies Readonly<Record<string, QuantityDef>>;

export type Quantity = keyof typeof QUANTITIES;
export type UnitOf<Q extends Quantity> = keyof (typeof QUANTITIES)[Q]["units"] &
  string;

/** Maior módulo aceito na entrada (mantém a formatação longe da notação exponencial). */
export const MAX_ABS_INPUT = 1_000_000_000;

/**
 * Tolerância para comparar com os limites (ex.: −459,67 °F = −273,15 °C e 212 °F = 100 °C, com erro de
 * arredondamento binário; parecer do paranoico, tarefa 0007).
 */
export const LIMIT_TOLERANCE = 1e-9;

/** Faixa aceita, na unidade base da grandeza. */
export type Range = { readonly min: number; readonly max: number };

/** Volume de uma brassagem, em L: o mesmo limite em todas as calculadoras (tarefa 0013). */
export const BATCH_VOLUME: Range = { min: 0.1, max: 10_000 };

/** OG do mosto, em SG: acima de 1,000 para o °P ser positivo (tarefa 0014). */
export const WORT_GRAVITY: Range = { min: 1.001, max: 1.2 };

/** Verdadeiro se `base` está na faixa, com a tolerância de arredondamento nos dois lados. */
export function inRange(base: number, range: Range): boolean {
  return (
    base >= range.min - LIMIT_TOLERANCE && base <= range.max + LIMIT_TOLERANCE
  );
}

export const QUANTITY_IDS = Object.keys(QUANTITIES) as Quantity[];

export function unitsOf<Q extends Quantity>(quantity: Q): UnitOf<Q>[] {
  return Object.keys(QUANTITIES[quantity].units) as UnitOf<Q>[];
}

function unitDef<Q extends Quantity>(quantity: Q, unit: UnitOf<Q>): UnitDef {
  const units: Readonly<Record<string, UnitDef>> = QUANTITIES[quantity].units;
  const def = units[unit];
  if (!def) throw new Error(`Unidade desconhecida: ${quantity}.${unit}`);
  return def;
}

export function unitSymbol<Q extends Quantity>(
  quantity: Q,
  unit: UnitOf<Q>,
): string {
  return unitDef(quantity, unit).symbol;
}

function toBase<Q extends Quantity>(
  quantity: Q,
  value: number,
  unit: UnitOf<Q>,
): number {
  const { factor, offset = 0 } = unitDef(quantity, unit);
  return (value + offset) * factor;
}

function fromBase<Q extends Quantity>(
  quantity: Q,
  base: number,
  unit: UnitOf<Q>,
): number {
  const { factor, offset = 0 } = unitDef(quantity, unit);
  return base / factor - offset;
}

export function convert<Q extends Quantity>(
  quantity: Q,
  value: number,
  from: UnitOf<Q>,
  to: UnitOf<Q>,
): number {
  if (from === to) return value;
  return fromBase(quantity, toBase(quantity, value, from), to);
}

export function baseUnit<Q extends Quantity>(quantity: Q): UnitOf<Q> {
  return QUANTITIES[quantity].base as UnitOf<Q>;
}

export type Validation = "ok" | "belowMin" | "aboveMax" | "tooLarge";

/**
 * Único lugar da regra de limites. Ordem: número não finito ou grande demais → faixa.
 * Sem `range`, vale só o mínimo da grandeza (`minBase`). Com `range` (na unidade base), valem os dois lados.
 */
export function validate<Q extends Quantity>(
  quantity: Q,
  value: number,
  unit: UnitOf<Q>,
  range?: Range,
): Validation {
  if (!Number.isFinite(value) || Math.abs(value) > MAX_ABS_INPUT) {
    return "tooLarge";
  }
  const base = toBase(quantity, value, unit);
  const min = range?.min ?? QUANTITIES[quantity].minBase;
  if (base < min - LIMIT_TOLERANCE) return "belowMin";
  if (range && base > range.max + LIMIT_TOLERANCE) return "aboveMax";
  return "ok";
}

/** Símbolo da unidade base de cada grandeza. */
export function baseSymbols(): Record<Quantity, string> {
  const entries = QUANTITY_IDS.map((quantity) => {
    const def: QuantityDef = QUANTITIES[quantity];
    const base = def.units[def.base];
    if (!base) throw new Error(`Base desconhecida: ${quantity}`);
    return [quantity, base.symbol] as const;
  });
  return Object.fromEntries(entries) as Record<Quantity, string>;
}
