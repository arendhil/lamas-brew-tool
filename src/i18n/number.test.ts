/** @jest-environment node */
import { formatDecimal, parseDecimal } from "./number";

describe("parseDecimal", () => {
  it.each([
    ["10", 10],
    ["1,5", 1.5],
    ["1.5", 1.5],
    ["-0,5", -0.5],
    ["-0.5", -0.5],
    ["+5", 5],
    ["5,", 5],
    ["5.", 5],
    [",5", 0.5],
    [".5", 0.5],
    ["  12,25  ", 12.25],
    [" 7 ", 7],
    ["1.000", 1], // não há separador de milhar (decisão da tarefa 0006)
    ["0", 0],
  ])("lê %p como %p", (text, value) => {
    expect(parseDecimal(text)).toEqual({ status: "ok", value });
  });

  it.each(["", "   ", "-", "+", " - "])("trata %p como vazio", (text) => {
    expect(parseDecimal(text)).toEqual({ status: "empty" });
  });

  it.each([
    "--1",
    "−1", // sinal de menos tipográfico
    "1e3",
    "0x10",
    "12abc",
    "abc",
    "1,2,3",
    "1.000,5",
    "1 000",
    "Infinity",
    "NaN",
    ",",
    "-,",
    "1234567890123456", // 16 dígitos
  ])("recusa %p", (text) => {
    expect(parseDecimal(text)).toEqual({ status: "invalid" });
  });

  it("aceita até 15 dígitos", () => {
    expect(parseDecimal("123456789012345")).toEqual({
      status: "ok",
      value: 123456789012345,
    });
  });
});

describe("formatDecimal", () => {
  it.each([
    [212, "212,00"],
    [-40, "-40,00"],
    [35.27396, "35,27"],
    [0, "0,00"],
    [-0, "0,00"],
    [-0.001, "-0,00100"],
    [-0.0000001, "0,00"],
    [0.0022046, "0,00220"],
    [0.0000001, "0,00"],
    [1.005, "1,00"], // toFixed segue a representação binária, como o legado
    [999999999, "999999999,00"],
    [1.4223343e10, "14223343000,00"],
  ])("formata %p como %p", (value, text) => {
    expect(formatDecimal(value)).toBe(text);
  });

  it("aceita outro número de casas", () => {
    expect(formatDecimal(1.23456, 3)).toBe("1,235");
  });
});
