// Abas e navegação (tarefas 0004 e 0018). O app inteiro é montado por `renderApp`: as abas nativas montam todas
// ao abrir, cada uma com a sua pilha.
import { act, fireEvent, waitFor } from "@testing-library/react-native";
import { router } from "expo-router";
import { screen } from "expo-router/testing-library";

import { t, type MessageKey } from "../i18n";
import { renderApp } from "../testing/render-app";

type Node = {
  type: string;
  props: Record<string, unknown>;
  children?: unknown;
};

/** Títulos das abas montadas (os elementos nativos da barra levam o título da aba). */
function tabTitles(): string[] {
  const titles: string[] = [];
  const visit = (node: unknown) => {
    if (node === null || typeof node !== "object") return;
    if (Array.isArray(node)) {
      node.forEach(visit);
      return;
    }
    const element = node as Node;
    if (element.type.startsWith("RNSTabsScreen")) {
      titles.push(String(element.props.title));
    }
    visit(element.children);
  };
  visit(screen.toJSON());
  return titles;
}

const CALCULATORS: readonly [string, MessageKey, MessageKey][] = [
  ["/converter", "converter.title", "converter.hint"],
  ["/hydrometer", "hydrometer.title", "hydrometer.hint"],
  ["/abv", "abv.title", "abv.hint"],
  ["/refractometer", "refractometer.title", "refractometer.hint"],
  ["/ibu", "ibu.title", "ibu.hint"],
  ["/carbonation", "carbonation.title", "carbonation.hint"],
  ["/yeast", "yeast.title", "yeast.hint"],
];

describe("abas", () => {
  it("abre na aba Calculadoras, com as quatro abas", async () => {
    await renderApp("/");
    expect(screen).toHavePathname("/");
    expect(tabTitles()).toEqual([
      t("tabs.calculators"),
      t("tabs.recipes"),
      t("tabs.brew"),
      t("tabs.about"),
    ]);
    // Receitas e Sobre não são mais botões do menu: são abas.
    expect(
      screen.queryByRole("button", { name: t("tabs.recipes") }),
    ).toBeNull();
  });

  it.each(CALCULATORS)(
    "vai da aba Calculadoras para %s",
    async (path, titleKey, hintKey) => {
      await renderApp("/");
      await fireEvent.press(screen.getByText(t(titleKey)));
      expect(screen).toHavePathname(path);
      expect(screen.getByText(t(hintKey))).toBeTruthy();
    },
  );

  it("o Sobre, as Receitas e a Brassagem abrem pelas abas", async () => {
    await renderApp("/");
    await act(async () => router.navigate("/about"));
    expect(screen).toHavePathname("/about");
    expect(screen.getByText(t("about.description"))).toBeTruthy();

    await act(async () => router.navigate("/recipes"));
    expect(screen).toHavePathname("/recipes");
    expect(await screen.findByText(t("recipes.empty"))).toBeTruthy();

    await act(async () => router.navigate("/brew"));
    expect(screen).toHavePathname("/brew");
    expect(screen.getByText(t("brew.none"))).toBeTruthy();
    expect(screen.getByText(t("brew.noneHint"))).toBeTruthy();
  });

  it("trocar de aba mantém a tela aberta em cada uma", async () => {
    await renderApp("/");
    await fireEvent.press(screen.getByText(t("ibu.title")));
    expect(screen).toHavePathname("/ibu");

    await act(async () => router.navigate("/about"));
    expect(screen).toHavePathname("/about");
    // A aba Calculadoras continua com o IBU aberto.
    expect(screen.getByText(t("ibu.hint"))).toBeTruthy();

    await act(async () => router.navigate("/ibu"));
    expect(screen).toHavePathname("/ibu");
  });
});

describe("calculadoras sem depender do banco", () => {
  it("com o banco ainda abrindo, as calculadoras funcionam e as abas do banco esperam", async () => {
    await renderApp("/", { open: () => new Promise(() => undefined) });
    // Receitas e Brassagem mostram o carregando.
    expect(screen.getAllByText(t("recipes.loading"))).toHaveLength(2);
    await fireEvent.press(screen.getByText(t("converter.title")));
    expect(screen.getByText(t("converter.hint"))).toBeTruthy();
  });

  it("com o banco em erro, as calculadoras funcionam e a Brassagem mostra o erro", async () => {
    await renderApp("/", {
      open: () => Promise.reject(new Error("banco indisponível")),
    });
    await waitFor(() =>
      expect(screen.getAllByText(t("recipes.openError"))).toHaveLength(2),
    );
    await act(async () => router.navigate("/brew"));
    expect(screen).toHavePathname("/brew");
    await act(async () => router.navigate("/"));
    await fireEvent.press(screen.getByText(t("abv.title")));
    expect(screen).toHavePathname("/abv");
    expect(screen.getByText(t("abv.hint"))).toBeTruthy();
  });
});
