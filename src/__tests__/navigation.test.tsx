import { fireEvent } from "@testing-library/react-native";
import { renderRouter, screen } from "expo-router/testing-library";

import AboutScreen from "../app/about";
import ConverterScreen from "../app/converter";
import HomeScreen from "../app/index";
import RootLayout from "../app/_layout";
import { t } from "../i18n";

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
});
