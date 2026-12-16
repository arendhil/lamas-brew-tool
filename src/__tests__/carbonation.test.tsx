import { fireEvent, render, screen } from "@testing-library/react-native";

import CarbonationScreen from "../app/(calculators)/carbonation";
import { t } from "../i18n";

type Key = Parameters<typeof t>[0];
const field = (key: Key) => screen.getByLabelText(t(key));
const unitButton = (key: Key, unit: string) =>
  screen.getByLabelText(t("field.unitLabel", { field: t(key), unit }));
const modeButton = (id: "bottle" | "keg") =>
  screen.getByLabelText(
    t("carbonation.modeLabel", { mode: t(`carbonation.mode.${id}`) }),
  );
const sugarButton = (id: "sucrose" | "dextrose" | "dme" | "honey") =>
  screen.getByLabelText(
    t("carbonation.sugarLabel", { sugar: t(`carbonation.sugar.${id}`) }),
  );

async function fillBottle(liters: string, temp: string, target: string) {
  await fireEvent.changeText(field("carbonation.volume"), liters);
  await fireEvent.changeText(field("carbonation.primingTemperature"), temp);
  await fireEvent.changeText(field("carbonation.target"), target);
}

describe("Carbonatação", () => {
  beforeEach(async () => {
    await render(<CarbonationScreen />);
  });

  it("começa na garrafa, com açúcar comum e resultado vazio", () => {
    expect(modeButton("bottle").props.accessibilityState).toMatchObject({
      selected: true,
    });
    expect(sugarButton("sucrose").props.accessibilityState).toMatchObject({
      selected: true,
    });
    expect(field("carbonation.sugarResult")).toHaveTextContent("—");
    expect(screen.getByText(t("carbonation.stableGravity"))).toBeTruthy();
    expect(screen.getByText(t("carbonation.styles"))).toBeTruthy();
  });

  it("calcula o priming com açúcar comum e com dextrose", async () => {
    await fillBottle("20", "20", "2,5");
    expect(field("carbonation.residual")).toHaveTextContent("0,86 vol");
    expect(field("carbonation.sugarResult")).toHaveTextContent("124,9 g");
    await fireEvent.press(sugarButton("dextrose"));
    expect(field("carbonation.sugarResult")).toHaveTextContent("144,6 g");
    expect(screen.queryByText(t("carbonation.estimated"))).toBeNull();
  });

  it("avisa que DME e mel são estimativas", async () => {
    await fireEvent.press(sugarButton("dme"));
    expect(screen.getByText(t("carbonation.estimated"))).toBeTruthy();
    await fireEvent.press(sugarButton("honey"));
    expect(screen.getByText(t("carbonation.estimated"))).toBeTruthy();
  });

  it("aceita galões e °F", async () => {
    await fireEvent.press(unitButton("carbonation.volume", "gal (EUA)"));
    await fireEvent.press(unitButton("carbonation.primingTemperature", "°F"));
    await fillBottle("5", "68", "2,8");
    expect(field("carbonation.sugarResult")).toHaveTextContent("139,8 g");
  });

  it("avisa quando o alvo passa de 3 volumes na garrafa", async () => {
    await fillBottle("20", "20", "3");
    expect(screen.queryByText(t("carbonation.highTarget"))).toBeNull();
    await fireEvent.changeText(field("carbonation.target"), "3,5");
    expect(screen.getByText(t("carbonation.highTarget"))).toBeTruthy();
  });

  it("alvo abaixo do residual: 0 g e o aviso", async () => {
    await fillBottle("20", "0", "1,5");
    expect(field("carbonation.residual")).toHaveTextContent("1,71 vol");
    expect(field("carbonation.sugarResult")).toHaveTextContent("0,0 g");
    expect(screen.getByText(t("carbonation.noSugar"))).toBeTruthy();
  });

  it("barril: pressão em bar e psi, com o aviso de nível do mar", async () => {
    await fireEvent.press(modeButton("keg"));
    await fireEvent.changeText(field("carbonation.kegTemperature"), "4");
    await fireEvent.changeText(field("carbonation.target"), "2,5");
    expect(field("carbonation.pressureResult")).toHaveTextContent("0,82 bar");
    expect(field("carbonation.pressurePsi")).toHaveTextContent("11,9 psi");
    expect(screen.getByText(t("carbonation.seaLevel"))).toBeTruthy();
    expect(screen.queryByText(t("carbonation.highPressure"))).toBeNull();
    expect(screen.queryByText(t("carbonation.sugar"))).toBeNull();
  });

  it("barril: avisa acima de 30 psi", async () => {
    await fireEvent.press(modeButton("keg"));
    await fireEvent.changeText(field("carbonation.kegTemperature"), "13");
    await fireEvent.changeText(field("carbonation.target"), "3,5");
    expect(field("carbonation.pressurePsi")).toHaveTextContent("33,9 psi");
    expect(screen.getByText(t("carbonation.highPressure"))).toBeTruthy();
  });

  it("barril: recusa alvo e temperatura fora da faixa conferida", async () => {
    await fireEvent.press(modeButton("keg"));
    await fireEvent.changeText(field("carbonation.kegTemperature"), "4");
    await fireEvent.changeText(field("carbonation.target"), "4,5");
    expect(field("carbonation.pressureResult")).toHaveTextContent("—");
    expect(screen.getAllByRole("alert")).toHaveLength(1);
    await fireEvent.changeText(field("carbonation.target"), "2,5");
    await fireEvent.changeText(field("carbonation.kegTemperature"), "15");
    expect(field("carbonation.pressureResult")).toHaveTextContent("—");
    expect(screen.getAllByRole("alert")).toHaveLength(1);
  });

  it("trocar o modo mantém o texto de cada temperatura", async () => {
    await fireEvent.changeText(field("carbonation.primingTemperature"), "20");
    await fireEvent.press(modeButton("keg"));
    expect(
      screen.queryByLabelText(t("carbonation.primingTemperature")),
    ).toBeNull();
    await fireEvent.changeText(field("carbonation.kegTemperature"), "4");
    await fireEvent.press(modeButton("bottle"));
    expect(field("carbonation.primingTemperature").props.value).toBe("20");
    await fireEvent.press(modeButton("keg"));
    expect(field("carbonation.kegTemperature").props.value).toBe("4");
  });
});
