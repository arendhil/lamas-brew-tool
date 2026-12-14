/** @jest-environment node */
import {
  MAX_ABS_INPUT,
  QUANTITY_IDS,
  baseUnit,
  inRange,
  convert,
  unitsOf,
  validate,
  type Quantity,
  type UnitOf,
} from "./units";

type Case<Q extends Quantity> = [Q, number, UnitOf<Q>, UnitOf<Q>, number];

// Valores de referência da tarefa 0006 (calculados das fórmulas de docs/legado.md, item 1), 2 casas.
const parity: Case<Quantity>[] = [
  ["temperature", 100, "C", "F", 212],
  ["temperature", -40, "C", "F", -40],
  ["temperature", 68, "F", "C", 20],
  ["mass", 1, "kg", "oz", 35.27],
  ["mass", 100, "g", "oz", 3.53],
  ["mass", 1, "oz", "g", 28.35],
  ["mass", 1, "lb", "kg", 0.45],
  ["volume", 1, "gal", "L", 3.79],
  ["volume", 10, "L", "gal", 2.64],
  ["pressure", 1, "bar", "psi", 14.5],
  ["pressure", 1, "bar", "kgfcm2", 1.02],
  ["pressure", 30, "psi", "bar", 2.07],
  ["pressure", 30, "psi", "kgfcm2", 2.11],
  ["pressure", 1, "kgfcm2", "psi", 14.22],
  ["pressure", 1, "kgfcm2", "bar", 0.98],
  ["color", 10, "SRM", "EBC", 19.7],
] as Case<Quantity>[];

// Onde o legado erra, vale o valor corrigido (tarefa 0006, "Valores de referência").
const corrected: Case<Quantity>[] = [
  // legado 2,21 e 453,51: usava 1 g = 0,002205 lb; aqui 1 lb = 0,45359237 kg
  ["mass", 1, "kg", "lb", 2.2],
  ["mass", 1, "lb", "g", 453.59],
  // legado 10,20 e 20,40: usava SRM = EBC × 0,51; aqui SRM = EBC / 1,97
  ["color", 20, "EBC", "SRM", 10.15],
  ["color", 40, "EBC", "SRM", 20.3],
] as Case<Quantity>[];

describe("convert", () => {
  it.each(parity)(
    "paridade com o legado: %s %d %s → %s = %d",
    (quantity, value, from, to, expected) => {
      expect(convert(quantity, value, from, to)).toBeCloseTo(expected, 2);
    },
  );

  it.each(corrected)(
    "valor corrigido: %s %d %s → %s = %d",
    (quantity, value, from, to, expected) => {
      expect(convert(quantity, value, from, to)).toBeCloseTo(expected, 2);
    },
  );

  it("usa as definições exatas", () => {
    expect(convert("mass", 1, "lb", "kg")).toBe(0.45359237);
    expect(convert("mass", 16, "oz", "lb")).toBeCloseTo(1, 12);
    expect(convert("pressure", 1, "psi", "bar")).toBeCloseTo(
      0.0689475729317,
      12,
    );
    expect(convert("pressure", 1, "kgfcm2", "bar")).toBeCloseTo(0.980665, 12);
  });

  it("devolve o mesmo valor na mesma unidade", () => {
    expect(convert("temperature", 37.5, "F", "F")).toBe(37.5);
  });

  describe.each(QUANTITY_IDS)("ida e volta em %s", (quantity) => {
    const units = unitsOf(quantity);
    const pairs = units.flatMap((a) => units.map((b) => [a, b] as const));
    it.each(pairs)("%s → %s → %s", (a, b) => {
      for (const value of [0, 1, 12.345, 987654.321]) {
        const there = convert(quantity, value, a, b);
        expect(convert(quantity, there, b, a)).toBeCloseTo(value, 6);
      }
    });
  });
});

describe("validate", () => {
  it("aceita o zero absoluto e recusa abaixo dele", () => {
    expect(validate("temperature", -273.15, "C")).toBe("ok");
    expect(validate("temperature", -459.67, "F")).toBe("ok");
    expect(validate("temperature", -273.16, "C")).toBe("belowMin");
  });

  it("aceita temperatura negativa acima do zero absoluto", () => {
    expect(validate("temperature", -5, "C")).toBe("ok");
  });

  it("recusa negativos nas outras grandezas e aceita zero", () => {
    expect(validate("mass", -1, "kg")).toBe("belowMin");
    expect(validate("volume", -0.001, "mL")).toBe("belowMin");
    expect(validate("pressure", -1, "psi")).toBe("belowMin");
    expect(validate("color", -1, "SRM")).toBe("belowMin");
    expect(validate("mass", 0, "kg")).toBe("ok");
  });

  it("recusa módulo acima do limite", () => {
    expect(validate("mass", MAX_ABS_INPUT, "g")).toBe("ok");
    expect(validate("mass", MAX_ABS_INPUT + 1, "g")).toBe("tooLarge");
    expect(validate("temperature", -(MAX_ABS_INPUT + 1), "C")).toBe("tooLarge");
    expect(validate("mass", Number.POSITIVE_INFINITY, "g")).toBe("tooLarge");
  });
});

describe("validate com faixa", () => {
  const water = { min: 0, max: 100 };

  it("aceita os extremos em °F apesar do arredondamento", () => {
    expect(validate("temperature", 32, "F", water)).toBe("ok");
    expect(validate("temperature", 212, "F", water)).toBe("ok");
  });

  it("recusa abaixo e acima da faixa", () => {
    expect(validate("temperature", -0.1, "C", water)).toBe("belowMin");
    expect(validate("temperature", 212.1, "F", water)).toBe("aboveMax");
  });

  it("verifica grande demais antes da faixa", () => {
    expect(validate("temperature", MAX_ABS_INPUT + 1, "C", water)).toBe(
      "tooLarge",
    );
  });

  it("inRange usa a mesma tolerância", () => {
    expect(inRange(convert("temperature", 212, "F", "C"), water)).toBe(true);
    expect(inRange(100.001, water)).toBe(false);
  });
});

describe("gravity", () => {
  it("tem a SG como base e única unidade", () => {
    expect(unitsOf("gravity")).toEqual(["SG"]);
    expect(baseUnit("gravity")).toBe("SG");
    expect(validate("gravity", 1050, "SG", { min: 0.98, max: 1.2 })).toBe(
      "aboveMax",
    );
  });
});

describe("brix e factor", () => {
  it("têm uma unidade só e mínimo 0", () => {
    expect(unitsOf("brix")).toEqual(["Bx"]);
    expect(baseUnit("brix")).toBe("Bx");
    expect(validate("brix", -0.1, "Bx")).toBe("belowMin");
    expect(unitsOf("factor")).toEqual(["x"]);
    expect(baseUnit("factor")).toBe("x");
    expect(validate("factor", -0.1, "x")).toBe("belowMin");
    expect(validate("factor", 1.2, "x", { min: 1, max: 1.1 })).toBe("aboveMax");
  });
});

describe("co2", () => {
  it("tem uma unidade só, em volumes", () => {
    expect(unitsOf("co2")).toEqual(["vol"]);
    expect(baseUnit("co2")).toBe("vol");
    expect(validate("co2", -0.1, "vol")).toBe("belowMin");
    expect(validate("co2", 4.1, "vol", { min: 1.8, max: 4 })).toBe("aboveMax");
  });
});

describe("pitchRate e cells", () => {
  it("têm uma unidade só", () => {
    expect(unitsOf("pitchRate")).toEqual(["MmLP"]);
    expect(baseUnit("pitchRate")).toBe("MmLP");
    expect(unitsOf("cells")).toEqual(["bn"]);
    expect(baseUnit("cells")).toBe("bn");
    expect(validate("cells", -1, "bn")).toBe("belowMin");
    expect(validate("pitchRate", 3.1, "MmLP", { min: 0.25, max: 3 })).toBe(
      "aboveMax",
    );
  });
});

describe("percent e time", () => {
  it("têm uma unidade só e mínimo 0", () => {
    expect(unitsOf("percent")).toEqual(["pct"]);
    expect(baseUnit("percent")).toBe("pct");
    expect(validate("percent", -1, "pct")).toBe("belowMin");
    expect(unitsOf("time")).toEqual(["min"]);
    expect(baseUnit("time")).toBe("min");
    expect(validate("time", -1, "min")).toBe("belowMin");
    expect(validate("time", 241, "min", { min: 0, max: 240 })).toBe("aboveMax");
  });
});
