// Tokens visuais. As telas usam só `colors` e `spacing`, nunca cores soltas.

// Paleta da identidade Lamas (cores tiradas do CSS do app de 2016).
export const palette = {
  yellow: "#FECC00",
  cream: "#F9E6AC",
  brown: "#4C4126",
  orange: "#F7941E",
  green: "#4B946A",
  shadow: "#A89767",
  charcoal: "#333333",
} as const;

// Cores por função. Cada par texto/fundo está em `contrastPairs` e é testado (WCAG AA).
export const colors = {
  background: palette.cream,
  text: palette.brown,
  headerBackground: palette.brown,
  headerText: palette.cream,
  buttonBackground: palette.brown,
  buttonText: palette.yellow,
} as const;

export const contrastPairs: readonly (readonly [
  text: string,
  background: string,
])[] = [
  [colors.text, colors.background],
  [colors.headerText, colors.headerBackground],
  [colors.buttonText, colors.buttonBackground],
];

/** Opções das pilhas de cada aba (tarefa 0018): cabeçalho e fundo da paleta. */
export const stackScreenOptions = {
  headerStyle: { backgroundColor: colors.headerBackground },
  headerTintColor: colors.headerText,
  contentStyle: { backgroundColor: colors.background },
} as const;

/** Cores da barra de abas (tarefa 0018): os mesmos pares do cabeçalho e dos botões, com contraste testado. */
export const tabBarColors = {
  background: colors.headerBackground,
  item: colors.headerText,
  selected: colors.buttonText,
} as const;

export const spacing = {
  sm: 8,
  md: 16,
  lg: 24,
} as const;
