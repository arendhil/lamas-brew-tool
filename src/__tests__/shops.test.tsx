// Tela Lojas (tarefa 0020), dentro da aba Sobre. Os links de cada loja são testados em src/content/shops.test.ts;
// aqui ficam a navegação, o que a tela mostra e o toque.
import { act, fireEvent, waitFor, within } from "@testing-library/react-native";
import { router } from "expo-router";
import { screen } from "expo-router/testing-library";
import { Alert, Linking } from "react-native";

import { SHOPS, shopActions } from "../content/shops";
import { t } from "../i18n";
import { focusedTab, renderApp } from "../testing/render-app";

const campinas = SHOPS.find((shop) => shop.name === "Campinas");
if (campinas === undefined) throw new Error("Campinas ausente");
const campinasPhone = shopActions(campinas).find((a) => a.kind === "phone");
if (campinasPhone === undefined) throw new Error("telefone ausente");

beforeEach(() => {
  jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
});

afterEach(() => {
  jest.restoreAllMocks();
});

async function openShops(): Promise<void> {
  await renderApp("/");
  await act(async () => router.navigate("/about"));
  // O `Link asChild` marca o botão com role "link"; busca pelo texto, só na aba em foco.
  await fireEvent.press(within(focusedTab()).getByText(t("shops.title")));
  await waitFor(() => expect(screen).toHavePathname("/about/shops"));
}

it("o Sobre abre as Lojas, com a loja virtual, Campinas e São Paulo", async () => {
  await openShops();
  const tab = within(focusedTab());
  for (const name of ["Loja virtual", "Campinas", "São Paulo"]) {
    expect(tab.getByRole("header", { name })).toBeTruthy();
  }
  expect(tab.queryByText(/Belo Horizonte/)).toBeNull();
  expect(tab.queryByText(/2517-6814/)).toBeNull();
  expect(
    tab.getAllByText(t("shops.weekdays", { open: "9:00", close: "18:00" })),
  ).toHaveLength(2);
  expect(
    tab.getAllByText(t("shops.saturday", { open: "9:00", close: "13:00" })),
  ).toHaveLength(2);
  expect(tab.getAllByText(t("shops.closedHolidays"))).toHaveLength(2);
});

it("tocar no telefone abre o discador com o link da loja", async () => {
  const open = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
  await openShops();
  await fireEvent.press(
    within(focusedTab()).getByRole("button", {
      name: t("shops.action.phone", { value: "(19) 3257-3220" }),
    }),
  );
  expect(open).toHaveBeenCalledWith(campinasPhone.url);
  expect(Alert.alert).not.toHaveBeenCalled();
});

it("se nada abrir o link, avisa", async () => {
  jest.spyOn(Linking, "openURL").mockRejectedValue(new Error("sem app"));
  await openShops();
  await fireEvent.press(
    within(focusedTab()).getByRole("button", {
      name: t("shops.action.email", { value: "sampa@lamasbrewshop.com.br" }),
    }),
  );
  await waitFor(() =>
    expect(Alert.alert).toHaveBeenCalledWith(t("shops.openFailed")),
  );
});
