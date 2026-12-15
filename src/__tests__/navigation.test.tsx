import { fireEvent } from "@testing-library/react-native";
import { renderRouter, screen } from "expo-router/testing-library";

import AbvScreen from "../app/abv";
import AboutScreen from "../app/about";
import ConverterScreen from "../app/converter";
import HydrometerScreen from "../app/hydrometer";
import CarbonationScreen from "../app/carbonation";
import IbuScreen from "../app/ibu";
import HomeScreen from "../app/index";
import RefractometerScreen from "../app/refractometer";
import YeastScreen from "../app/yeast";
import RootLayout from "../app/_layout";
import RecipesScreen from "../app/recipes/index";
import { fakeBrewAlerts } from "../brew/fake-brew-alerts";
import { RecipesStack } from "../components/recipes-stack";
import { t } from "../i18n";
import { migrate } from "../storage/database";
import { nodeDatabase } from "../storage/node-database";

describe("navegação", () => {
  it("vai do Início para o Sobre", async () => {
    await renderRouter({
      _layout: RootLayout,
      index: HomeScreen,
      about: AboutScreen,
    });

    expect(screen).toHavePathname("/");
    await fireEvent.press(screen.getByText(t("home.about")));

    expect(screen).toHavePathname("/about");
    expect(screen.getByText(t("about.description"))).toBeTruthy();
  });

  it("vai do Início para o Conversor de unidades", async () => {
    await renderRouter({
      _layout: RootLayout,
      index: HomeScreen,
      converter: ConverterScreen,
    });

    await fireEvent.press(screen.getByText(t("converter.title")));

    expect(screen).toHavePathname("/converter");
    expect(screen.getByText(t("converter.hint"))).toBeTruthy();
  });

  it("vai do Início para a Correção de temperatura do densímetro", async () => {
    await renderRouter({
      _layout: RootLayout,
      index: HomeScreen,
      hydrometer: HydrometerScreen,
    });

    await fireEvent.press(screen.getByText(t("hydrometer.title")));

    expect(screen).toHavePathname("/hydrometer");
    expect(screen.getByText(t("hydrometer.hint"))).toBeTruthy();
  });

  it("vai do Início para o ABV por densímetro", async () => {
    await renderRouter({
      _layout: RootLayout,
      index: HomeScreen,
      abv: AbvScreen,
    });

    await fireEvent.press(screen.getByText(t("abv.title")));

    expect(screen).toHavePathname("/abv");
    expect(screen.getByText(t("abv.hint"))).toBeTruthy();
  });

  it("vai do Início para o Refratômetro", async () => {
    await renderRouter({
      _layout: RootLayout,
      index: HomeScreen,
      refractometer: RefractometerScreen,
    });

    await fireEvent.press(screen.getByText(t("refractometer.title")));

    expect(screen).toHavePathname("/refractometer");
    expect(screen.getByText(t("refractometer.hint"))).toBeTruthy();
  });

  it("vai do Início para o IBU", async () => {
    await renderRouter({
      _layout: RootLayout,
      index: HomeScreen,
      ibu: IbuScreen,
    });

    await fireEvent.press(screen.getByText(t("ibu.title")));

    expect(screen).toHavePathname("/ibu");
    expect(screen.getByText(t("ibu.hint"))).toBeTruthy();
  });

  it("vai do Início para a carbonatação", async () => {
    await renderRouter({
      _layout: RootLayout,
      index: HomeScreen,
      carbonation: CarbonationScreen,
    });

    await fireEvent.press(screen.getByText(t("carbonation.title")));

    expect(screen).toHavePathname("/carbonation");
    expect(screen.getByText(t("carbonation.hint"))).toBeTruthy();
  });

  it("vai do Início para a inoculação", async () => {
    await renderRouter({
      _layout: RootLayout,
      index: HomeScreen,
      yeast: YeastScreen,
    });

    await fireEvent.press(screen.getByText(t("yeast.title")));

    expect(screen).toHavePathname("/yeast");
    expect(screen.getByText(t("yeast.hint"))).toBeTruthy();
  });

  it("vai do Início para as Receitas (banco em memória)", async () => {
    const db = nodeDatabase();
    await migrate(db);
    const open = async () => db;
    await renderRouter({
      _layout: RootLayout,
      index: HomeScreen,
      "recipes/_layout": () => (
        <RecipesStack open={open} alerts={fakeBrewAlerts()} />
      ),
      "recipes/index": RecipesScreen,
    });

    await fireEvent.press(screen.getByText(t("home.recipes")));

    expect(screen).toHavePathname("/recipes");
    expect(await screen.findByText(t("recipes.empty"))).toBeTruthy();
  });
});
