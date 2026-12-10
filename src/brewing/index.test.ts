/** @jest-environment node */
import { INTERNAL_UNITS } from "./index";

describe("brewing", () => {
  it("usa unidades internas métricas", () => {
    expect(INTERNAL_UNITS).toEqual({
      volume: "L",
      mass: "kg",
      temperature: "°C",
      gravity: "SG",
    });
  });
});
