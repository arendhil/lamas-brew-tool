import { fireEvent, render, screen } from "@testing-library/react-native";

import YeastScreen from "../app/(calculators)/yeast";
import { t } from "../i18n";

type Key = Parameters<typeof t>[0];
const field = (key: Key) => screen.getByLabelText(t(key));
const presetButton = (id: "ale" | "aleStrong" | "lager" | "lagerStrong") =>
  screen.getByLabelText(
    t("yeast.presetLabel", { preset: t(`yeast.preset.${id}`) }),
  );
const productButton = (
  id: "fermentisAle" | "whiteLabs" | "wyeast" | "customDry" | "customLiquid",
) =>
  screen.getByLabelText(
    t("yeast.productLabel", { product: t(`yeast.product.${id}`) }),
  );

async function fillWort(liters = "20", og = "1,050") {
  await fireEvent.changeText(field("yeast.volume"), liters);
  await fireEvent.changeText(field("yeast.gravity"), og);
}

describe("Inoculação de fermento", () => {
  beforeEach(async () => {
    await render(<YeastScreen />);
  });

  it("começa com ale 0,75, SafAle, 100 % e resultado vazio", () => {
    expect(presetButton("ale").props.accessibilityState).toMatchObject({
      selected: true,
    });
    expect(field("yeast.rate").props.value).toBe("0,75");
    expect(field("yeast.viability").props.value).toBe("100");
    expect(field("yeast.sachetsToBuy")).toHaveTextContent("—");
    expect(screen.getByText(t("yeast.minimumCount"))).toBeTruthy();
  });

  it("SafAle: células, gramas, sachês e taxa real", async () => {
    await fillWort();
    expect(field("yeast.cells")).toHaveTextContent("185,8 bi");
    expect(field("yeast.grams")).toHaveTextContent("18,6 g");
    expect(field("yeast.sachetsToBuy")).toHaveTextContent("2");
    expect(field("yeast.actualRate")).toHaveTextContent("0,93 mi/mL/°P");
  });

  it("Wyeast: pacotes exatos e a comprar", async () => {
    await fillWort();
    await fireEvent.press(productButton("wyeast"));
    expect(field("yeast.packs")).toHaveTextContent("1,86");
    expect(field("yeast.packsToBuy")).toHaveTextContent("2");
    expect(screen.queryByLabelText(t("yeast.grams"))).toBeNull();
  });

  it("White Labs aparece como estimativa", async () => {
    await fireEvent.press(productButton("whiteLabs"));
    expect(screen.getByText(t("yeast.estimated"))).toBeTruthy();
    expect(screen.queryByText(t("yeast.minimumCount"))).toBeNull();
  });

  it("preset → edição → preset restaura o valor", async () => {
    await fireEvent.press(presetButton("lager"));
    expect(field("yeast.rate").props.value).toBe("1,50");
    await fireEvent.changeText(field("yeast.rate"), "0,8");
    expect(presetButton("lager").props.accessibilityState).toMatchObject({
      selected: false,
    });
    expect(presetButton("ale").props.accessibilityState).toMatchObject({
      selected: false,
    });
    await fireEvent.press(presetButton("lager"));
    expect(field("yeast.rate").props.value).toBe("1,50");
    expect(presetButton("lager").props.accessibilityState).toMatchObject({
      selected: true,
    });
  });

  it("mudar a OG não mexe na taxa", async () => {
    await fireEvent.changeText(field("yeast.rate"), "0,9");
    await fillWort("20", "1,080");
    expect(field("yeast.rate").props.value).toBe("0,9");
  });

  it("Outro seco e Outro líquido usam os próprios campos", async () => {
    await fillWort();
    await fireEvent.press(productButton("customDry"));
    expect(field("yeast.sachetsToBuy")).toHaveTextContent("—");
    await fireEvent.changeText(field("yeast.customPerGram"), "10");
    await fireEvent.changeText(field("yeast.customPackMass"), "11,5");
    expect(field("yeast.grams")).toHaveTextContent("18,6 g");
    expect(field("yeast.sachetsToBuy")).toHaveTextContent("2");
    await fireEvent.press(productButton("customLiquid"));
    await fireEvent.changeText(field("yeast.customPerPack"), "100");
    expect(field("yeast.packs")).toHaveTextContent("1,86");
  });

  it("erro num campo de Outro escondido não bloqueia uma marca da lista", async () => {
    await fillWort();
    await fireEvent.press(productButton("customLiquid"));
    await fireEvent.changeText(field("yeast.customPerPack"), "0");
    expect(screen.getAllByRole("alert")).toHaveLength(1);
    await fireEvent.press(productButton("wyeast"));
    expect(screen.queryByRole("alert")).toBeNull();
    expect(field("yeast.packsToBuy")).toHaveTextContent("2");
  });

  it("viabilidade fora de 1–100 % dá erro; 50 % dobra", async () => {
    await fillWort();
    await fireEvent.press(productButton("wyeast"));
    await fireEvent.changeText(field("yeast.viability"), "50");
    expect(field("yeast.packs")).toHaveTextContent("3,72");
    await fireEvent.changeText(field("yeast.viability"), "0");
    expect(field("yeast.packsToBuy")).toHaveTextContent("—");
    expect(screen.getAllByRole("alert")).toHaveLength(1);
    await fireEvent.changeText(field("yeast.viability"), "101");
    expect(field("yeast.packsToBuy")).toHaveTextContent("—");
  });

  it("OG 1,000 é recusada", async () => {
    await fillWort("20", "1,000");
    expect(field("yeast.cells")).toHaveTextContent("—");
    expect(screen.getAllByRole("alert")).toHaveLength(1);
  });
});
