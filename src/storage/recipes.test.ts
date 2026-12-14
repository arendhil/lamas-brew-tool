/** @jest-environment node */
// O banco de teste é o node:sqlite em memória, atrás da mesma interface `Database` do app. O adaptador fica
// aqui dentro, para nunca entrar no bundle do app (tarefa 0015).
import { DatabaseSync } from "node:sqlite";

import { copyRecipe, newRecipe, type Recipe } from "@/brewing";

import {
  MIGRATIONS,
  NewerDatabaseError,
  migrate,
  type Database,
  type SqlExecutor,
  type SqlValue,
} from "./database";
import {
  InvalidRecipeError,
  RecipeNotFoundError,
  createRecipeStore,
  parseRecipeId,
} from "./recipes";

function nodeDatabase(sqlite = new DatabaseSync(":memory:")): Database {
  const executor: SqlExecutor = {
    async run(sql, params: readonly SqlValue[] = []) {
      const result = sqlite.prepare(sql).run(...params);
      return {
        changes: Number(result.changes),
        lastInsertId: Number(result.lastInsertRowid),
      };
    },
    async all<T>(sql: string, params: readonly SqlValue[] = []) {
      return sqlite.prepare(sql).all(...params) as T[];
    },
    async first<T>(sql: string, params: readonly SqlValue[] = []) {
      return sqlite.prepare(sql).get(...params) as T | undefined;
    },
  };
  return {
    ...executor,
    async exclusiveTransaction(task) {
      sqlite.exec("BEGIN EXCLUSIVE");
      try {
        await task(executor);
        sqlite.exec("COMMIT");
      } catch (error) {
        sqlite.exec("ROLLBACK");
        throw error;
      }
    },
  };
}

function sample(name = "Pilsen da casa"): Recipe {
  return {
    ...newRecipe(),
    name,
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
  };
}

async function setup() {
  const db = nodeDatabase();
  await migrate(db);
  let clock = 1_000;
  const store = createRecipeStore(db, () => clock);
  return {
    db,
    store,
    tick(ms = 1_000) {
      clock += ms;
    },
  };
}

describe("migrate", () => {
  it("cria a tabela e grava a versão", async () => {
    const db = nodeDatabase();
    expect(await migrate(db)).toBe(MIGRATIONS.length);
    const version = await db.first<{ user_version: number }>(
      "PRAGMA user_version",
    );
    expect(version?.user_version).toBe(1);
    const tables = await db.all<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'recipes'",
    );
    expect(tables).toHaveLength(1);
  });

  it("é idempotente e não apaga dados", async () => {
    const { db, store } = await setup();
    await store.create(sample());
    await migrate(db);
    expect(await store.list()).toHaveLength(1);
  });

  it("recusa banco de versão mais nova, sem alterá-lo", async () => {
    const sqlite = new DatabaseSync(":memory:");
    sqlite.exec("PRAGMA user_version = 99");
    await expect(migrate(nodeDatabase(sqlite))).rejects.toBeInstanceOf(
      NewerDatabaseError,
    );
    expect(sqlite.prepare("PRAGMA user_version").get()).toEqual({
      user_version: 99,
    });
  });

  it("desfaz a transação quando uma migração falha", async () => {
    const sqlite = new DatabaseSync(":memory:");
    sqlite.exec("CREATE TABLE recipes (x)"); // conflita com a migração 1
    await expect(migrate(nodeDatabase(sqlite))).rejects.toThrow();
    expect(sqlite.prepare("PRAGMA user_version").get()).toEqual({
      user_version: 0,
    });
  });
});

describe("createRecipeStore", () => {
  it("cria e lê a receita", async () => {
    const { store } = await setup();
    const id = await store.create(sample());
    expect(id).toBe(1);
    expect(await store.get(id)).toEqual({
      id,
      updatedAt: 1_000,
      parsed: { status: "ok", recipe: sample(), fixes: [] },
    });
  });

  it("get de id inexistente → undefined", async () => {
    const { store } = await setup();
    expect(await store.get(42)).toBeUndefined();
  });

  it("lista pela data de edição, mais recente primeiro", async () => {
    const { store, tick } = await setup();
    const a = await store.create(sample("A"));
    tick();
    const b = await store.create(sample("B"));
    tick();
    await store.update(a, sample("A2"));
    expect(await store.list()).toEqual([
      {
        id: a,
        updatedAt: 3_000,
        status: "ok",
        name: "A2",
        style: "German Pils",
      },
      {
        id: b,
        updatedAt: 2_000,
        status: "ok",
        name: "B",
        style: "German Pils",
      },
    ]);
  });

  it("exclui", async () => {
    const { store } = await setup();
    const id = await store.create(sample());
    await store.remove(id);
    expect(await store.get(id)).toBeUndefined();
    expect(await store.list()).toEqual([]);
  });

  it("update e remove de id inexistente → RecipeNotFoundError", async () => {
    const { store } = await setup();
    await expect(store.update(7, sample())).rejects.toBeInstanceOf(
      RecipeNotFoundError,
    );
    await expect(store.remove(7)).rejects.toBeInstanceOf(RecipeNotFoundError);
  });

  it("recusa receita inválida e não grava nada", async () => {
    const { store } = await setup();
    const id = await store.create(sample());
    await expect(store.create(newRecipe())).rejects.toBeInstanceOf(
      InvalidRecipeError,
    );
    await expect(
      store.update(id, { ...sample("mudou"), batchLiters: Number.NaN }),
    ).rejects.toEqual(new InvalidRecipeError(["batchLiters"]));
    const list = await store.list();
    expect(list).toHaveLength(1);
    expect(list[0]?.name).toBe("Pilsen da casa");
  });

  it("linhas danificadas ou de versão futura aparecem com o status, sem derrubar as outras", async () => {
    const { db, store } = await setup();
    const ok = await store.create(sample());
    const broken = await db.run(
      "INSERT INTO recipes (updated_at, data) VALUES (?, ?)",
      [500, "{ quebrado"],
    );
    const future = await db.run(
      "INSERT INTO recipes (updated_at, data) VALUES (?, ?)",
      [400, JSON.stringify({ ...sample(), formatVersion: 2 })],
    );
    expect(await store.list()).toEqual([
      {
        id: ok,
        updatedAt: 1_000,
        status: "ok",
        name: "Pilsen da casa",
        style: "German Pils",
      },
      { id: broken.lastInsertId, updatedAt: 500, status: "damaged" },
      { id: future.lastInsertId, updatedAt: 400, status: "newer" },
    ]);
    expect((await store.get(future.lastInsertId))?.parsed).toEqual({
      status: "newer",
      version: 2,
    });
    await store.remove(broken.lastInsertId);
    expect(await store.list()).toHaveLength(2);
  });

  it("duplicar = copyRecipe + create, com id novo", async () => {
    const { store } = await setup();
    const id = await store.create(sample());
    const stored = await store.get(id);
    if (stored?.parsed.status !== "ok") throw new Error("receita ilegível");
    const copyId = await store.create(
      copyRecipe(stored.parsed.recipe, " (cópia)"),
    );
    expect(copyId).not.toBe(id);
    const copy = await store.get(copyId);
    expect(copy?.parsed.status === "ok" && copy.parsed.recipe.name).toBe(
      "Pilsen da casa (cópia)",
    );
  });
});

describe("parseRecipeId", () => {
  it.each([
    ["1", 1],
    ["42", 42],
    ["999999999999999", 999_999_999_999_999],
  ])("%s → %d", (text, id) => {
    expect(parseRecipeId(text)).toBe(id);
  });

  it.each([
    undefined,
    "",
    "0",
    "01",
    "-1",
    "+1",
    "abc",
    "1e3",
    "1.5",
    " 1",
    "1 ",
    "0x10",
    "1000000000000000",
  ])("%p → undefined", (text) => {
    expect(parseRecipeId(text)).toBeUndefined();
  });
});
