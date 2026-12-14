import { fermentableKindText, timingText } from "./recipe-text";

describe("timingText", () => {
  it.each([
    [{ stage: "boil", minute: 10 } as const, "Fervura, 10 min"],
    [{ stage: "boil", minute: 0 } as const, "Fervura, 0 min"],
    [{ stage: "boil" } as const, "Fervura"],
    [{ stage: "fermentation", day: 3 } as const, "Fermentação, dia 3"],
    [{ stage: "fermentation" } as const, "Fermentação"],
    [{ stage: "mash" } as const, "Mostura"],
    [{ stage: "whirlpool" } as const, "Whirlpool"],
    [{ stage: "packaging" } as const, "Envase"],
  ])("%o → %s", (timing, text) => {
    expect(timingText(timing)).toBe(text);
  });
});

describe("fermentableKindText", () => {
  it.each([
    ["mash", "Malte (mostura)"],
    ["dryExtract", "Extrato seco"],
    ["liquidExtract", "Extrato líquido"],
    ["sugar", "Açúcar"],
  ] as const)("%s → %s", (kind, text) => {
    expect(fermentableKindText(kind)).toBe(text);
  });
});
