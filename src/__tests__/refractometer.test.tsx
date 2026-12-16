import { fireEvent, render, screen } from "@testing-library/react-native";

import RefractometerScreen from "../app/(calculators)/refractometer";
import { t } from "../i18n";

const field = (key: Parameters<typeof t>[0]) => screen.getByLabelText(t(key));
const og = () => field("refractometer.og");
const fg = () => field("refractometer.fg");
const result = () => field("abv.result");
const formulaButton = (id: "novotny" | "terrill") =>
  screen.getByLabelText(
    t("refractometer.formulaLabel", {
      formula: t(`refractometer.formula.${id}`),
    }),
  );
const sourceButton = (id: "brix" | "sg") =>
  screen.getByLabelText(
    t("refractometer.ogSourceLabel", {
      source: t(`refractometer.ogSource.${id}`),
    }),
  );

describe("Refratômetro", () => {
  beforeEach(async () => {
    await render(<RefractometerScreen />);
  });

  it("começa com °Bx, WCF 1,04, Novotný e resultado vazio", () => {
    expect(sourceButton("brix").props.accessibilityState).toMatchObject({
      selected: true,
    });
    expect(field("refractometer.wcf").props.value).toBe("1,04");
    expect(formulaButton("novotny").props.accessibilityState).toMatchObject({
      selected: true,
    });
    expect(og()).toHaveTextContent("—");
    expect(result()).toHaveTextContent("—");
  });

  it("só a OG em Brix mostra a densidade do mosto", async () => {
    await fireEvent.changeText(field("refractometer.ogBrix"), "12");
    expect(og()).toHaveTextContent("1,046");
    expect(fg()).toHaveTextContent("—");
    expect(result()).toHaveTextContent("—");
  });

  it("OG e FG em Brix dão a FG estimada e o ABV", async () => {
    await fireEvent.changeText(field("refractometer.ogBrix"), "12");
    await fireEvent.changeText(field("refractometer.fgBrix"), "6");
    expect(og()).toHaveTextContent("1,046");
    expect(fg()).toHaveTextContent("1,009");
    expect(result()).toHaveTextContent("5,0 %");
  });

  it("troca a fórmula para Terrill", async () => {
    await fireEvent.changeText(field("refractometer.ogBrix"), "12");
    await fireEvent.changeText(field("refractometer.fgBrix"), "6");
    await fireEvent.press(formulaButton("terrill"));
    expect(fg()).toHaveTextContent("1,011");
    expect(result()).toHaveTextContent("4,7 %");
    expect(formulaButton("terrill").props.accessibilityState).toMatchObject({
      selected: true,
    });
  });

  it("o WCF muda a OG e a FG em Brix", async () => {
    await fireEvent.changeText(field("refractometer.ogBrix"), "12");
    await fireEvent.changeText(field("refractometer.fgBrix"), "6");
    await fireEvent.changeText(field("refractometer.wcf"), "1");
    expect(og()).toHaveTextContent("1,048");
    expect(fg()).toHaveTextContent("1,009");
    expect(result()).toHaveTextContent("5,3 %");
  });

  it("com a OG do densímetro, só o campo em SG conta e o WCF não muda a OG", async () => {
    await fireEvent.changeText(field("refractometer.ogBrix"), "12");
    await fireEvent.press(sourceButton("sg"));
    expect(screen.queryByLabelText(t("refractometer.ogBrix"))).toBeNull();
    expect(og()).toHaveTextContent("—");
    await fireEvent.changeText(field("refractometer.ogSg"), "1,050");
    await fireEvent.changeText(field("refractometer.fgBrix"), "6");
    expect(og()).toHaveTextContent("1,050");
    expect(fg()).toHaveTextContent("1,007");
    expect(result()).toHaveTextContent("5,8 %");
    await fireEvent.changeText(field("refractometer.wcf"), "1");
    expect(og()).toHaveTextContent("1,050");
    expect(fg()).toHaveTextContent("1,008");
    expect(result()).toHaveTextContent("5,6 %");
  });

  it("Brix final maior que o original mostra o erro", async () => {
    await fireEvent.changeText(field("refractometer.ogBrix"), "6");
    await fireEvent.changeText(field("refractometer.fgBrix"), "7");
    expect(screen.getByText(t("refractometer.fgBrixAboveOg"))).toBeTruthy();
    expect(fg()).toHaveTextContent("—");
    expect(result()).toHaveTextContent("—");
  });

  it("40 / 5 °Bx fica fora da faixa das fórmulas", async () => {
    await fireEvent.changeText(field("refractometer.ogBrix"), "40");
    await fireEvent.changeText(field("refractometer.fgBrix"), "5");
    expect(screen.getByText(t("refractometer.outOfRange"))).toBeTruthy();
    expect(result()).toHaveTextContent("—");
    await fireEvent.press(formulaButton("terrill"));
    expect(screen.getByText(t("refractometer.outOfRange"))).toBeTruthy();
  });

  it("aceita a OG em SG nos limites e recusa acima", async () => {
    await fireEvent.press(sourceButton("sg"));
    await fireEvent.changeText(field("refractometer.ogSg"), "1,000");
    expect(og()).toHaveTextContent("1,000");
    await fireEvent.changeText(field("refractometer.ogSg"), "1,179");
    expect(og()).toHaveTextContent("1,179");
    expect(screen.queryByRole("alert")).toBeNull();
    await fireEvent.changeText(field("refractometer.ogSg"), "1,180");
    expect(screen.getByRole("alert")).toBeTruthy();
    expect(og()).toHaveTextContent("—");
  });

  it("WCF fora da faixa mostra o erro do campo e nenhum resultado", async () => {
    await fireEvent.changeText(field("refractometer.ogBrix"), "12");
    await fireEvent.changeText(field("refractometer.wcf"), "1,2");
    expect(screen.getByRole("alert")).toBeTruthy();
    expect(og()).toHaveTextContent("—");
  });
});
