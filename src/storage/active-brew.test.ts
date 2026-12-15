/** @jest-environment node */
import { DatabaseSync } from "node:sqlite";

import { newRecipe, startBrew, type BrewSession } from "@/brewing";

import {
  ActiveBrewExistsError,
  NoActiveBrewError,
  createActiveBrewStore,
} from "./active-brew";
import { migrate } from "./database";
import { nodeDatabase } from "./node-database";
import { createRecipeStore } from "./recipes";

function session(name = "Pale Ale"): BrewSession {
  return startBrew({ ...newRecipe(), name }, 1, false);
}

async function setup() {
  const db = nodeDatabase();
  await migrate(db);
  return { db, brews: createActiveBrewStore(db, () => 5_000) };
}

describe("migração 1 → 2", () => {
  it("cria app_state e preserva as receitas já gravadas", async () => {
    const sqlite = new DatabaseSync(":memory:");
    sqlite.exec(
      "CREATE TABLE recipes (id INTEGER PRIMARY KEY AUTOINCREMENT, updated_at INTEGER NOT NULL, data TEXT NOT NULL)",
    );
    sqlite.exec("PRAGMA user_version = 1");
    const db = nodeDatabase(sqlite);
    const recipes = createRecipeStore(db);
    // Grava antes da migração 2, como um app que já tinha receitas.
    const id = await recipes.create({ ...newRecipe(), name: "Antiga" });
    expect(await migrate(db)).toBe(2);
    const stored = await recipes.get(id);
    expect(stored?.parsed.status === "ok" && stored.parsed.recipe.name).toBe(
      "Antiga",
    );
    await createActiveBrewStore(db).start(session());
    expect((await createActiveBrewStore(db).get())?.status).toBe("ok");
  });
});

describe("createActiveBrewStore", () => {
  it("sem brassagem, get devolve undefined e clear não faz nada", async () => {
    const { brews } = await setup();
    expect(await brews.get()).toBeUndefined();
    await expect(brews.clear()).resolves.toBeUndefined();
  });

  it("start, get, save e clear", async () => {
    const { brews } = await setup();
    const s = session();
    await brews.start(s);
    expect(await brews.get()).toEqual({ status: "ok", session: s });
    const changed = { ...s, keepAwake: true };
    await brews.save(changed);
    expect(await brews.get()).toEqual({ status: "ok", session: changed });
    await brews.clear();
    expect(await brews.get()).toBeUndefined();
  });

  it("recusa um segundo start sem mudar a brassagem ativa", async () => {
    const { brews } = await setup();
    const first = session("Primeira");
    await brews.start(first);
    await expect(brews.start(session("Segunda"))).rejects.toBeInstanceOf(
      ActiveBrewExistsError,
    );
    expect(await brews.get()).toEqual({ status: "ok", session: first });
  });

  it("save sem brassagem ativa é erro e não cria nada", async () => {
    const { brews } = await setup();
    await expect(brews.save(session())).rejects.toBeInstanceOf(
      NoActiveBrewError,
    );
    expect(await brews.get()).toBeUndefined();
  });

  it("lê uma sessão danificada como damaged, e clear a apaga", async () => {
    const { db, brews } = await setup();
    await db.run(
      "INSERT INTO app_state (key, updated_at, data) VALUES ('active_brew', 1, '{')",
    );
    expect(await brews.get()).toEqual({ status: "damaged" });
    await brews.clear();
    expect(await brews.get()).toBeUndefined();
  });
});
