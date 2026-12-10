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
} as const satisfies Readonly<Record<string, QuantityDef>>;

export type Quantity = keyof typeof QUANTITIES;
export type UnitOf<Q extends Quantity> = keyof (typeof QUANTITIES)[Q]["units"] &
  string;

/** Maior módulo aceito na entrada (mantém a formatação longe da notação exponencial). */
export const MAX_ABS_INPUT = 1_000_000_000;

/** Tolerância para comparar com o mínimo (ex.: −459,67 °F = −273,15 °C com erro de arredondamento). */
const MIN_TOLERANCE = 1e-9;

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

export type Validation = "ok" | "belowMin" | "tooLarge";

/** Único lugar da regra de limites: mínimo da grandeza e módulo máximo da entrada. */
export function validate<Q extends Quantity>(
  quantity: Q,
  value: number,
  unit: UnitOf<Q>,
): Validation {
  if (!Number.isFinite(value) || Math.abs(value) > MAX_ABS_INPUT) {
    return "tooLarge";
  }
  const base = toBase(quantity, value, unit);
  if (base < QUANTITIES[quantity].minBase - MIN_TOLERANCE) return "belowMin";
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
