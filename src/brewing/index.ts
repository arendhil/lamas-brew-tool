// Lógica cervejeira pura (fórmulas, conversões, estimativas de receita).
// Sem dependência de React, React Native ou Expo: a regra está no eslint.config.js.
import { baseSymbols } from "./units";

export * from "./units";
export * from "./hydrometer";
export * from "./abv";
export * from "./refractometer";
export * from "./ibu";
export * from "./carbonation";
export * from "./yeast";
export * from "./recipe";
export * from "./brew-session";

// Unidades internas: sempre métricas. Conversões só na entrada e na exibição.
// Derivadas da tabela de unidades, que é a única fonte (tarefa 0006).
export const INTERNAL_UNITS = baseSymbols();
