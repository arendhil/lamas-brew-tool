// Lógica cervejeira pura (fórmulas, conversões, estimativas de receita).
// Sem dependência de React, React Native ou Expo: a regra está no eslint.config.js.

// Unidades internas: sempre métricas. Conversões só na entrada e na exibição.
export const INTERNAL_UNITS = {
  volume: "L",
  mass: "kg",
  temperature: "°C",
  gravity: "SG",
} as const;
