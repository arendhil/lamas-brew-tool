// Carbonatação: açúcar de priming na garrafa e pressão de CO₂ no barril (tarefa 0013).
// O legado só tinha o wireframe (1.2.5); não há paridade. Fontes e conferências na tarefa 0013.
//
// CO₂ residual, em volumes, com T em °F (M. L. Hall, "Brew by the Numbers", Zymurgy, 1995, segundo o
// Brewer's Friend e B. Smith no BYO; o original não foi lido):
//   residual = 3,0378 − 0,050062·T + 0,00026555·T²
// T é a temperatura mais alta da cerveja depois do fim da fermentação.
//
// Priming: g = L × (alvo − residual) × fator, com o fator em g de açúcar por litro e por volume:
//   fator = 1,96 g de CO₂ por L e por volume × g de açúcar por g de CO₂ (massas molares).
// Com 1,96, a tabela de priming do BYO ("Carbonation Priming Chart") bate para sacarose, glicose anidra e
// glicose monoidratada, e a glicose anidra dá ≈ 4,01, o fator de B. Smith ("Calculating Sugar Additions
// for Carbonation", BYO). DME (65 % do açúcar de milho) e mel (110,5 % do peso) vêm do mesmo artigo e
// são estimativas.
//
// Pressão no barril, em psi manométrico ao nível do mar, com T em °F e V em volumes (ajuste das tabelas
// publicadas, de autoria não identificada; bate com a tabela de pressão do BYO a 0,05 psi entre 32 e
// 56 °F e entre 1,8 e 4,0 vol, e só nessa faixa foi conferido):
//   P = −16,6999 − 0,0101059·T + 0,00116512·T² + 0,173354·T·V + 4,24267·V − 0,0684226·V²
import { BATCH_VOLUME, convert, type Range } from "./units";

/** Massa de CO₂ em 1 volume, em g/L (a que reproduz a tabela de priming do BYO). */
export const CO2_G_PER_L_PER_VOLUME = 1.96;

const CO2_MOLAR_MASS = 44.0095;

/** Gramas de açúcar por grama de CO₂ produzido (estequiometria da fermentação). */
export const GRAMS_SUGAR_PER_GRAM_CO2 = {
  sucrose: 342.2965 / (4 * CO2_MOLAR_MASS),
  glucoseAnhydrous: 180.156 / (2 * CO2_MOLAR_MASS),
  glucoseMonohydrate: 198.171 / (2 * CO2_MOLAR_MASS),
} as const;

/** Fator da glicose anidra, em g/L por volume (≈ 4,01, o de B. Smith). */
export const GLUCOSE_ANHYDROUS_FACTOR =
  CO2_G_PER_L_PER_VOLUME * GRAMS_SUGAR_PER_GRAM_CO2.glucoseAnhydrous;

/** Opções da tela; a primeira é o padrão. A dextrose de loja cervejeira é monoidratada. */
export const PRIMING_SUGARS = ["sucrose", "dextrose", "dme", "honey"] as const;
export type PrimingSugar = (typeof PRIMING_SUGARS)[number];

/** Fator de cada açúcar, em g por litro e por volume de CO₂. */
export const PRIMING_FACTOR: Readonly<Record<PrimingSugar, number>> = {
  sucrose: CO2_G_PER_L_PER_VOLUME * GRAMS_SUGAR_PER_GRAM_CO2.sucrose,
  dextrose:
    CO2_G_PER_L_PER_VOLUME * GRAMS_SUGAR_PER_GRAM_CO2.glucoseMonohydrate,
  dme: GLUCOSE_ANHYDROUS_FACTOR / 0.65,
  honey: GLUCOSE_ANHYDROUS_FACTOR * 1.105,
};

/** Açúcares cujo fator é estimativa (a tela avisa). */
export const ESTIMATED_SUGARS: readonly PrimingSugar[] = ["dme", "honey"];

/** Limites dos campos, nas unidades base (vol, °C, L). */
export const CARBONATION_LIMITS: {
  readonly bottleTarget: Range;
  readonly kegTarget: Range;
  readonly primingTemperature: Range;
  readonly kegTemperature: Range;
  readonly volume: Range;
} = {
  bottleTarget: { min: 1, max: 5 },
  kegTarget: { min: 1.8, max: 4 },
  primingTemperature: { min: 0, max: 34 },
  // 32–56 °F, a faixa em que o ajuste de pressão foi conferido.
  kegTemperature: { min: 0, max: (56 - 32) * (5 / 9) },
  volume: BATCH_VOLUME,
};

/** Acima deste alvo, a garrafa comum pode não aguentar (aviso na tela). */
export const BOTTLE_SAFE_VOLUMES = 3;

/** Acima desta pressão, a tela pede para conferir barril, regulador e conexões. */
export const KEG_PRESSURE_WARNING_PSI = 30;

function guard(...values: number[]): void {
  if (!values.every(Number.isFinite)) {
    throw new RangeError("Valores não finitos na carbonatação");
  }
}

function fahrenheit(celsius: number): number {
  return convert("temperature", celsius, "C", "F");
}

/** CO₂ que já está dissolvido, em volumes, na temperatura mais alta depois da fermentação. */
export function residualCo2(tempC: number): number {
  guard(tempC);
  const t = fahrenheit(tempC);
  return 3.0378 - 0.050062 * t + 0.00026555 * t ** 2;
}

/**
 * Gramas de açúcar com um fator qualquer (g/L por volume). Pode dar negativo quando o alvo fica abaixo do
 * residual; a tela mostra 0 e avisa. Lança `RangeError` com litros ≤ 0 ou valor não finito (guarda).
 */
export function primingGrams(
  liters: number,
  tempC: number,
  targetVolumes: number,
  factor: number,
): number {
  guard(liters, tempC, targetVolumes, factor);
  if (liters <= 0) throw new RangeError("Volume deve ser maior que 0");
  return liters * (targetVolumes - residualCo2(tempC)) * factor;
}

export type PrimingInput = {
  readonly liters: number;
  readonly tempC: number;
  readonly targetVolumes: number;
  readonly sugar: PrimingSugar;
};

/** Gramas do açúcar escolhido (sem arredondar; pode dar negativo). */
export function primingSugar(input: PrimingInput): number {
  const { liters, tempC, targetVolumes, sugar } = input;
  return primingGrams(liters, tempC, targetVolumes, PRIMING_FACTOR[sugar]);
}

/** Pressão no barril em psi manométrico, ao nível do mar (pode dar negativo). */
export function kegPressurePsi(tempC: number, targetVolumes: number): number {
  guard(tempC, targetVolumes);
  const t = fahrenheit(tempC);
  const v = targetVolumes;
  return (
    -16.6999 -
    0.0101059 * t +
    0.00116512 * t ** 2 +
    0.173354 * t * v +
    4.24267 * v -
    0.0684226 * v ** 2
  );
}

/** Pressão no barril em bar manométrico, ao nível do mar (pode dar negativo). */
export function kegPressure(tempC: number, targetVolumes: number): number {
  return convert(
    "pressure",
    kegPressurePsi(tempC, targetVolumes),
    "psi",
    "bar",
  );
}
