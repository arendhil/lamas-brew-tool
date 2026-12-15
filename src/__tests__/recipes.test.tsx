import { act, fireEvent, waitFor } from "@testing-library/react-native";
import { router } from "expo-router";
import { renderRouter, screen } from "expo-router/testing-library";
import { Alert, type AlertButton } from "react-native";

import { newRecipe, type Recipe } from "../brewing";
import { fakeBrewAlerts } from "../brew/fake-brew-alerts";
import { RecipesStack } from "../components/recipes-stack";
import { t } from "../i18n";
import RootLayout from "../app/_layout";
import HomeScreen from "../app/index";
import RecipeScreen from "../app/recipes/[id]";
import EditRecipeScreen from "../app/recipes/edit";
import RecipesScreen from "../app/recipes/index";
import {
  NewerDatabaseError,
  migrate,
  type Database,
} from "../storage/database";
import { nodeDatabase } from "../storage/node-database";
import { createRecipeStore } from "../storage/recipes";

type Setup = {
  db: Database;
  store: ReturnType<typeof createRecipeStore>;
};

async function freshDatabase(): Promise<Setup> {
  const db = nodeDatabase();
  await migrate(db);
  return { db, store: createRecipeStore(db) };
}

async function renderRecipes(
  initialUrl: string,
  open: () => Promise<Database>,
): Promise<void> {
  const RecipesLayout = () => (
    <RecipesStack open={open} alerts={fakeBrewAlerts()} />
  );
  await renderRouter(
    {
      _layout: RootLayout,
      index: HomeScreen,
      "recipes/_layout": RecipesLayout,
      "recipes/index": RecipesScreen,
      "recipes/[id]": RecipeScreen,
      "recipes/edit": EditRecipeScreen,
    },
    { initialUrl },
  );
}

function sample(overrides: Partial<Recipe> = {}): Recipe {
  return {
    ...newRecipe(),
    name: "Pilsen da casa",
    style: "German Pils",
    fermentables: [
      {
        name: "Pilsen",
        kind: "mash",
        massKg: 5,
        colorEbc: 3.5,
        extractPct: 80,
      },
    ],
    hops: [
      {
        name: "Saaz",
        massKg: 0.03,
        alphaPct: 10,
        form: "pellet",
        timing: { stage: "boil", minute: 60 },
      },
    ],
    ...overrides,
  };
}

const byLabel = (label: string) => screen.getByLabelText(label);
const item = (title: string, field: string) =>
  byLabel(t("recipe.itemField", { title, field }));
const button = (text: string) => screen.getByRole("button", { name: text });

/** Aperta o botão `text` do último Alert mostrado (um botão sem `onPress`, como Cancelar, só fecha). */
function pressAlert(text: string): void {
  const calls = jest.mocked(Alert.alert).mock.calls;
  const buttons = (calls.at(-1)?.[2] ?? []) as AlertButton[];
  const target = buttons.find((b) => b.text === text);
  if (target === undefined) throw new Error(`botão ${text} ausente`);
  target.onPress?.();
}

beforeEach(() => {
  jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("lista de receitas", () => {
  it("sem receitas, mostra o convite para criar a primeira", async () => {
    const { db } = await freshDatabase();
    await renderRecipes("/recipes", async () => db);
    expect(await screen.findByText(t("recipes.empty"))).toBeTruthy();
    expect(screen).toHavePathname("/recipes");
  });
});

/** Banco que falha ao gravar uma receita nova (INSERT), para o teste de falha ao salvar. */
function failingInsert(db: Database): Database {
  return {
    ...db,
    run: (sql, params) =>
      sql.startsWith("INSERT")
        ? Promise.reject(new Error("disco cheio"))
        : db.run(sql, params),
  };
}

/** Banco que segura cada INSERT até `release()`: o segundo toque chega com a gravação em curso. */
function heldInsert(db: Database): { db: Database; release: () => void } {
  let release = () => {};
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  return {
    db: {
      ...db,
      run: async (sql, params) => {
        if (sql.startsWith("INSERT")) await gate;
        return db.run(sql, params);
      },
    },
    release: () => release(),
  };
}

async function insertRaw(db: Database, data: string): Promise<void> {
  await db.run("INSERT INTO recipes (updated_at, data) VALUES (?, ?)", [
    1_000,
    data,
  ]);
}

const NEWER = JSON.stringify({ ...sample(), formatVersion: 2 });
const DAMAGED = "isto não é JSON";

describe("criar e ver", () => {
  it("cria pela lista, mostra as estimativas e abre a receita salva sem perguntar nada", async () => {
    const { db, store } = await freshDatabase();
    await renderRecipes("/recipes", async () => db);

    await fireEvent.press(await screen.findByText(t("recipes.new")));
    expect(screen).toHavePathname("/recipes/edit");
    // Receita nova e vazia: nenhuma estimativa, mas também nenhuma linha incompleta.
    expect(byLabel(t("recipe.og"))).toHaveTextContent("—");

    await fireEvent.changeText(byLabel(t("recipe.name")), "Pilsen da casa");
    await fireEvent.press(screen.getByText(t("recipe.add.fermentable")));
    const title = t("recipe.fermentableTitle", { number: 1 });
    await fireEvent.changeText(item(title, t("recipe.mass")), "5");
    await fireEvent.changeText(item(title, t("recipe.colorField")), "3,5");

    // 5 kg × 80 % × 385,64 × 75 % / 20 L = 57,8 pontos.
    expect(byLabel(t("recipe.og"))).toHaveTextContent("1,058");
    await fireEvent.press(button(t("recipe.save")));

    await waitFor(() => expect(screen).toHavePathname("/recipes/1"));
    expect(await screen.findByText("Pilsen da casa")).toBeTruthy();
    expect(Alert.alert).not.toHaveBeenCalled();
    const stored = await store.get(1);
    expect(stored?.parsed.status).toBe("ok");
  });

  it('uma linha incompleta deixa as estimativas em "—", com o aviso', async () => {
    const { db } = await freshDatabase();
    await renderRecipes("/recipes/edit", async () => db);
    await fireEvent.press(await screen.findByText(t("recipe.add.fermentable")));
    expect(byLabel(t("recipe.og"))).toHaveTextContent("—");
    expect(screen.getByText(t("recipe.estimatesIncomplete"))).toBeTruthy();
    expect(button(t("recipe.save"))).toBeDisabled();
  });

  it("o % de extrato segue a sugestão do tipo enquanto a pessoa não digita outro valor", async () => {
    const { db } = await freshDatabase();
    await renderRecipes("/recipes/edit", async () => db);
    await fireEvent.press(await screen.findByText(t("recipe.add.fermentable")));
    const title = t("recipe.fermentableTitle", { number: 1 });
    const extract = () => item(title, t("recipe.extract"));

    expect(extract()).toHaveDisplayValue("80,0");
    await fireEvent.press(item(title, t("recipe.kind.dryExtract")));
    expect(extract()).toHaveDisplayValue("95,0");

    await fireEvent.changeText(extract(), "90");
    await fireEvent.press(item(title, t("recipe.kind.sugar")));
    expect(extract()).toHaveDisplayValue("90");
  });
});

describe("editar", () => {
  it("edita pela tela da receita e volta para ela", async () => {
    const { db, store } = await freshDatabase();
    await store.create(sample());
    await renderRecipes("/recipes/1", async () => db);

    await fireEvent.press(await screen.findByText(t("recipe.edit")));
    expect(screen).toHavePathname("/recipes/edit");
    const name = await screen.findByLabelText(t("recipe.name"));
    await fireEvent.changeText(name, "Pilsen 2");
    await fireEvent.press(button(t("recipe.save")));

    await waitFor(() => expect(screen).toHavePathname("/recipes/1"));
    expect(await screen.findByText("Pilsen 2")).toBeTruthy();
    expect(Alert.alert).not.toHaveBeenCalled();
  });

  it("fervura menor que o minuto de um lúpulo trava o Salvar e mostra o erro no lúpulo", async () => {
    const { db, store } = await freshDatabase();
    await store.create(sample());
    await renderRecipes("/recipes/edit?id=1", async () => db);

    const boil = await screen.findByLabelText(t("recipe.boil"));
    await waitFor(() => expect(button(t("recipe.save"))).not.toBeDisabled());
    await fireEvent.changeText(boil, "30");
    expect(button(t("recipe.save"))).toBeDisabled();
    expect(screen.getByText(/entre 0 e 30 min/)).toBeTruthy();
  });

  it("falha ao salvar mostra a mensagem e mantém o que foi digitado", async () => {
    const { db } = await freshDatabase();
    await renderRecipes("/recipes/edit", async () => failingInsert(db));
    const name = await screen.findByLabelText(t("recipe.name"));
    await fireEvent.changeText(name, "Minha receita");
    await fireEvent.press(button(t("recipe.save")));

    expect(await screen.findByText(t("recipe.saveFailed"))).toBeTruthy();
    expect(screen).toHavePathname("/recipes/edit");
    expect(byLabel(t("recipe.name"))).toHaveDisplayValue("Minha receita");
    expect(button(t("recipe.save"))).not.toBeDisabled();
  });

  it("receita lida com correções mostra o aviso e pede confirmação antes de salvar", async () => {
    const { db, store } = await freshDatabase();
    const hop = sample().hops[0];
    if (hop === undefined) throw new Error("amostra sem lúpulo");
    await insertRaw(
      db,
      JSON.stringify(
        sample({ hops: [{ ...hop, timing: { stage: "boil", minute: 90 } }] }),
      ),
    );
    await renderRecipes("/recipes/edit?id=1", async () => db);

    expect(await screen.findByText(/hops\.0\.timing\.minute/)).toBeTruthy();
    await waitFor(() => expect(button(t("recipe.save"))).not.toBeDisabled());
    await fireEvent.press(button(t("recipe.save")));
    expect(Alert.alert).toHaveBeenCalledWith(
      t("recipe.fixesTitle"),
      t("recipe.fixesMessage"),
      expect.any(Array),
    );
    await act(async () => pressAlert(t("recipe.save")));

    await waitFor(async () => {
      const stored = await store.get(1);
      expect(stored?.parsed).toMatchObject({ status: "ok", fixes: [] });
    });
    const stored = await store.get(1);
    if (stored?.parsed.status !== "ok") throw new Error("não salvou");
    expect(stored.parsed.recipe.hops[0]?.timing.minute).toBe(60);
  });
});

describe("sair do editor", () => {
  it("com mudanças, pergunta; descartar sai", async () => {
    const { db } = await freshDatabase();
    await renderRecipes("/recipes", async () => db);
    await fireEvent.press(await screen.findByText(t("recipes.new")));
    await fireEvent.changeText(
      await screen.findByLabelText(t("recipe.name")),
      "Rascunho",
    );

    await act(async () => router.back());
    expect(Alert.alert).toHaveBeenCalledWith(
      t("recipe.discardTitle"),
      t("recipe.discardMessage"),
      expect.any(Array),
    );
    expect(screen).toHavePathname("/recipes/edit");

    await act(async () => pressAlert(t("recipe.discard")));
    await waitFor(() => expect(screen).toHavePathname("/recipes"));
  });

  it("sem mudanças, sai sem perguntar", async () => {
    const { db } = await freshDatabase();
    await renderRecipes("/recipes", async () => db);
    await fireEvent.press(await screen.findByText(t("recipes.new")));
    await screen.findByLabelText(t("recipe.name"));

    await act(async () => router.back());
    await waitFor(() => expect(screen).toHavePathname("/recipes"));
    expect(Alert.alert).not.toHaveBeenCalled();
  });
});

describe("duplicar e excluir", () => {
  it("dois toques em Duplicar criam uma cópia só, que é aberta", async () => {
    const { db, store } = await freshDatabase();
    await store.create(sample());
    const held = heldInsert(db);
    await renderRecipes("/recipes/1", async () => held.db);

    const duplicate = await screen.findByText(t("recipe.duplicate"));
    await fireEvent.press(duplicate);
    await fireEvent.press(duplicate);
    await act(async () => held.release());

    await waitFor(() => expect(screen).toHavePathname("/recipes/2"));
    expect(
      await screen.findByText(`Pilsen da casa${t("recipe.copySuffix")}`),
    ).toBeTruthy();
    expect(await store.list()).toHaveLength(2);
  });

  it("excluir pede confirmação; cancelar mantém, confirmar exclui e vai para a lista", async () => {
    const { db, store } = await freshDatabase();
    await store.create(sample());
    await renderRecipes("/recipes/1", async () => db);

    await fireEvent.press(await screen.findByText(t("recipe.delete")));
    await act(async () => pressAlert(t("recipe.cancel")));
    expect(await store.list()).toHaveLength(1);

    await fireEvent.press(screen.getByText(t("recipe.delete")));
    await act(async () => pressAlert(t("recipe.delete")));
    await waitFor(() => expect(screen).toHavePathname("/recipes"));
    expect(await store.list()).toHaveLength(0);
    expect(await screen.findByText(t("recipes.empty"))).toBeTruthy();
  });
});

describe("receitas que não podem ser editadas e ids ruins", () => {
  it("newer e damaged aparecem na lista com o aviso", async () => {
    const { db } = await freshDatabase();
    await insertRaw(db, NEWER);
    await insertRaw(db, DAMAGED);
    await renderRecipes("/recipes", async () => db);
    expect(await screen.findByText(t("recipes.newer"))).toBeTruthy();
    expect(screen.getByText(t("recipes.damaged"))).toBeTruthy();
  });

  it.each([
    ["newer", NEWER, "recipe.newerExplanation"],
    ["damaged", DAMAGED, "recipe.damagedExplanation"],
  ] as const)("%s só pode ser excluída", async (_label, data, key) => {
    const { db } = await freshDatabase();
    await insertRaw(db, data);
    await renderRecipes("/recipes/1", async () => db);
    expect(await screen.findByText(t(key))).toBeTruthy();
    expect(screen.getByText(t("recipe.delete"))).toBeTruthy();
    expect(screen.queryByText(t("recipe.edit"))).toBeNull();
    expect(screen.queryByText(t("recipe.duplicate"))).toBeNull();
  });

  it.each(["/recipes/abc", "/recipes/99", "/recipes/1.5"])(
    "%s → receita não encontrada",
    async (url) => {
      const { db } = await freshDatabase();
      await renderRecipes(url, async () => db);
      expect(await screen.findByText(t("recipe.notFound"))).toBeTruthy();
    },
  );

  it.each([
    ["id inválido", "/recipes/edit?id=abc", "recipe.notFound"],
    ["id vazio", "/recipes/edit?id=", "recipe.notFound"],
    ["id inexistente", "/recipes/edit?id=99", "recipe.notFound"],
    ["newer", "/recipes/edit?id=1", "recipe.notEditable"],
    ["damaged", "/recipes/edit?id=2", "recipe.notEditable"],
  ] as const)(
    "editor com %s não abre o modo criar",
    async (_label, url, key) => {
      const { db, store } = await freshDatabase();
      await insertRaw(db, NEWER);
      await insertRaw(db, DAMAGED);
      await renderRecipes(url, async () => db);
      expect(await screen.findByText(t(key))).toBeTruthy();
      expect(screen.queryByText(t("recipe.save"))).toBeNull();
      expect(screen.queryByLabelText(t("recipe.name"))).toBeNull();
      expect(await store.list()).toHaveLength(2);
    },
  );
});

describe("abertura do banco", () => {
  it("erro comum: mensagem e Tentar de novo", async () => {
    const { db } = await freshDatabase();
    let attempts = 0;
    await renderRecipes("/recipes", async () => {
      attempts += 1;
      if (attempts === 1) throw new Error("falhou");
      return db;
    });
    expect(await screen.findByText(t("recipes.openError"))).toBeTruthy();
    await fireEvent.press(screen.getByText(t("recipes.retry")));
    expect(await screen.findByText(t("recipes.empty"))).toBeTruthy();
  });

  it("banco de versão mais nova: explica e não oferece nada", async () => {
    await renderRecipes("/recipes", async () => {
      throw new NewerDatabaseError(9);
    });
    expect(await screen.findByText(t("recipes.newerDatabase"))).toBeTruthy();
    expect(screen.queryByText(t("recipes.retry"))).toBeNull();
    expect(screen.queryByText(t("recipes.new"))).toBeNull();
  });
});
