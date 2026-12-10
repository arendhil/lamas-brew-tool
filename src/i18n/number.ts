// Leitura e escrita de números digitados pelo usuário (separador decimal do idioma).
// Regras da tarefa 0006: vírgula ou ponto são sempre separador decimal; não há separador de milhar.

export type ParsedNumber =
  | { readonly status: "empty" }
  | { readonly status: "invalid" }
  | { readonly status: "ok"; readonly value: number };

// Sinal opcional; dígitos com separador e casas opcionais ("5," no meio da digitação), ou ",5".
const DECIMAL = /^[+-]?(\d+([.,]\d*)?|[.,]\d+)$/;
const MAX_DIGITS = 15;

/**
 * Lê um número digitado. Nunca devolve um número "parecido": o que não casa com a regra é inválido.
 * Vazio, "-" e "+" sozinhos contam como vazio (o usuário está começando a digitar).
 */
export function parseDecimal(text: string): ParsedNumber {
  const trimmed = text.trim();
  if (trimmed === "" || trimmed === "-" || trimmed === "+") {
    return { status: "empty" };
  }
  if (!DECIMAL.test(trimmed)) return { status: "invalid" };
  if (trimmed.replace(/\D/g, "").length > MAX_DIGITS) {
    return { status: "invalid" };
  }
  return { status: "ok", value: Number(trimmed.replace(",", ".")) };
}

const SMALL_SIGNIFICANT_DIGITS = 3;
const MAX_DECIMALS = 6;

/**
 * Formata com vírgula decimal. Valores pequenos e não nulos ganham casas para mostrar
 * 3 algarismos significativos (até 6 casas); "−0,00" vira "0,00".
 * O arredondamento é o do `toFixed` (representação binária: 1,005 → "1,00").
 */
export function formatDecimal(value: number, decimals = 2): string {
  const abs = Math.abs(value);
  let places = decimals;
  if (abs > 0 && abs < 0.5 * 10 ** -decimals) {
    const needed = Math.ceil(-Math.log10(abs)) + SMALL_SIGNIFICANT_DIGITS - 1;
    if (needed <= MAX_DECIMALS) places = needed;
  }
  let fixed = value.toFixed(places);
  if (/^-[0.]+$/.test(fixed)) fixed = fixed.slice(1);
  return fixed.replace(".", ",");
}
