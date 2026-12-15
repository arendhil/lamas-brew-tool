// Brassagem ativa no banco local (tarefa 0017): a linha `active_brew` da tabela `app_state`, com a sessão em
// JSON. Uma brassagem por vez vem da chave primária: `start` só insere (nunca sobrescreve) e recusa se já
// houver uma; `save` só atualiza a que existe.
import {
  parseBrewSession,
  type BrewSession,
  type ParsedBrewSession,
} from "@/brewing";

import type { Database } from "./database";

const KEY = "active_brew";

export class ActiveBrewExistsError extends Error {
  constructor() {
    super("Já há uma brassagem em andamento");
    this.name = "ActiveBrewExistsError";
  }
}

export class NoActiveBrewError extends Error {
  constructor() {
    super("Nenhuma brassagem em andamento");
    this.name = "NoActiveBrewError";
  }
}

export type ActiveBrewStore = {
  /** A brassagem ativa lida do banco, ou undefined se não houver. */
  get(): Promise<ParsedBrewSession | undefined>;
  start(session: BrewSession): Promise<void>;
  save(session: BrewSession): Promise<void>;
  /** Apaga a brassagem ativa, inclusive uma danificada. Sem brassagem, não faz nada. */
  clear(): Promise<void>;
};

/** `now` devolve o instante em epoch ms; injetável nos testes. */
export function createActiveBrewStore(
  db: Database,
  now: () => number = Date.now,
): ActiveBrewStore {
  return {
    async get() {
      const row = await db.first<{ data: string }>(
        "SELECT data FROM app_state WHERE key = ?",
        [KEY],
      );
      return row === undefined ? undefined : parseBrewSession(row.data);
    },

    async start(session) {
      const data = JSON.stringify(session);
      await db.exclusiveTransaction(async (tx) => {
        const existing = await tx.first<{ key: string }>(
          "SELECT key FROM app_state WHERE key = ?",
          [KEY],
        );
        if (existing !== undefined) throw new ActiveBrewExistsError();
        await tx.run(
          "INSERT INTO app_state (key, updated_at, data) VALUES (?, ?, ?)",
          [KEY, now(), data],
        );
      });
    },

    async save(session) {
      const result = await db.run(
        "UPDATE app_state SET updated_at = ?, data = ? WHERE key = ?",
        [now(), JSON.stringify(session), KEY],
      );
      if (result.changes === 0) throw new NoActiveBrewError();
    },

    async clear() {
      await db.run("DELETE FROM app_state WHERE key = ?", [KEY]);
    },
  };
}
