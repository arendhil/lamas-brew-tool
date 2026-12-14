// Adaptador da interface `Database` com o node:sqlite do próprio Node (tarefas 0015 e 0016). Só para
// testes: uma regra do ESLint impede que qualquer outro arquivo de src/ fora dos testes importe este
// módulo ou `node:*`, para ele nunca entrar no bundle do app.
import { DatabaseSync } from "node:sqlite";

import type { Database, SqlExecutor, SqlValue } from "./database";

/** Banco em memória (padrão) ou o `DatabaseSync` dado. */
export function nodeDatabase(sqlite = new DatabaseSync(":memory:")): Database {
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
