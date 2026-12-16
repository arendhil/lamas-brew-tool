import { fireEvent, render, screen } from "@testing-library/react-native";

import HydrometerScreen from "../app/(calculators)/hydrometer";
import { t } from "../i18n";

const reading = () => screen.getByLabelText(t("hydrometer.reading"));
const sample = () => screen.getByLabelText(t("hydrometer.sample"));
const calibration = () => screen.getByLabelText(t("hydrometer.calibration"));
const result = () => screen.getByLabelText(t("hydrometer.result"));
const unitButton = (field: string, unit: string) =>
  screen.getByLabelText(t("field.unitLabel", { field, unit }));

describe("correção de temperatura do densímetro", () => {
  beforeEach(async () => {
    await render(<HydrometerScreen />);
  });

  it("começa com a calibração em 20 °C e o resultado vazio", () => {
    expect(calibration().props.value).toBe("20,00");
    expect(result()).toHaveTextContent("—");
  });

  it("corrige 1,050 a 25 °C para 1,051", async () => {
    await fireEvent.changeText(reading(), "1,050");
    await fireEvent.changeText(sample(), "25");
    expect(result()).toHaveTextContent("1,051");
  });

  it("troca °C → °F convertendo o valor e volta sem perder precisão", async () => {
    await fireEvent.changeText(sample(), "15,56");
    await fireEvent.press(unitButton(t("hydrometer.sample"), "°F"));
    expect(sample().props.value).toBe("60,01");
    await fireEvent.press(unitButton(t("hydrometer.sample"), "°C"));
    expect(sample().props.value).toBe("15,56");
  });

  it("usa a calibração de 60 °F exatos", async () => {
    await fireEvent.press(unitButton(t("hydrometer.calibration"), "°F"));
    await fireEvent.changeText(calibration(), "60");
    await fireEvent.changeText(reading(), "1,050");
    await fireEvent.changeText(sample(), "25");
    expect(result()).toHaveTextContent("1,052");
  });

  it("mostra a faixa na unidade escolhida quando a temperatura está fora", async () => {
    await fireEvent.press(unitButton(t("hydrometer.sample"), "°F"));
    await fireEvent.changeText(sample(), "213");
    expect(
      screen.getByText("Use um valor entre 32,00 e 212,00 °F"),
    ).toBeTruthy();
    expect(result()).toHaveTextContent("—");
  });

  it('mostra a faixa da leitura para "1050"', async () => {
    await fireEvent.changeText(reading(), "1050");
    expect(
      screen.getByText("Use um valor entre 0,980 e 1,200 SG"),
    ).toBeTruthy();
  });

  it("avisa a 61 °C, mas não a 140 °F", async () => {
    await fireEvent.changeText(sample(), "61");
    expect(screen.getByText(t("hydrometer.coolWarning"))).toBeTruthy();
    await fireEvent.press(unitButton(t("hydrometer.sample"), "°F"));
    await fireEvent.changeText(sample(), "140");
    expect(screen.queryByText(t("hydrometer.coolWarning"))).toBeNull();
  });

  it("aceita 212 °F na amostra", async () => {
    await fireEvent.changeText(reading(), "1,000");
    await fireEvent.press(unitButton(t("hydrometer.sample"), "°F"));
    await fireEvent.changeText(sample(), "212");
    expect(screen.queryByRole("alert", { name: /Use um valor/ })).toBeNull();
    expect(result()).not.toHaveTextContent("—");
  });

  it("calibração vazia deixa o resultado vazio, sem erro", async () => {
    await fireEvent.changeText(reading(), "1,050");
    await fireEvent.changeText(sample(), "25");
    await fireEvent.changeText(calibration(), "");
    expect(result()).toHaveTextContent("—");
    expect(screen.queryByText(t("number.invalid"))).toBeNull();
  });

  it("troca de unidade com texto inválido só muda a unidade", async () => {
    await fireEvent.changeText(sample(), "abc");
    await fireEvent.press(unitButton(t("hydrometer.sample"), "°F"));
    expect(sample().props.value).toBe("abc");
    expect(screen.getByText(t("number.invalid"))).toBeTruthy();
  });
});
