/** @jest-environment node */
// Configuração de build e publicação (tarefa 0019): o app novo substitui o publicado em 2016, então precisa do
// mesmo identificador e de uma versão maior. As credenciais ficam no EAS, nunca no repositório.
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(__dirname, "..", "..");

function readJson(name: string): Record<string, unknown> {
  return JSON.parse(readFileSync(join(ROOT, name), "utf8")) as Record<
    string,
    unknown
  >;
}

type AppJson = {
  expo: {
    version: string;
    android: {
      package?: string;
      permissions?: string[];
      blockedPermissions?: string[];
    };
  };
};

type EasJson = {
  cli: { appVersionSource?: string; requireCommit?: boolean };
  build: Record<
    string,
    { credentialsSource?: string; autoIncrement?: boolean }
  >;
};

/** Compara versões "a.b.c" parte a parte (como números, não como texto). */
function isNewerVersion(version: string, than: string): boolean {
  const a = version.split(".").map(Number);
  const b = than.split(".").map(Number);
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
    const x = a[i] ?? 0;
    const y = b[i] ?? 0;
    if (x !== y) return x > y;
  }
  return false;
}

const app = readJson("app.json") as unknown as AppJson;
const eas = readJson("eas.json") as unknown as EasJson;

// Do app publicado: lamas-app-src/www/config.xml (widget id e version).
const LEGACY_PACKAGE = "com.ilexgames.LamasBrewTool";
const LEGACY_VERSION = "1.1.4";

describe("comparação de versões", () => {
  it.each([
    ["2.0.0", "1.1.4", true],
    ["10.0.0", "2.0.0", true],
    ["1.1.4", "1.1.4", false],
    ["1.1.3", "1.1.4", false],
    ["1.2", "1.1.4", true],
  ] as const)("%s é maior que %s: %s", (version, than, expected) => {
    expect(isNewerVersion(version, than)).toBe(expected);
  });
});

describe("app.json", () => {
  it("usa o identificador do app publicado, para ser uma atualização", () => {
    expect(app.expo.android.package).toBe(LEGACY_PACKAGE);
  });

  it("tem versão maior que a publicada", () => {
    expect(isNewerVersion(app.expo.version, LEGACY_VERSION)).toBe(true);
  });

  it("bloqueia o microfone e pede o alarme exato", () => {
    expect(app.expo.android.blockedPermissions).toContain(
      "android.permission.RECORD_AUDIO",
    );
    expect(app.expo.android.permissions).toContain(
      "android.permission.SCHEDULE_EXACT_ALARM",
    );
  });
});

describe("eas.json", () => {
  it("guarda o número de versão no EAS e só builda o que está commitado", () => {
    expect(eas.cli.appVersionSource).toBe("remote");
    expect(eas.cli.requireCommit).toBe(true);
    expect(eas.build.production?.autoIncrement).toBe(true);
  });

  it("nenhum perfil lê credenciais locais", () => {
    for (const profile of Object.values(eas.build)) {
      expect(profile.credentialsSource).not.toBe("local");
    }
  });
});

it(".gitignore cobre credenciais e chaves", () => {
  const lines = readFileSync(join(ROOT, ".gitignore"), "utf8")
    .split(/\r?\n/)
    .map((line) => line.trim());
  for (const pattern of ["credentials.json", "*.keystore", "*.jks"]) {
    expect(lines).toContain(pattern);
  }
});
