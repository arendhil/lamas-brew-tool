// Acesso ao banco local (tarefa 0015). A interface é pequena de propósito: no app ela é implementada com
// expo-sqlite (expo-database.ts); nos testes, com o node:sqlite do próprio Node. Por isso:
// - só parâmetros posicionais ("?"), que os dois motores tratam igual;
// - ids e contagens sempre como `number` (o node:sqlite pode devolver bigint);
// - migrações e `user_version` numa única transação exclusiva.
// Este arquivo não importa o Expo nem o Node.

export type SqlValue = string | number | null;

export type RunResult = {
  readonly changes: number;
  readonly lastInsertId: number;
};

export interface SqlExecutor {
  run(sql: string, params?: readonly SqlValue[]): Promise<RunResult>;
  all<T>(sql: string, params?: readonly SqlValue[]): Promise<T[]>;
  first<T>(sql: string, params?: readonly SqlValue[]): Promise<T | undefined>;
}

export interface Database extends SqlExecutor {
  /** Executa `task` numa transação exclusiva; desfaz tudo se `task` lançar erro. */
  exclusiveTransaction(task: (tx: SqlExecutor) => Promise<void>): Promise<void>;
}

/**
 * Migrações do banco. A posição i leva o banco da versão i para a i + 1 (`PRAGMA user_version`).
 * A receita é um documento JSON com versão própria: campo novo na receita não precisa de migração.
 */
export const MIGRATIONS: readonly string[] = [
  `CREATE TABLE recipes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    updated_at INTEGER NOT NULL,
    data TEXT NOT NULL
  )`,
  // Tarefa 0017: estado do app em chave/valor (a brassagem ativa fica em `active_brew`).
  `CREATE TABLE app_state (
    key TEXT PRIMARY KEY,
    updated_at INTEGER NOT NULL,
    data TEXT NOT NULL
  )`,
];

export class NewerDatabaseError extends Error {
  constructor(readonly version: number) {
    super(
      `Banco na versão ${version}, mais nova que a do app (${MIGRATIONS.length})`,
    );
    this.name = "NewerDatabaseError";
  }
}

async function userVersion(db: SqlExecutor): Promise<number> {
  const row = await db.first<{ user_version: number | bigint }>(
    "PRAGMA user_version",
  );
  return Number(row?.user_version ?? 0);
}

/** Aplica as migrações pendentes. Recusa um banco de versão mais nova que a conhecida. */
export async function migrate(db: Database): Promise<number> {
  let version = 0;
  await db.exclusiveTransaction(async (tx) => {
    version = await userVersion(tx);
    if (version > MIGRATIONS.length) throw new NewerDatabaseError(version);
    for (; version < MIGRATIONS.length; version += 1) {
      const sql = MIGRATIONS[version];
      if (sql === undefined) break;
      await tx.run(sql);
    }
    // PRAGMA não aceita parâmetro; o valor é um inteiro calculado aqui, nunca vindo de fora.
    await tx.run(`PRAGMA user_version = ${MIGRATIONS.length}`);
  });
  return version;
}

/**
 * Abre o banco uma vez só (tarefa 0016): chamadas seguidas, inclusive em paralelo, recebem a mesma
 * promessa, então `migrate` não roda duas vezes. Se a abertura falhar, a próxima chamada tenta de novo.
 */
export function memoizeOpen(
  open: () => Promise<Database>,
): () => Promise<Database> {
  let pending: Promise<Database> | undefined;
  return () => {
    if (pending === undefined) {
      const attempt = open();
      pending = attempt;
      attempt.catch(() => {
        if (pending === attempt) pending = undefined;
      });
    }
    return pending;
  };
}
