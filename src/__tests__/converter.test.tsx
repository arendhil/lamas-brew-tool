import { fireEvent, render, screen } from "@testing-library/react-native";

import ConverterScreen from "../app/(calculators)/converter";
import { t } from "../i18n";

function field(quantity: string, unit: string) {
  return screen.getByLabelText(t("converter.fieldLabel", { quantity, unit }));
}

describe("conversor de unidades", () => {
  beforeEach(async () => {
    await render(<ConverterScreen />);
  });

  it("converte °C em °F", async () => {
    await fireEvent.changeText(field("Temperatura", "°C"), "100");
    expect(field("Temperatura", "°F").props.value).toBe("212,00");
    expect(field("Temperatura", "°C").props.value).toBe("100");
  });

  it("aceita temperatura negativa", async () => {
    await fireEvent.changeText(field("Temperatura", "°C"), "-40");
    expect(field("Temperatura", "°F").props.value).toBe("-40,00");
  });

  it("converte nos dois sentidos e usa vírgula", async () => {
    await fireEvent.changeText(field("Massa", "lb"), "1,5");
    expect(field("Massa", "kg").props.value).toBe("0,68");
    expect(field("Massa", "g").props.value).toBe("680,39");
  });

  it("mostra erro em texto inválido e limpa os outros campos", async () => {
    await fireEvent.changeText(field("Temperatura", "°C"), "100");
    await fireEvent.changeText(field("Temperatura", "°C"), "abc");
    expect(screen.getByText(t("number.invalid"))).toBeTruthy();
    expect(field("Temperatura", "°F").props.value).toBe("");
  });

  it("recusa massa negativa", async () => {
    await fireEvent.changeText(field("Massa", "kg"), "-1");
    expect(screen.getByText(t("number.negative"))).toBeTruthy();
    expect(field("Massa", "g").props.value).toBe("");
  });

  it("recusa temperatura abaixo do zero absoluto", async () => {
    await fireEvent.changeText(field("Temperatura", "°C"), "-300");
    expect(screen.getByText(t("number.belowAbsoluteZero"))).toBeTruthy();
  });

  it("recusa valor grande demais", async () => {
    await fireEvent.changeText(field("Volume", "L"), "2000000000");
    expect(screen.getByText(t("number.tooLarge"))).toBeTruthy();
  });

  it("campo vazio limpa sem mensagem", async () => {
    await fireEvent.changeText(field("Cor", "SRM"), "10");
    expect(field("Cor", "EBC").props.value).toBe("19,70");
    await fireEvent.changeText(field("Cor", "SRM"), "");
    expect(field("Cor", "EBC").props.value).toBe("");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("cada grandeza é independente", async () => {
    await fireEvent.changeText(field("Temperatura", "°C"), "abc");
    await fireEvent.changeText(field("Pressão", "bar"), "1");
    expect(field("Pressão", "psi").props.value).toBe("14,50");
    expect(screen.getAllByRole("alert")).toHaveLength(1);
  });

  it("não mostra grandezas com uma unidade só", () => {
    expect(screen.queryByText(t("quantity.gravity"))).toBeNull();
    expect(screen.queryByText(t("quantity.brix"))).toBeNull();
    expect(screen.queryByText(t("quantity.factor"))).toBeNull();
    expect(screen.queryByText(t("quantity.percent"))).toBeNull();
    expect(screen.queryByText(t("quantity.time"))).toBeNull();
    expect(screen.queryByText(t("quantity.co2"))).toBeNull();
    expect(screen.queryByText(t("quantity.pitchRate"))).toBeNull();
    expect(screen.queryByText(t("quantity.cells"))).toBeNull();
  });
});
