/** @jest-environment node */
// Todo arquivo de código de src/ tem de ser citado, pelo caminho, em docs/arquitetura/ (tarefa 0012).
// O teste não confere se o diagrama está certo, só se o módulo foi lembrado.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";

const ROOT = join(__dirname, "..", "..");
const SRC = join(ROOT, "src");
const DOCS = join(ROOT, "docs", "arquitetura");
const MIN_MODULES = 20;

/** Arquivos que não precisam ser citados (caminho relativo à raiz, com "/"). */
const EXCEPTIONS: readonly string[] = [];

function toRepoPath(absolute: string): string {
  return relative(ROOT, absolute).split(sep).join("/");
}

function sourceModules(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      return entry.name === "__tests__" ? [] : sourceModules(full);
    }
    const isCode = /\.tsx?$/.test(entry.name);
    const isTest = /\.test\.tsx?$/.test(entry.name);
    return isCode && !isTest ? [toRepoPath(full)] : [];
  });
}

function docsText(): string {
  return readdirSync(DOCS)
    .filter((name) => name.endsWith(".md"))
    .map((name) => readFileSync(join(DOCS, name), "utf8"))
    .join("\n");
}

/** Caminhos que não aparecem literalmente no texto e não estão nas exceções. */
function missingModules(
  modules: readonly string[],
  text: string,
  exceptions: readonly string[] = EXCEPTIONS,
): string[] {
  return modules.filter(
    (path) => !exceptions.includes(path) && !text.includes(path),
  );
}

describe("documentação de arquitetura", () => {
  it("a pasta e o índice existem", () => {
    expect(existsSync(DOCS)).toBe(true);
    expect(existsSync(join(DOCS, "README.md"))).toBe(true);
  });

  it("encontra os módulos de src/, com caminhos em /", () => {
    const modules = sourceModules(SRC);
    expect(modules.length).toBeGreaterThanOrEqual(MIN_MODULES);
    expect(modules.every((path) => path.startsWith("src/"))).toBe(true);
    expect(modules.some((path) => path.includes("\\"))).toBe(false);
  });

  it("todo módulo de src/ é citado pelo caminho", () => {
    expect(missingModules(sourceModules(SRC), docsText())).toEqual([]);
  });

  it("detecta um módulo ausente", () => {
    const modules = ["src/brewing/mash.ts", "src/brewing/ibu.ts"];
    expect(missingModules(modules, "src/brewing/ibu.ts", [])).toEqual([
      "src/brewing/mash.ts",
    ]);
    expect(
      missingModules(modules, "src/brewing/ibu.ts src/brewing/mash.ts", []),
    ).toEqual([]);
    expect(missingModules(["src/brewing/mash.ts"], "mash", [])).toEqual([
      "src/brewing/mash.ts",
    ]);
  });
});
