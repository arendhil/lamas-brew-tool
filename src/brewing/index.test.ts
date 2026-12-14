/** @jest-environment node */
import { INTERNAL_UNITS } from "./index";

describe("brewing", () => {
  it("usa unidades internas métricas, derivadas da tabela de unidades", () => {
    expect(INTERNAL_UNITS).toEqual({
      temperature: "°C",
      mass: "kg",
      volume: "L",
      pressure: "bar",
      color: "EBC",
      gravity: "SG",
      brix: "°Bx",
      factor: "×",
      percent: "%",
      co2: "vol",
      pitchRate: "mi/mL/°P",
      cells: "bi",
      time: "min",
    });
  });
});
