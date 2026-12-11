import { t } from "@/i18n";

import {
  errorMessage,
  formatInUnit,
  keyboardFor,
  readQuantity,
} from "./quantity-input";

const WATER = { min: 0, max: 100 };
const READING = { min: 0.98, max: 1.2 };

describe("readQuantity", () => {
  it.each([
    ["", "empty"],
    ["  ", "empty"],
    ["abc", "invalid"],
    ["1e3", "invalid"],
    ["-1", "belowMin"],
    ["101", "aboveMax"],
    ["2000000000", "tooLarge"],
  ])("%p na temperatura com faixa dá %p", (text, status) => {
    expect(readQuantity(text, "temperature", "C", WATER).status).toBe(status);
  });

  it("devolve o valor na unidade base", () => {
    const read = readQuantity("212", "temperature", "F", WATER);
    expect(read.status).toBe("ok");
    if (read.status === "ok") expect(read.base).toBeCloseTo(100, 12);
  });

  it("sem faixa, vale só o mínimo da grandeza", () => {
    expect(readQuantity("-300", "temperature", "C").status).toBe("belowMin");
    expect(readQuantity("5000", "temperature", "C").status).toBe("ok");
    expect(readQuantity("-1", "mass", "kg").status).toBe("belowMin");
  });

  it("verifica grande demais antes da faixa", () => {
    expect(readQuantity("-2000000000", "gravity", "SG", READING).status).toBe(
      "tooLarge",
    );
  });

  it('recusa "1050" na leitura (pontos de gravidade)', () => {
    expect(readQuantity("1050", "gravity", "SG", READING).status).toBe(
      "aboveMax",
    );
    expect(readQuantity("1,050", "gravity", "SG", READING).status).toBe("ok");
  });
});

describe("errorMessage", () => {
  it("mostra a faixa na unidade escolhida", () => {
    expect(
      errorMessage({ status: "aboveMax" }, "temperature", "F", {
        range: WATER,
        decimals: 2,
        symbol: "°F",
      }),
    ).toBe("Use um valor entre 32,00 e 212,00 °F");
    expect(
      errorMessage({ status: "aboveMax" }, "gravity", "SG", {
        range: READING,
        decimals: 3,
        symbol: "SG",
      }),
    ).toBe("Use um valor entre 0,980 e 1,200 SG");
  });

  it("sem faixa, mantém as mensagens do conversor", () => {
    expect(
      errorMessage({ status: "belowMin" }, "temperature", "C", {
        symbol: "°C",
      }),
    ).toBe(t("number.belowAbsoluteZero"));
    expect(
      errorMessage({ status: "belowMin" }, "mass", "kg", { symbol: "kg" }),
    ).toBe(t("number.negative"));
  });

  it("não tem mensagem para vazio nem para ok", () => {
    expect(
      errorMessage({ status: "empty" }, "mass", "kg", { symbol: "kg" }),
    ).toBeNull();
    expect(
      errorMessage({ status: "ok", base: 1 }, "mass", "kg", { symbol: "kg" }),
    ).toBeNull();
  });

  it("mostra inválido e grande demais", () => {
    expect(
      errorMessage({ status: "invalid" }, "mass", "kg", { symbol: "kg" }),
    ).toBe(t("number.invalid"));
    expect(
      errorMessage({ status: "tooLarge" }, "mass", "kg", { symbol: "kg" }),
    ).toBe(t("number.tooLarge"));
  });
});

describe("formatInUnit", () => {
  it("converte da base e formata", () => {
    expect(formatInUnit("temperature", 100, "F", 2)).toBe("212,00");
    expect(formatInUnit("gravity", 1.05, "SG", 3)).toBe("1,050");
  });
});

describe("keyboardFor", () => {
  it('só oferece a tecla "-" quando o mínimo é negativo', () => {
    expect(keyboardFor("mass")).toBe("decimal-pad");
    expect(keyboardFor("temperature")).not.toBe("decimal-pad");
    expect(keyboardFor("temperature", WATER)).toBe("decimal-pad");
  });
});
