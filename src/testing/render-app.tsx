// Monta o app inteiro nos testes de tela (tarefa 0018): `AppTabs` com o banco em memória (node:sqlite) e os
// avisos falsos da brassagem, e todas as rotas das quatro abas. Só os testes importam este arquivo (bloco
// "só testes" do eslint.config.js).
import { renderRouter, screen } from "expo-router/testing-library";

import CalculatorsLayout from "@/app/(calculators)/_layout";
import AbvScreen from "@/app/(calculators)/abv";
import CarbonationScreen from "@/app/(calculators)/carbonation";
import ConverterScreen from "@/app/(calculators)/converter";
import HydrometerScreen from "@/app/(calculators)/hydrometer";
import IbuScreen from "@/app/(calculators)/ibu";
import HomeScreen from "@/app/(calculators)/index";
import RefractometerScreen from "@/app/(calculators)/refractometer";
import YeastScreen from "@/app/(calculators)/yeast";
import AboutLayout from "@/app/about/_layout";
import AboutScreen from "@/app/about/index";
import ShopsScreen from "@/app/about/shops";
import BrewLayout from "@/app/brew/_layout";
import BrewScreen from "@/app/brew/index";
import RecipeScreen from "@/app/recipes/[id]";
import RecipesLayout, {
  unstable_settings as recipesSettings,
} from "@/app/recipes/_layout";
import EditRecipeScreen from "@/app/recipes/edit";
import RecipesScreen from "@/app/recipes/index";
import { fakeBrewAlerts, type FakeBrewAlerts } from "@/brew/fake-brew-alerts";
import { AppTabs } from "@/components/app-tabs";
import { migrate, type Database } from "@/storage/database";
import { nodeDatabase } from "@/storage/node-database";

type Options = {
  /** Banco já migrado; sem ele, um banco novo em memória. */
  db?: Database;
  /** Abertura do banco, para simular "carregando" ou erro; por padrão devolve `db`. */
  open?: () => Promise<Database>;
  alerts?: FakeBrewAlerts;
};

type Instance = typeof screen.container;

/**
 * A aba em foco. As abas nativas ficam todas montadas, e as de trás recebem `pointerEvents="none"`; use com
 * `within(focusedTab())` quando a mesma etiqueta aparece em duas abas.
 */
export function focusedTab(): Instance {
  const tabs = screen.container.queryAll(
    (node) =>
      typeof node.type === "string" &&
      node.type.startsWith("RNSTabsScreen") &&
      node.props.pointerEvents !== "none",
  );
  if (tabs.length !== 1) throw new Error(`${tabs.length} abas em foco`);
  return tabs[0]!;
}

export async function freshDatabase(): Promise<Database> {
  const db = nodeDatabase();
  await migrate(db);
  return db;
}

/** Abre o app em `initialUrl`. Devolve o banco e os avisos usados. */
export async function renderApp(
  initialUrl: string,
  options: Options = {},
): Promise<{ db: Database; alerts: FakeBrewAlerts }> {
  const db = options.db ?? (await freshDatabase());
  const alerts = options.alerts ?? fakeBrewAlerts();
  const open = options.open ?? (async () => db);
  const RootLayout = () => <AppTabs open={open} alerts={alerts} />;
  await renderRouter(
    {
      _layout: RootLayout,
      "(calculators)/_layout": CalculatorsLayout,
      "(calculators)/index": HomeScreen,
      "(calculators)/converter": ConverterScreen,
      "(calculators)/hydrometer": HydrometerScreen,
      "(calculators)/abv": AbvScreen,
      "(calculators)/refractometer": RefractometerScreen,
      "(calculators)/ibu": IbuScreen,
      "(calculators)/carbonation": CarbonationScreen,
      "(calculators)/yeast": YeastScreen,
      "recipes/_layout": {
        default: RecipesLayout,
        unstable_settings: recipesSettings,
      },
      "recipes/index": RecipesScreen,
      "recipes/[id]": RecipeScreen,
      "recipes/edit": EditRecipeScreen,
      "brew/_layout": BrewLayout,
      "brew/index": BrewScreen,
      "about/_layout": AboutLayout,
      "about/index": AboutScreen,
      "about/shops": ShopsScreen,
    },
    { initialUrl },
  );
  return { db, alerts };
}
