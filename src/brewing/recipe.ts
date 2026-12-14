// Receita: modelo, validação, leitura do JSON salvo e estimativas (tarefa 0015).
//
// A receita é um documento: o banco guarda o JSON inteiro, com a versão do formato. Este módulo é a única
// fonte das regras (faixas, tamanhos de texto, momento das adições); `validateRecipe` e `parseRecipe` usam
// a mesma leitura campo a campo.
//
// Estimativas:
// - OG: pontos = Σ(kg × % de extrato/100 × potencial da sacarose × eficiência) / L, com a eficiência só nos
//   maltes de mostura (extratos e açúcares dissolvem inteiros). Potencial da sacarose = 46,21 PPG
//   (J. Palmer, "How to Brew", tabela de rendimento dos fermentáveis), convertido de pontos·gal/lb para
//   pontos·L/kg. A umidade e a moagem não são descontadas do "% de extrato" das fichas: a eficiência,
//   medida pelo próprio cervejeiro, absorve as duas (convenção do mesmo livro, cap. 12).
// - FG: pontos da OG × (1 − atenuação aparente).
// - ABV: `abvFromGravity` (Hall). IBU: `totalIbu` (Tinseth) só com os lúpulos de fervura, usando a OG como
//   densidade do mosto (Tinseth usa a densidade da fervura, um pouco menor); whirlpool e dry hop dão 0.
// - Cor: Morey, SRM = 1,4922 × MCU^0,6859, MCU = Σ(lb × °L) / gal, com °L ≈ SRM = EBC / 1,97.
// - BU:GU = IBU / pontos da OG.
import { abvFromGravity } from "./abv";
import { HOP_FORMS, IBU_LIMITS, totalIbu, type HopForm } from "./ibu";
import {
  BATCH_VOLUME,
  QUANTITIES,
  WORT_GRAVITY,
  inRange,
  type Range,
} from "./units";

export const RECIPE_FORMAT_VERSION = 1;

const POUND_KG = 0.45359237;
const GALLON_L = 3.785411784;
/** 1 PPG (pontos por libra por galão americano) em pontos por kg por litro. */
export const PPG_TO_POINTS_L_PER_KG = GALLON_L / POUND_KG;
/** Potencial da sacarose (100 % de extrato), em PPG. */
export const SUCROSE_PPG = 46.21;
const SUCROSE_POINTS_L_PER_KG = SUCROSE_PPG * PPG_TO_POINTS_L_PER_KG;
const EBC_PER_SRM = QUANTITIES.color.units.SRM.factor;

export const FERMENTABLE_KINDS = [
  "mash",
  "dryExtract",
  "liquidExtract",
  "sugar",
] as const;
export type FermentableKind = (typeof FERMENTABLE_KINDS)[number];

/** % de extrato sugerido por tipo ("How to Brew": 37, 44, 36 e 46 PPG sobre os 46,21 da sacarose). */
export const SUGGESTED_EXTRACT_PCT: Readonly<Record<FermentableKind, number>> =
  {
    mash: 80,
    dryExtract: 95,
    liquidExtract: 78,
    sugar: 100,
  };

export const ADDITION_STAGES = [
  "mash",
  "boil",
  "whirlpool",
  "fermentation",
  "packaging",
] as const;
export type AdditionStage = (typeof ADDITION_STAGES)[number];

/**
 * Momento de uma adição. `minute` existe só na fervura (minutos antes do fim, até o tempo de fervura);
 * `day` existe só na fermentação (dia da fermentação, ex.: dry hop).
 */
export type Timing = {
  readonly stage: AdditionStage;
  readonly minute?: number;
  readonly day?: number;
};

export type Fermentable = {
  readonly name: string;
  readonly kind: FermentableKind;
  readonly massKg: number;
  readonly colorEbc: number;
  readonly extractPct: number;
};

export type RecipeHop = {
  readonly name: string;
  readonly massKg: number;
  readonly alphaPct: number;
  readonly form: HopForm;
  readonly timing: Timing;
};

export type OtherIngredient = {
  readonly name: string;
  /** Quantidade com unidade em texto livre ("5 g", "1 pastilha"). */
  readonly amount: string;
  readonly timing: Timing;
};

export type MashStep = {
  readonly name: string;
  readonly tempC: number;
  readonly minutes: number;
};

export type RecipeYeast = {
  readonly name: string;
  readonly attenuationPct: number;
};

export type Recipe = {
  readonly formatVersion: typeof RECIPE_FORMAT_VERSION;
  readonly name: string;
  readonly style: string;
  readonly batchLiters: number;
  readonly efficiencyPct: number;
  readonly boilMinutes: number;
  readonly notes: string;
  readonly fermentables: readonly Fermentable[];
  readonly hops: readonly RecipeHop[];
  readonly yeast: RecipeYeast;
  readonly others: readonly OtherIngredient[];
  readonly mashSteps: readonly MashStep[];
};

/** Limites da receita, nas unidades base (L, kg, %, EBC, °C, min, dias) e em caracteres. */
export const RECIPE_LIMITS: {
  readonly text: {
    readonly name: number;
    readonly style: number;
    readonly ingredientName: number;
    readonly amount: number;
    readonly notes: number;
  };
  readonly batchLiters: Range;
  readonly efficiencyPct: Range;
  readonly boilMinutes: Range;
  readonly attenuationPct: Range;
  readonly fermentableMassKg: Range;
  readonly colorEbc: Range;
  readonly extractPct: Range;
  readonly hopMassKg: Range;
  readonly alphaPct: Range;
  readonly mashTempC: Range;
  readonly mashMinutes: Range;
  readonly day: Range;
  readonly maxFermentables: number;
  readonly maxHops: number;
  readonly maxOthers: number;
  readonly maxMashSteps: number;
} = {
  text: { name: 100, style: 60, ingredientName: 100, amount: 40, notes: 5000 },
  batchLiters: BATCH_VOLUME,
  efficiencyPct: { min: 1, max: 100 },
  boilMinutes: IBU_LIMITS.minutes,
  attenuationPct: { min: 0, max: 100 },
  fermentableMassKg: { min: 0, max: 1000 },
  colorEbc: { min: 0, max: 3000 },
  extractPct: { min: 0, max: 100 },
  hopMassKg: IBU_LIMITS.mass,
  alphaPct: IBU_LIMITS.alpha,
  mashTempC: { min: 0, max: 100 },
  mashMinutes: { min: 0, max: 600 },
  day: { min: 0, max: 60 },
  maxFermentables: 20,
  maxHops: IBU_LIMITS.maxHops,
  maxOthers: 20,
  maxMashSteps: 10,
};

/** Receita nova, com os valores iniciais do editor. Sem nome, ainda não é válida. */
export function newRecipe(): Recipe {
  return {
    formatVersion: RECIPE_FORMAT_VERSION,
    name: "",
    style: "",
    batchLiters: 20,
    efficiencyPct: 75,
    boilMinutes: 60,
    notes: "",
    fermentables: [],
    hops: [],
    yeast: { name: "", attenuationPct: 75 },
    others: [],
    mashSteps: [],
  };
}

// ---------------------------------------------------------------------------------------------------
// Leitura campo a campo. Cada valor inválido volta ao padrão e o caminho entra em `fixes`.

export type ParsedRecipe =
  | {
      readonly status: "ok";
      readonly recipe: Recipe;
      /** Caminhos dos campos corrigidos na leitura (ex.: "hops.2.timing.minute"). */
      readonly fixes: readonly string[];
    }
  | { readonly status: "newer"; readonly version: number }
  | { readonly status: "damaged" };

type Fields = Readonly<Record<string, unknown>>;

function isObject(value: unknown): value is Fields {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

class Reader {
  readonly fixes: string[] = [];

  fix(path: string): void {
    this.fixes.push(path);
  }

  number(
    obj: Fields,
    key: string,
    range: Range,
    fallback: number,
    path: string,
  ): number {
    const value = obj[key];
    if (
      typeof value === "number" &&
      Number.isFinite(value) &&
      inRange(value, range)
    ) {
      return value;
    }
    this.fix(path);
    return fallback;
  }

  text(obj: Fields, key: string, max: number, path: string): string {
    const value = obj[key];
    if (typeof value !== "string") {
      this.fix(path);
      return "";
    }
    if (value.length > max) {
      this.fix(path);
      return value.slice(0, max);
    }
    return value;
  }

  choice<T extends string>(
    obj: Fields,
    key: string,
    options: readonly T[],
    fallback: T,
    path: string,
  ): T {
    const value = obj[key];
    if (
      typeof value === "string" &&
      (options as readonly string[]).includes(value)
    ) {
      return value as T;
    }
    this.fix(path);
    return fallback;
  }

  list<T>(
    obj: Fields,
    key: string,
    max: number,
    path: string,
    item: (fields: Fields, itemPath: string) => T,
  ): T[] {
    const value = obj[key];
    if (!Array.isArray(value)) {
      this.fix(path);
      return [];
    }
    if (value.length > max) this.fix(path);
    const result: T[] = [];
    value.slice(0, max).forEach((entry: unknown, index) => {
      const itemPath = `${path}.${index}`;
      if (isObject(entry)) {
        result.push(item(entry, itemPath));
      } else {
        this.fix(itemPath);
      }
    });
    return result;
  }

  timing(value: unknown, boilMinutes: number, path: string): Timing {
    if (!isObject(value)) {
      this.fix(path);
      return { stage: "boil", minute: 0 };
    }
    const stage = this.choice(
      value,
      "stage",
      ADDITION_STAGES,
      "boil",
      `${path}.stage`,
    );
    if (stage === "boil") {
      const raw = value.minute;
      if (
        typeof raw === "number" &&
        Number.isFinite(raw) &&
        raw > boilMinutes &&
        raw <= RECIPE_LIMITS.boilMinutes.max
      ) {
        // Minuto além da fervura: limita ao tempo de fervura (parecer do paranoico, item 5).
        this.fix(`${path}.minute`);
        return { stage, minute: boilMinutes };
      }
      const minute = this.number(
        value,
        "minute",
        { min: 0, max: boilMinutes },
        0,
        `${path}.minute`,
      );
      if (value.day !== undefined) this.fix(`${path}.day`);
      return { stage, minute };
    }
    if (stage === "fermentation") {
      const day = this.number(
        value,
        "day",
        RECIPE_LIMITS.day,
        0,
        `${path}.day`,
      );
      if (value.minute !== undefined) this.fix(`${path}.minute`);
      return { stage, day };
    }
    if (value.minute !== undefined) this.fix(`${path}.minute`);
    if (value.day !== undefined) this.fix(`${path}.day`);
    return { stage };
  }
}

function readRecipe(obj: Fields, reader: Reader): Recipe | undefined {
  const L = RECIPE_LIMITS;
  const name = obj.name;
  // Sem nome legível a receita é tratada como danificada: o nome não tem padrão razoável.
  if (typeof name !== "string" || name.trim() === "") return undefined;
  const boilMinutes = reader.number(
    obj,
    "boilMinutes",
    L.boilMinutes,
    60,
    "boilMinutes",
  );
  const yeastFields = isObject(obj.yeast) ? obj.yeast : undefined;
  if (yeastFields === undefined) reader.fix("yeast");
  const yeast: RecipeYeast = {
    name: yeastFields
      ? reader.text(yeastFields, "name", L.text.ingredientName, "yeast.name")
      : "",
    attenuationPct: yeastFields
      ? reader.number(
          yeastFields,
          "attenuationPct",
          L.attenuationPct,
          75,
          "yeast.attenuationPct",
        )
      : 75,
  };
  return {
    formatVersion: RECIPE_FORMAT_VERSION,
    name: reader.text(obj, "name", L.text.name, "name"),
    style: reader.text(obj, "style", L.text.style, "style"),
    batchLiters: reader.number(
      obj,
      "batchLiters",
      L.batchLiters,
      20,
      "batchLiters",
    ),
    efficiencyPct: reader.number(
      obj,
      "efficiencyPct",
      L.efficiencyPct,
      75,
      "efficiencyPct",
    ),
    boilMinutes,
    notes: reader.text(obj, "notes", L.text.notes, "notes"),
    fermentables: reader.list(
      obj,
      "fermentables",
      L.maxFermentables,
      "fermentables",
      (f, p) => {
        const kind = reader.choice(
          f,
          "kind",
          FERMENTABLE_KINDS,
          "mash",
          `${p}.kind`,
        );
        return {
          name: reader.text(f, "name", L.text.ingredientName, `${p}.name`),
          kind,
          massKg: reader.number(
            f,
            "massKg",
            L.fermentableMassKg,
            0,
            `${p}.massKg`,
          ),
          colorEbc: reader.number(
            f,
            "colorEbc",
            L.colorEbc,
            0,
            `${p}.colorEbc`,
          ),
          extractPct: reader.number(
            f,
            "extractPct",
            L.extractPct,
            SUGGESTED_EXTRACT_PCT[kind],
            `${p}.extractPct`,
          ),
        };
      },
    ),
    hops: reader.list(obj, "hops", L.maxHops, "hops", (h, p) => ({
      name: reader.text(h, "name", L.text.ingredientName, `${p}.name`),
      massKg: reader.number(h, "massKg", L.hopMassKg, 0, `${p}.massKg`),
      alphaPct: reader.number(h, "alphaPct", L.alphaPct, 0, `${p}.alphaPct`),
      form: reader.choice(h, "form", HOP_FORMS, "pellet", `${p}.form`),
      timing: reader.timing(h.timing, boilMinutes, `${p}.timing`),
    })),
    yeast,
    others: reader.list(obj, "others", L.maxOthers, "others", (o, p) => ({
      name: reader.text(o, "name", L.text.ingredientName, `${p}.name`),
      amount: reader.text(o, "amount", L.text.amount, `${p}.amount`),
      timing: reader.timing(o.timing, boilMinutes, `${p}.timing`),
    })),
    mashSteps: reader.list(
      obj,
      "mashSteps",
      L.maxMashSteps,
      "mashSteps",
      (s, p) => ({
        name: reader.text(s, "name", L.text.ingredientName, `${p}.name`),
        tempC: reader.number(s, "tempC", L.mashTempC, 67, `${p}.tempC`),
        minutes: reader.number(s, "minutes", L.mashMinutes, 60, `${p}.minutes`),
      }),
    ),
  };
}

/** Lê uma receita de um valor qualquer (já desserializado). */
export function parseRecipeValue(value: unknown): ParsedRecipe {
  if (!isObject(value)) return { status: "damaged" };
  const version = value.formatVersion;
  if (
    typeof version !== "number" ||
    !Number.isInteger(version) ||
    version < 1
  ) {
    return { status: "damaged" };
  }
  if (version > RECIPE_FORMAT_VERSION) return { status: "newer", version };
  const reader = new Reader();
  const recipe = readRecipe(value, reader);
  if (recipe === undefined) return { status: "damaged" };
  return { status: "ok", recipe, fixes: reader.fixes };
}

/** Lê o JSON salvo no banco. JSON quebrado ou fora do formato → "damaged"; versão futura → "newer". */
export function parseRecipe(json: string): ParsedRecipe {
  let value: unknown;
  try {
    value = JSON.parse(json);
  } catch {
    return { status: "damaged" };
  }
  return parseRecipeValue(value);
}

/** Só uma receita lida sem problema de versão ou de estrutura pode ser editada ou duplicada. */
export function canEdit(parsed: ParsedRecipe): boolean {
  return parsed.status === "ok";
}

/** Campos inválidos (caminhos). Lista vazia = receita válida, pronta para ser gravada. */
export function validateRecipe(recipe: Recipe): string[] {
  // Ida e volta pelo JSON: o que se valida é exatamente o que vai para o banco (NaN vira null, etc.).
  const parsed = parseRecipeValue(JSON.parse(JSON.stringify(recipe)));
  if (parsed.status === "ok") return [...parsed.fixes];
  return parsed.status === "damaged" ? ["name"] : ["formatVersion"];
}

/** Cópia independente, com `suffix` no nome (ex.: " (cópia)"), sem passar do limite do nome. */
export function copyRecipe(recipe: Recipe, suffix: string): Recipe {
  const copy = JSON.parse(JSON.stringify(recipe)) as Recipe;
  const max = RECIPE_LIMITS.text.name;
  const base = recipe.name.slice(0, Math.max(0, max - suffix.length));
  return { ...copy, name: (base + suffix).slice(0, max) };
}

/** Tolerância relativa de `sameRecipe`: absorve só o arredondamento da exibição em outra unidade. */
const SAME_NUMBER_TOLERANCE = 1e-6;

function sameValue(a: unknown, b: unknown): boolean {
  if (typeof a === "number" && typeof b === "number") {
    if (a === b) return true;
    const scale = Math.max(Math.abs(a), Math.abs(b));
    return Math.abs(a - b) <= SAME_NUMBER_TOLERANCE * scale;
  }
  if (Array.isArray(a) || Array.isArray(b)) {
    return (
      Array.isArray(a) &&
      Array.isArray(b) &&
      a.length === b.length &&
      a.every((item, index) => sameValue(item, b[index]))
    );
  }
  if (
    typeof a === "object" &&
    a !== null &&
    typeof b === "object" &&
    b !== null
  ) {
    const fa = a as Fields;
    const fb = b as Fields;
    const keys = new Set([...Object.keys(fa), ...Object.keys(fb)]);
    return [...keys].every((key) => sameValue(fa[key], fb[key]));
  }
  return a === b;
}

/**
 * As duas receitas são iguais para quem edita (tarefa 0016): textos e listas iguais e números iguais até
 * a tolerância relativa de 1e-6. Usado para saber se há mudanças não salvas.
 */
export function sameRecipe(a: Recipe, b: Recipe): boolean {
  return sameValue(a, b);
}

// ---------------------------------------------------------------------------------------------------
// Estimativas

export type RecipeEstimates = {
  readonly og: number | undefined;
  readonly fg: number | undefined;
  readonly abv: number | undefined;
  readonly ibu: number | undefined;
  readonly colorSrm: number | undefined;
  readonly colorEbc: number | undefined;
  readonly buGu: number | undefined;
};

function fermentableOk(f: Fermentable): boolean {
  const L = RECIPE_LIMITS;
  return (
    inRange(f.massKg, L.fermentableMassKg) &&
    inRange(f.colorEbc, L.colorEbc) &&
    inRange(f.extractPct, L.extractPct) &&
    (FERMENTABLE_KINDS as readonly string[]).includes(f.kind)
  );
}

/** Pontos de densidade da OG ((OG − 1) × 1000), ou undefined sem dados válidos. */
function ogPoints(recipe: Recipe): number | undefined {
  const { batchLiters, efficiencyPct, fermentables } = recipe;
  if (
    fermentables.length === 0 ||
    !inRange(batchLiters, RECIPE_LIMITS.batchLiters) ||
    !inRange(efficiencyPct, RECIPE_LIMITS.efficiencyPct) ||
    !fermentables.every(fermentableOk)
  ) {
    return undefined;
  }
  const total = fermentables.reduce((sum, f) => {
    const efficiency = f.kind === "mash" ? efficiencyPct / 100 : 1;
    return (
      sum +
      f.massKg * (f.extractPct / 100) * SUCROSE_POINTS_L_PER_KG * efficiency
    );
  }, 0);
  const points = total / batchLiters;
  return inRange(1 + points / 1000, WORT_GRAVITY) ? points : undefined;
}

function colorSrmOf(recipe: Recipe): number | undefined {
  const { batchLiters, fermentables } = recipe;
  if (
    fermentables.length === 0 ||
    !inRange(batchLiters, RECIPE_LIMITS.batchLiters) ||
    !fermentables.every(fermentableOk)
  ) {
    return undefined;
  }
  const gallons = batchLiters / GALLON_L;
  const mcu =
    fermentables.reduce(
      (sum, f) => sum + (f.massKg / POUND_KG) * (f.colorEbc / EBC_PER_SRM),
      0,
    ) / gallons;
  return 1.4922 * mcu ** 0.6859;
}

function attempt(compute: () => number): number | undefined {
  try {
    const value = compute();
    return Number.isFinite(value) ? value : undefined;
  } catch {
    return undefined;
  }
}

/** Estimativas da receita. Cada valor é undefined quando faltam dados ou o cálculo não é possível. */
export function estimateRecipe(recipe: Recipe): RecipeEstimates {
  const points = ogPoints(recipe);
  const og = points === undefined ? undefined : 1 + points / 1000;
  const attenuation = recipe.yeast.attenuationPct;
  const fg =
    points === undefined || !inRange(attenuation, RECIPE_LIMITS.attenuationPct)
      ? undefined
      : 1 + (points * (1 - attenuation / 100)) / 1000;
  const abv =
    og === undefined || fg === undefined
      ? undefined
      : attempt(() => abvFromGravity(og, fg, "hall"));
  const boilHops = recipe.hops.filter((hop) => hop.timing.stage === "boil");
  const ibu =
    og === undefined
      ? undefined
      : attempt(() =>
          totalIbu(
            boilHops.map((hop) => ({
              massKg: hop.massKg,
              alphaPercent: hop.alphaPct,
              minutes: hop.timing.minute ?? Number.NaN,
              form: hop.form,
            })),
            { liters: recipe.batchLiters, gravity: og },
          ),
        );
  const colorSrm = colorSrmOf(recipe);
  const buGu =
    ibu === undefined || points === undefined || points <= 0
      ? undefined
      : ibu / points;
  return {
    og,
    fg,
    abv,
    ibu,
    colorSrm,
    colorEbc: colorSrm === undefined ? undefined : colorSrm * EBC_PER_SRM,
    buGu,
  };
}
