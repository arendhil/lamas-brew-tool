import { fireEvent, render, screen } from "@testing-library/react-native";

import AbvScreen from "../app/(calculators)/abv";
import { t } from "../i18n";

const field = (key: Parameters<typeof t>[0]) => screen.getByLabelText(t(key));
const ogCorrected = () => field("abv.ogCorrected");
const fgCorrected = () => field("abv.fgCorrected");
const result = () => field("abv.result");
const formulaButton = (id: "hall" | "simple") =>
  screen.getByLabelText(
    t("abv.formulaLabel", { formula: t(`abv.formula.${id}`) }),
  );
const unitButton = (fieldKey: Parameters<typeof t>[0], unit: string) =>
  screen.getByLabelText(t("field.unitLabel", { field: t(fieldKey), unit }));

async function fill(
  og: string,
  ogC: string,
  fg: string,
  fgC: string,
): Promise<void> {
  await fireEvent.changeText(field("abv.ogReading"), og);
  await fireEvent.changeText(field("abv.ogTemperature"), ogC);
  await fireEvent.changeText(field("abv.fgReading"), fg);
  await fireEvent.changeText(field("abv.fgTemperature"), fgC);
}

describe("ABV por densímetro", () => {
  beforeEach(async () => {
    await render(<AbvScreen />);
  });

  it("começa com calibração em 20 °C, Hall marcada e resultado vazio", () => {
    expect(field("hydrometer.calibration").props.value).toBe("20,00");
    expect(formulaButton("hall").props.accessibilityState).toMatchObject({
      selected: true,
    });
    expect(result()).toHaveTextContent("—");
  });

  it("calcula OG e FG corrigidas e o ABV com vírgula decimal", async () => {
    await fill("1,050", "20", "1,010", "20");
    expect(ogCorrected()).toHaveTextContent("1,050");
    expect(fgCorrected()).toHaveTextContent("1,010");
    expect(result()).toHaveTextContent("5,3 %");
  });

  it("deixa o ABV vazio com qualquer campo vazio", async () => {
    await fill("1,050", "20", "1,010", "");
    expect(ogCorrected()).toHaveTextContent("1,050");
    expect(fgCorrected()).toHaveTextContent("—");
    expect(result()).toHaveTextContent("—");
  });

  it("troca de Hall para a fórmula simples", async () => {
    await fill("1,100", "20", "1,020", "20");
    expect(result()).toHaveTextContent("11,6 %");
    await fireEvent.press(formulaButton("simple"));
    expect(result()).toHaveTextContent("10,5 %");
    expect(formulaButton("simple").props.accessibilityState).toMatchObject({
      selected: true,
    });
  });

  it("FG maior que a OG mostra o erro e nenhum resultado", async () => {
    await fill("1,010", "20", "1,050", "20");
    expect(screen.getByText(t("abv.fgAboveOg"))).toBeTruthy();
    expect(result()).toHaveTextContent("—");
  });

  it("FG igual à OG dá 0,0 %", async () => {
    await fill("1,050", "20", "1,050", "20");
    expect(screen.queryByText(t("abv.fgAboveOg"))).toBeNull();
    expect(result()).toHaveTextContent("0,0 %");
  });

  it("avisa pela temperatura da OG acima de 60 °C", async () => {
    await fill("1,050", "61", "1,010", "20");
    expect(screen.getByText(t("hydrometer.coolWarning"))).toBeTruthy();
  });

  it("avisa pela temperatura da FG acima de 60 °C", async () => {
    await fill("1,050", "20", "1,010", "61");
    expect(screen.getByText(t("hydrometer.coolWarning"))).toBeTruthy();
  });

  it("aceita a temperatura em °F", async () => {
    await fireEvent.press(unitButton("abv.ogTemperature", "°F"));
    await fill("1,060", "77", "1,012", "20");
    expect(ogCorrected()).toHaveTextContent("1,061");
    expect(result()).toHaveTextContent("6,7 %");
  });

  it("não quebra com OG 1,200 a 60 °C", async () => {
    await fill("1,200", "60", "1,010", "20");
    expect(ogCorrected()).toHaveTextContent("1,218");
    expect(result()).toHaveTextContent("36,2 %");
  });

  it("não quebra com OG 1,200 a 100 °C e calibração a 0 °C", async () => {
    await fireEvent.changeText(field("hydrometer.calibration"), "0");
    await fill("1,200", "100", "1,010", "20");
    expect(ogCorrected()).toHaveTextContent("1,252");
    expect(result()).toHaveTextContent("44,5 %");
  });

  it("não quebra com FG 0,980 a 0 °C", async () => {
    await fill("1,050", "20", "0,980", "0");
    expect(fgCorrected()).toHaveTextContent("0,978");
    expect(result()).toHaveTextContent("9,3 %");
  });
});
