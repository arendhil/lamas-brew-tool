/** @jest-environment node */
import { contrastPairs } from "./theme";

// Contraste WCAG 2.x: https://www.w3.org/TR/WCAG21/#dfn-contrast-ratio
function channel(value: number): number {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  const n = Number.parseInt(hex.slice(1), 16);
  const r = channel((n >> 16) & 0xff);
  const g = channel((n >> 8) & 0xff);
  const b = channel(n & 0xff);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [
    number,
    number,
  ];
  return (hi + 0.05) / (lo + 0.05);
}

describe("theme", () => {
  it("calcula o contraste de referência (preto/branco = 21)", () => {
    expect(contrast("#000000", "#FFFFFF")).toBeCloseTo(21, 5);
  });

  it.each(contrastPairs)(
    "par %s sobre %s tem contraste AA (>= 4,5)",
    (text, background) => {
      expect(contrast(text, background)).toBeGreaterThanOrEqual(4.5);
    },
  );
});
