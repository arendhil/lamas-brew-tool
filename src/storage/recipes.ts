// Receitas no banco local (tarefa 0015). Cada linha guarda a receita inteira em JSON, com a data da última
// edição em epoch ms (UTC). Nada inválido é gravado: `create` e `update` validam antes.
// Duplicar não é operação de banco: `copyRecipe` (src/brewing/recipe.ts) seguido de `create`.
import {
  parseRecipe,
  validateRecipe,
  type ParsedRecipe,
  type Recipe,
} from "@/brewing";

import type { Database } from "./database";

export type RecipeSummary = {
  readonly id: number;
  readonly updatedAt: number;
  readonly status: ParsedRecipe["status"];
  /** Nome e estilo, quando a receita é legível ("ok"). */
  readonly name?: string;
  readonly style?: string;
};

export type StoredRecipe = {
  readonly id: number;
  readonly updatedAt: number;
  readonly parsed: ParsedRecipe;
};

export class RecipeNotFoundError extends Error {
  constructor(readonly id: number) {
    super(`Receita ${id} não encontrada`);
    this.name = "RecipeNotFoundError";
  }
}

export class InvalidRecipeError extends Error {
  constructor(readonly fields: readonly string[]) {
    super(`Receita inválida: ${fields.join(", ")}`);
    this.name = "InvalidRecipeError";
  }
}

const MAX_ID_DIGITS = 15;
const ID_PATTERN = new RegExp(`^[1-9]\\d{0,${MAX_ID_DIGITS - 1}}$`);

/** Id vindo de uma rota (deep link): só inteiro positivo, sem sinal, espaço, ponto ou expoente. */
export function parseRecipeId(text: string | undefined): number | undefined {
  return text !== undefined && ID_PATTERN.test(text) ? Number(text) : undefined;
}

type Row = { id: number | bigint; updated_at: number | bigint; data: string };

function serialize(recipe: Recipe): string {
  const errors = validateRecipe(recipe);
  if (errors.length > 0) throw new InvalidRecipeError(errors);
  return JSON.stringify(recipe);
}

export type RecipeStore = {
  list(): Promise<RecipeSummary[]>;
  get(id: number): Promise<StoredRecipe | undefined>;
  create(recipe: Recipe): Promise<number>;
  update(id: number, recipe: Recipe): Promise<void>;
  remove(id: number): Promise<void>;
};

/** `now` devolve o instante em epoch ms; injetável nos testes. */
export function createRecipeStore(
  db: Database,
  now: () => number = Date.now,
): RecipeStore {
  return {
    async list() {
      const rows = await db.all<Row>(
        "SELECT id, updated_at, data FROM recipes ORDER BY updated_at DESC, id DESC",
      );
      return rows.map((row) => {
        const parsed = parseRecipe(row.data);
        const base = {
          id: Number(row.id),
          updatedAt: Number(row.updated_at),
          status: parsed.status,
        };
        return parsed.status === "ok"
          ? { ...base, name: parsed.recipe.name, style: parsed.recipe.style }
          : base;
      });
    },

    async get(id) {
      const row = await db.first<Row>(
        "SELECT id, updated_at, data FROM recipes WHERE id = ?",
        [id],
      );
      if (row === undefined) return undefined;
      return {
        id: Number(row.id),
        updatedAt: Number(row.updated_at),
        parsed: parseRecipe(row.data),
      };
    },

    async create(recipe) {
      const data = serialize(recipe);
      const result = await db.run(
        "INSERT INTO recipes (updated_at, data) VALUES (?, ?)",
        [now(), data],
      );
      return result.lastInsertId;
    },

    async update(id, recipe) {
      const data = serialize(recipe);
      const result = await db.run(
        "UPDATE recipes SET updated_at = ?, data = ? WHERE id = ?",
        [now(), data, id],
      );
      if (result.changes === 0) throw new RecipeNotFoundError(id);
    },

    async remove(id) {
      const result = await db.run("DELETE FROM recipes WHERE id = ?", [id]);
      if (result.changes === 0) throw new RecipeNotFoundError(id);
    },
  };
}
