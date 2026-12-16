import { fireEvent, render, screen } from "@testing-library/react-native";

import IbuScreen from "../app/(calculators)/ibu";
import { t } from "../i18n";

type HopField = "ibu.hopMass" | "ibu.hopAlpha" | "ibu.hopMinutes";

const field = (key: Parameters<typeof t>[0]) => screen.getByLabelText(t(key));
const hopField = (key: HopField, number: number) =>
  screen.getByLabelText(t("ibu.hopField", { field: t(key), number }));
const hopIbu = (number: number) =>
  screen.getByLabelText(t("ibu.hopIbu", { number }));
const total = () => field("ibu.total");
const formButton = (form: "pellet" | "whole", number: number) =>
  screen.getByLabelText(
    t("ibu.formLabel", { form: t(`ibu.form.${form}`), number }),
  );
const addHop = () => screen.getByText(t("ibu.addHop"));

async function fillWort(liters: string, gravity: string): Promise<void> {
  await fireEvent.changeText(field("ibu.volume"), liters);
  await fireEvent.changeText(field("ibu.gravity"), gravity);
}

async function fillHop(
  number: number,
  grams: string,
  alpha: string,
  minutes: string,
): Promise<void> {
  await fireEvent.changeText(hopField("ibu.hopMass", number), grams);
  await fireEvent.changeText(hopField("ibu.hopAlpha", number), alpha);
  await fireEvent.changeText(hopField("ibu.hopMinutes", number), minutes);
}

describe("IBU", () => {
  beforeEach(async () => {
    await render(<IbuScreen />);
  });

  it("começa com um lúpulo em pellet, sem Remover, e total vazio", () => {
    expect(formButton("pellet", 1).props.accessibilityState).toMatchObject({
      selected: true,
    });
    expect(screen.queryByText(t("ibu.remove"))).toBeNull();
    expect(total()).toHaveTextContent("—");
  });

  it("um lúpulo completo mostra o seu IBU e o total", async () => {
    await fillWort("20", "1,050");
    await fillHop(1, "30", "10", "60");
    expect(hopIbu(1)).toHaveTextContent("38,1");
    expect(total()).toHaveTextContent("38,1");
  });

  it("mudar o volume ou a OG recalcula os lúpulos (B11)", async () => {
    await fillWort("20", "1,050");
    await fillHop(1, "30", "10", "60");
    await fireEvent.changeText(field("ibu.volume"), "10");
    expect(hopIbu(1)).toHaveTextContent("76,1");
    await fireEvent.changeText(field("ibu.volume"), "20");
    await fireEvent.changeText(field("ibu.gravity"), "1,070");
    expect(hopIbu(1)).toHaveTextContent("31,8");
    expect(total()).toHaveTextContent("31,8");
  });

  it("flor rende menos que pellet", async () => {
    await fillWort("20", "1,050");
    await fillHop(1, "30", "10", "60");
    await fireEvent.press(formButton("whole", 1));
    expect(hopIbu(1)).toHaveTextContent("34,6");
  });

  it("massa em oz dá o mesmo IBU que o equivalente em g", async () => {
    await fillWort("20", "1,050");
    await fillHop(1, "28,35", "10", "60");
    expect(hopIbu(1)).toHaveTextContent("36,0");
    const ozButton = screen.getByLabelText(
      t("field.unitLabel", {
        field: t("ibu.hopField", { field: t("ibu.hopMass"), number: 1 }),
        unit: "oz",
      }),
    );
    await fireEvent.press(ozButton);
    await fireEvent.changeText(hopField("ibu.hopMass", 1), "1");
    expect(hopIbu(1)).toHaveTextContent("36,0");
  });

  it("aceita até 20 lúpulos", async () => {
    for (let i = 1; i < 20; i++) await fireEvent.press(addHop());
    expect(hopField("ibu.hopMass", 20)).toBeTruthy();
    expect(screen.queryByText(t("ibu.addHop"))).toBeNull();
  });

  it("remover o lúpulo do meio mantém os outros e renumera", async () => {
    await fillWort("20", "1,050");
    await fireEvent.press(addHop());
    await fireEvent.press(addHop());
    await fillHop(1, "10", "10", "60");
    await fillHop(2, "20", "10", "60");
    await fillHop(3, "30", "10", "60");
    await fireEvent.press(
      screen.getByLabelText(t("ibu.removeHop", { number: 2 })),
    );
    expect(hopField("ibu.hopMass", 1).props.value).toBe("10");
    expect(hopField("ibu.hopMass", 2).props.value).toBe("30");
    expect(
      screen.queryByLabelText(
        t("ibu.hopField", { field: t("ibu.hopMass"), number: 3 }),
      ),
    ).toBeNull();
    expect(hopIbu(2)).toHaveTextContent("38,1");
    expect(total()).toHaveTextContent("50,7");
  });

  it("lúpulo incompleto deixa o total vazio, com a dica", async () => {
    await fillWort("20", "1,050");
    await fillHop(1, "30", "10", "60");
    await fireEvent.press(addHop());
    expect(hopIbu(1)).toHaveTextContent("38,1");
    expect(total()).toHaveTextContent("—");
    expect(screen.getByText(t("ibu.incomplete"))).toBeTruthy();
  });

  it("volume 0 mostra o erro do campo e nenhum resultado", async () => {
    await fillWort("0", "1,050");
    await fillHop(1, "30", "10", "60");
    expect(screen.getByRole("alert")).toBeTruthy();
    expect(hopIbu(1)).toHaveTextContent("—");
    expect(total()).toHaveTextContent("—");
  });
});
