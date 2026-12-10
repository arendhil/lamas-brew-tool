/** @jest-environment node */
import { t } from "./index";

describe("t", () => {
  it("devolve o texto da chave", () => {
    expect(t("home.about")).toBe("Sobre");
  });

  it("interpola um parâmetro", () => {
    expect(t("about.version", { version: "1.2.3" })).toBe("Versão 1.2.3");
  });

  it("aceita número como parâmetro", () => {
    expect(t("about.version", { version: 2 })).toBe("Versão 2");
  });

  it("mantém {nome} visível quando o parâmetro falta", () => {
    expect(t("about.version", {})).toBe("Versão {version}");
  });

  it("não interpreta $& no valor", () => {
    expect(t("about.version", { version: "$&" })).toBe("Versão $&");
  });

  it("não reinterpola {x} que vem dentro de um valor", () => {
    expect(t("about.version", { version: "{version}" })).toBe(
      "Versão {version}",
    );
  });
});
