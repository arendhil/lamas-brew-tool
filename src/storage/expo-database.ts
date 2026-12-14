// Implementação da interface `Database` com expo-sqlite (tarefa 0015). Módulo nativo: não roda no Jest e
// é usado pelas telas a partir da tarefa 0016.
import * as SQLite from "expo-sqlite";

import {
  memoizeOpen,
  migrate,
  type Database,
  type SqlExecutor,
  type SqlValue,
} from "./database";

const DATABASE_NAME = "recipes.db";

function executor(db: SQLite.SQLiteDatabase): SqlExecutor {
  return {
    async run(sql, params = []) {
      const result = await db.runAsync(sql, [...params] as SqlValue[]);
      return {
        changes: Number(result.changes),
        lastInsertId: Number(result.lastInsertRowId),
      };
    },
    all: <T>(sql: string, params: readonly SqlValue[] = []) =>
      db.getAllAsync<T>(sql, [...params]),
    async first<T>(sql: string, params: readonly SqlValue[] = []) {
      return (await db.getFirstAsync<T>(sql, [...params])) ?? undefined;
    },
  };
}

async function openAndMigrate(): Promise<Database> {
  const db = await SQLite.openDatabaseAsync(DATABASE_NAME);
  const database: Database = {
    ...executor(db),
    exclusiveTransaction: (task) =>
      db.withExclusiveTransactionAsync((txn) => task(executor(txn))),
  };
  await migrate(database);
  return database;
}

/** Abre o banco das receitas e aplica as migrações pendentes, uma vez só por execução do app (0016). */
export const openDatabase = memoizeOpen(openAndMigrate);
