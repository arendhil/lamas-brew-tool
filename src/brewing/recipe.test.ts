/** @jest-environment node */
import { abvFromGravity } from "./abv";
import { totalIbu } from "./ibu";
import {
  PPG_TO_POINTS_L_PER_KG,
  RECIPE_FORMAT_VERSION,
  RECIPE_LIMITS,
  SUCROSE_PPG,
  SUGGESTED_EXTRACT_PCT,
  canEdit,
  copyRecipe,
  estimateRecipe,
  newRecipe,
  parseRecipe,
  sameRecipe,
  validateRecipe,
  type Fermentable,
  type Recipe,
  type RecipeHop,
} from "./recipe";

const POUND_KG = 0.45359237;
const GALLON_L = 3.785411784;

const PILSEN: Fermentable = {
  name: "Pilsen",
  kind: "mash",
  massKg: 5,
  colorEbc: 3.5,
  extractPct: 80,
};

const BOIL_HOP: RecipeHop = {
  name: "Saaz",
  massKg: 0.03,
  alphaPct: 4,
  form: "pellet",
  timing: { stage: "boil", minute: 60 },
};

function recipe(overrides: Partial<Recipe> = {}): Recipe {
  return {
    ...newRecipe(),
    name: "Pilsen da casa",
    style: "German Pils",
    fermentables: [PILSEN],
    hops: [BOIL_HOP],
    others: [
      {
        name: "Whirlfloc",
        amount: "1 pastilha",
        timing: { stage: "boil", minute: 15 },
      },
    ],
    mashSteps: [{ name: "Sacarificação", tempC: 66, minutes: 60 }],
    ...overrides,
  };
}

/** Receita do "How to Brew": 10 lb de malte 2-row (37 PPG) em 5 gal a 75 %. */
function palmerRecipe(): Recipe {
  return recipe({
    batchLiters: 5 * GALLON_L,
    efficiencyPct: 75,
    fermentables: [
      {
        name: "2-row",
        kind: "mash",
        massKg: 10 * POUND_KG,
        colorEbc: 2 * 1.97,
        extractPct: (37 / SUCROSE_PPG) * 100,
      },
    ],
  });
}

describe("constantes", () => {
  it("converte PPG para pontos·L/kg", () => {
    expect(PPG_TO_POINTS_L_PER_KG).toBeCloseTo(8.3454, 4);
    expect(SUCROSE_PPG * PPG_TO_POINTS_L_PER_KG).toBeCloseTo(385.64, 2);
  });

  it("sugere o % de extrato por tipo (How to Brew)", () => {
    expect(SUGGESTED_EXTRACT_PCT).toEqual({
      mash: 80,
      dryExtract: 95,
      liquidExtract: 78,
      sugar: 100,
    });
  });
});

describe("estimateRecipe", () => {
  it("OG de referência: 10 lb de 2-row em 5 gal a 75 % dá 55,5 pontos", () => {
    expect(estimateRecipe(palmerRecipe()).og).toBeCloseTo(1.0555, 6);
  });

  it("aplica a eficiência só ao malte de mostura", () => {
    const base = { massKg: 1, colorEbc: 0, extractPct: 100, name: "x" };
    const mash = estimateRecipe(
      recipe({
        batchLiters: 20,
        efficiencyPct: 50,
        fermentables: [{ ...base, kind: "mash" }],
      }),
    );
    const sugar = estimateRecipe(
      recipe({
        batchLiters: 20,
        efficiencyPct: 50,
        fermentables: [{ ...base, kind: "sugar" }],
      }),
    );
    const dme = estimateRecipe(
      recipe({
        batchLiters: 20,
        efficiencyPct: 50,
        fermentables: [{ ...base, kind: "dryExtract" }],
      }),
    );
    expect(sugar.og).toBeCloseTo(1 + 385.6411 / 20 / 1000, 6);
    expect(dme.og).toBeCloseTo(sugar.og ?? 0, 9);
    expect(mash.og).toBeCloseTo(1 + 385.6411 / 2 / 20 / 1000, 6);
  });

  it("cor por Morey: 10 lb a 2 °L em 5 gal → SRM 3,86, EBC 7,61", () => {
    const { colorSrm, colorEbc } = estimateRecipe(palmerRecipe());
    expect(colorSrm).toBeCloseTo(3.8617, 4);
    expect(colorEbc).toBeCloseTo(7.6075, 3);
  });

  it("FG pela atenuação, ABV por Hall", () => {
    const estimates = estimateRecipe({
      ...palmerRecipe(),
      yeast: { name: "US-05", attenuationPct: 80 },
    });
    expect(estimates.fg).toBeCloseTo(1 + (55.5 * 0.2) / 1000, 6);
    expect(estimates.abv).toBeCloseTo(
      abvFromGravity(estimates.og ?? 0, estimates.fg ?? 0, "hall"),
      9,
    );
  });

  it("IBU igual ao totalIbu só com os lúpulos de fervura", () => {
    const r = recipe({
      hops: [
        BOIL_HOP,
        { ...BOIL_HOP, timing: { stage: "boil", minute: 10 } },
        { ...BOIL_HOP, timing: { stage: "whirlpool" } },
        { ...BOIL_HOP, timing: { stage: "fermentation", day: 3 } },
      ],
    });
    const { og, ibu } = estimateRecipe(r);
    const expected = totalIbu(
      [
        { massKg: 0.03, alphaPercent: 4, minutes: 60, form: "pellet" },
        { massKg: 0.03, alphaPercent: 4, minutes: 10, form: "pellet" },
      ],
      { liters: r.batchLiters, gravity: og ?? 0 },
    );
    expect(ibu).toBeCloseTo(expected, 9);
  });

  it("sem lúpulo de fervura o IBU é 0; BU:GU = IBU / pontos", () => {
    expect(estimateRecipe(recipe({ hops: [] })).ibu).toBe(0);
    const { og, ibu, buGu } = estimateRecipe(recipe());
    expect(buGu).toBeCloseTo((ibu ?? 0) / (((og ?? 0) - 1) * 1000), 9);
  });

  describe("casos-limite: a estimativa afetada fica undefined, sem erro", () => {
    it("sem fermentável", () => {
      const e = estimateRecipe(recipe({ fermentables: [] }));
      expect(e).toEqual({
        og: undefined,
        fg: undefined,
        abv: undefined,
        ibu: undefined,
        colorSrm: undefined,
        colorEbc: undefined,
        buGu: undefined,
      });
    });

    it("volume 0", () => {
      const e = estimateRecipe(recipe({ batchLiters: 0 }));
      expect(e.og).toBeUndefined();
      expect(e.colorEbc).toBeUndefined();
    });

    it("eficiência 0 (só malte) → OG 1,000, fora da faixa", () => {
      const e = estimateRecipe(recipe({ efficiencyPct: 0 }));
      expect(e.og).toBeUndefined();
      expect(e.buGu).toBeUndefined();
    });

    it("atenuação 100 % → FG 1,000; acima → undefined", () => {
      const full = estimateRecipe(
        recipe({ yeast: { name: "", attenuationPct: 100 } }),
      );
      expect(full.fg).toBe(1);
      expect(full.abv).toBeGreaterThan(0);
      const over = estimateRecipe(
        recipe({ yeast: { name: "", attenuationPct: 120 } }),
      );
      expect(over.fg).toBeUndefined();
      expect(over.abv).toBeUndefined();
    });

    it("OG acima de 1,200 (inclusive ≥ 1,775) fica fora da faixa", () => {
      const heavy = recipe({
        batchLiters: 1,
        fermentables: [{ ...PILSEN, massKg: 100 }],
      });
      const e = estimateRecipe(heavy);
      expect(e.og).toBeUndefined();
      expect(e.abv).toBeUndefined();
      expect(e.ibu).toBeUndefined();
    });

    it("lúpulo inválido → IBU undefined, OG continua", () => {
      const e = estimateRecipe(recipe({ hops: [{ ...BOIL_HOP, massKg: -1 }] }));
      expect(e.og).toBeDefined();
      expect(e.ibu).toBeUndefined();
      expect(e.buGu).toBeUndefined();
    });

    it("fermentável com % de extrato acima de 100 ou NaN", () => {
      expect(
        estimateRecipe(
          recipe({ fermentables: [{ ...PILSEN, extractPct: 120 }] }),
        ).og,
      ).toBeUndefined();
      expect(
        estimateRecipe(
          recipe({ fermentables: [{ ...PILSEN, massKg: Number.NaN }] }),
        ).og,
      ).toBeUndefined();
    });
  });
});

describe("validateRecipe", () => {
  it("aceita a receita de exemplo", () => {
    expect(validateRecipe(recipe())).toEqual([]);
  });

  it("receita nova sem nome não é válida", () => {
    expect(validateRecipe(newRecipe())).toEqual(["name"]);
    expect(validateRecipe({ ...newRecipe(), name: "   " })).toEqual(["name"]);
  });

  it("rejeita textos longos", () => {
    const L = RECIPE_LIMITS.text;
    expect(validateRecipe(recipe({ name: "n".repeat(L.name + 1) }))).toEqual([
      "name",
    ]);
    expect(validateRecipe(recipe({ style: "s".repeat(L.style + 1) }))).toEqual([
      "style",
    ]);
    expect(validateRecipe(recipe({ notes: "x".repeat(L.notes + 1) }))).toEqual([
      "notes",
    ]);
    expect(
      validateRecipe(
        recipe({
          others: [
            {
              name: "a",
              amount: "q".repeat(L.amount + 1),
              timing: { stage: "mash" },
            },
          ],
        }),
      ),
    ).toEqual(["others.0.amount"]);
    expect(validateRecipe(recipe({ name: "n".repeat(L.name) }))).toEqual([]);
  });

  it("rejeita listas acima do máximo", () => {
    expect(
      validateRecipe(
        recipe({
          fermentables: Array(RECIPE_LIMITS.maxFermentables + 1).fill(PILSEN),
        }),
      ),
    ).toEqual(["fermentables"]);
    expect(
      validateRecipe(
        recipe({ hops: Array(RECIPE_LIMITS.maxHops + 1).fill(BOIL_HOP) }),
      ),
    ).toEqual(["hops"]);
    expect(
      validateRecipe(
        recipe({
          mashSteps: Array(RECIPE_LIMITS.maxMashSteps + 1).fill({
            name: "",
            tempC: 66,
            minutes: 60,
          }),
        }),
      ),
    ).toEqual(["mashSteps"]);
  });

  it("rejeita números fora da faixa", () => {
    expect(validateRecipe(recipe({ batchLiters: 0 }))).toEqual(["batchLiters"]);
    expect(validateRecipe(recipe({ efficiencyPct: 0 }))).toEqual([
      "efficiencyPct",
    ]);
    expect(validateRecipe(recipe({ efficiencyPct: Number.NaN }))).toEqual([
      "efficiencyPct",
    ]);
    expect(
      validateRecipe(
        recipe({ fermentables: [{ ...PILSEN, extractPct: 101 }] }),
      ),
    ).toEqual(["fermentables.0.extractPct"]);
  });

  it("minuto só na fervura e até o tempo de fervura; dia só na fermentação", () => {
    const hop = (timing: RecipeHop["timing"]) =>
      recipe({ boilMinutes: 60, hops: [{ ...BOIL_HOP, timing }] });
    expect(validateRecipe(hop({ stage: "boil", minute: 90 }))).toEqual([
      "hops.0.timing.minute",
    ]);
    expect(validateRecipe(hop({ stage: "boil" }))).toEqual([
      "hops.0.timing.minute",
    ]);
    expect(validateRecipe(hop({ stage: "boil", minute: 0 }))).toEqual([]);
    expect(validateRecipe(hop({ stage: "boil", minute: 10, day: 2 }))).toEqual([
      "hops.0.timing.day",
    ]);
    expect(validateRecipe(hop({ stage: "fermentation", day: 3 }))).toEqual([]);
    expect(validateRecipe(hop({ stage: "fermentation", minute: 3 }))).toEqual([
      "hops.0.timing.day",
      "hops.0.timing.minute",
    ]);
    expect(validateRecipe(hop({ stage: "fermentation", day: 61 }))).toEqual([
      "hops.0.timing.day",
    ]);
    expect(validateRecipe(hop({ stage: "whirlpool", minute: 10 }))).toEqual([
      "hops.0.timing.minute",
    ]);
  });
});

describe("parseRecipe", () => {
  it("receita válida volta igual, sem correções", () => {
    const r = recipe();
    const parsed = parseRecipe(JSON.stringify(r));
    expect(parsed).toEqual({ status: "ok", recipe: r, fixes: [] });
    expect(canEdit(parsed)).toBe(true);
  });

  it("campo inválido volta ao padrão e aparece em fixes", () => {
    const raw = {
      ...recipe(),
      efficiencyPct: "muita",
      boilMinutes: 60,
      fermentables: [{ ...PILSEN, kind: "malte", extractPct: 500 }, 42],
      hops: [{ ...BOIL_HOP, timing: { stage: "boil", minute: 90 } }],
      yeast: null,
    };
    const parsed = parseRecipe(JSON.stringify(raw));
    expect(parsed.status).toBe("ok");
    if (parsed.status !== "ok") return;
    expect(parsed.recipe.efficiencyPct).toBe(75);
    expect(parsed.recipe.fermentables).toEqual([
      { ...PILSEN, kind: "mash", extractPct: 80 },
    ]);
    expect(parsed.recipe.hops[0]?.timing).toEqual({
      stage: "boil",
      minute: 60,
    });
    expect(parsed.recipe.yeast).toEqual({ name: "", attenuationPct: 75 });
    expect(parsed.fixes).toEqual([
      "yeast",
      "efficiencyPct",
      "fermentables.0.kind",
      "fermentables.0.extractPct",
      "fermentables.1",
      "hops.0.timing.minute",
    ]);
    expect(canEdit(parsed)).toBe(true);
  });

  it("lista que não é lista vira vazia", () => {
    const parsed = parseRecipe(JSON.stringify({ ...recipe(), hops: "nenhum" }));
    expect(parsed.status === "ok" && parsed.recipe.hops).toEqual([]);
    expect(parsed.status === "ok" && parsed.fixes).toEqual(["hops"]);
  });

  it("versão futura → newer, sem edição", () => {
    const parsed = parseRecipe(
      JSON.stringify({ ...recipe(), formatVersion: RECIPE_FORMAT_VERSION + 1 }),
    );
    expect(parsed).toEqual({
      status: "newer",
      version: RECIPE_FORMAT_VERSION + 1,
    });
    expect(canEdit(parsed)).toBe(false);
  });

  it.each([
    ["JSON quebrado", "{"],
    ["não objeto", "[1,2]"],
    ["nulo", "null"],
    ["sem versão", JSON.stringify({ name: "x" })],
    [
      "versão 0",
      JSON.stringify({ ...newRecipe(), name: "x", formatVersion: 0 }),
    ],
    [
      "versão fracionária",
      JSON.stringify({ ...newRecipe(), name: "x", formatVersion: 1.5 }),
    ],
    ["sem nome", JSON.stringify({ ...newRecipe() })],
  ])("%s → damaged", (_label, json) => {
    const parsed = parseRecipe(json);
    expect(parsed).toEqual({ status: "damaged" });
    expect(canEdit(parsed)).toBe(false);
  });
});

describe("copyRecipe", () => {
  it("acrescenta o sufixo e não altera o original", () => {
    const original = recipe();
    const copy = copyRecipe(original, " (cópia)");
    expect(copy.name).toBe("Pilsen da casa (cópia)");
    expect(copy.fermentables).toEqual(original.fermentables);
    expect(copy.fermentables).not.toBe(original.fermentables);
    expect(original.name).toBe("Pilsen da casa");
    expect(validateRecipe(copy)).toEqual([]);
  });

  it("não passa do limite do nome", () => {
    const max = RECIPE_LIMITS.text.name;
    const copy = copyRecipe(recipe({ name: "n".repeat(max) }), " (cópia)");
    expect(copy.name).toHaveLength(max);
    expect(copy.name.endsWith(" (cópia)")).toBe(true);
  });
});

describe("sameRecipe", () => {
  it("receitas iguais, inclusive cópias independentes", () => {
    const original = recipe();
    expect(sameRecipe(original, JSON.parse(JSON.stringify(original)))).toBe(
      true,
    );
  });

  it("diferença numérica abaixo da tolerância conta como igual (arredondamento de unidade)", () => {
    const original = recipe({ batchLiters: 20 });
    // Diferença relativa de 5e-7: resto de arredondamento, não uma edição.
    expect(
      sameRecipe(original, { ...original, batchLiters: 20 * (1 + 5e-7) }),
    ).toBe(true);
    expect(sameRecipe(original, { ...original, batchLiters: 20.001 })).toBe(
      false,
    );
  });

  it("número em lista aninhada, texto e tamanho de lista contam", () => {
    const original = recipe();
    const [first] = original.fermentables;
    if (first === undefined) throw new Error("receita sem fermentável");
    expect(
      sameRecipe(original, {
        ...original,
        fermentables: [{ ...first, massKg: first.massKg + 0.1 }],
      }),
    ).toBe(false);
    expect(sameRecipe(original, { ...original, notes: "x" })).toBe(false);
    expect(
      sameRecipe(original, {
        ...original,
        fermentables: [...original.fermentables, first],
      }),
    ).toBe(false);
  });

  it("campo opcional presente num lado só conta como diferença", () => {
    const base = newRecipe();
    const hop = {
      name: "Saaz",
      massKg: 0.03,
      alphaPct: 3.5,
      form: "pellet" as const,
      timing: { stage: "boil" as const, minute: 60 },
    };
    expect(
      sameRecipe(
        { ...base, hops: [hop] },
        { ...base, hops: [{ ...hop, timing: { stage: "boil" } }] },
      ),
    ).toBe(false);
  });
});
