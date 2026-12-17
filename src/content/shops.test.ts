/** @jest-environment node */
// Os links esperados estão escritos à mão, copiados da mensagem do usuário de 2026-12-17 (tarefa 0020): um dígito
// trocado nos dados faz o teste falhar.
import { SHOPS, phoneDigits, shopActions, type Shop } from "./shops";

function shopNamed(name: string): Shop {
  const shop = SHOPS.find((s) => s.name === name);
  if (shop === undefined) throw new Error(`loja ${name} ausente`);
  return shop;
}

function urls(name: string): Record<string, string> {
  return Object.fromEntries(
    shopActions(shopNamed(name)).map((action) => [action.kind, action.url]),
  );
}

describe("lojas", () => {
  it("são a loja virtual, Campinas e São Paulo (Belo Horizonte fechou)", () => {
    expect(SHOPS.map((s) => s.name)).toEqual([
      "Loja virtual",
      "Campinas",
      "São Paulo",
    ]);
  });

  it("a loja virtual só tem o site, em https", () => {
    expect(shopActions(shopNamed("Loja virtual"))).toEqual([
      {
        kind: "site",
        value: "lamasbrewshop.com.br",
        url: "https://lamasbrewshop.com.br",
      },
    ]);
  });

  it("Campinas", () => {
    expect(urls("Campinas")).toEqual({
      map: "https://www.google.com/maps/search/?api=1&query=Rua%20Presidente%20Wenceslau%2C%2035%2C%20Jd.%20Flamboyant%2C%2013090-509%2C%20Campinas-SP",
      phone: "tel:+551932573220",
      whatsApp: "https://wa.me/5519998106557",
      email: "mailto:campinas@lamasbrewshop.com.br",
    });
  });

  it("São Paulo (o WhatsApp é o mesmo de Campinas)", () => {
    expect(urls("São Paulo")).toEqual({
      map: "https://www.google.com/maps/search/?api=1&query=Rua%20Fabia%2C%20383%2C%20Vila%20Romana%2C%2005051-030%2C%20S%C3%A3o%20Paulo-SP",
      phone: "tel:+5511985552581",
      whatsApp: "https://wa.me/5519998106557",
      email: "mailto:sampa@lamasbrewshop.com.br",
    });
  });

  it("mostra os telefones como a Lamas enviou", () => {
    expect(
      shopActions(shopNamed("Campinas")).map((action) => action.value),
    ).toEqual([
      "Rua Presidente Wenceslau, 35, Jd. Flamboyant, 13090-509, Campinas-SP",
      "(19) 3257-3220",
      "(19) 99810-6557",
      "campinas@lamasbrewshop.com.br",
    ]);
  });
});

describe("phoneDigits", () => {
  it.each([
    ["(19) 3257-3220", "1932573220"],
    ["(11) 98555-2581", "11985552581"],
  ])("%s → %s", (phone, digits) => {
    expect(phoneDigits(phone)).toBe(digits);
  });

  it.each(["3257-3220", "(19) 3257-322", "+55 (19) 3257-3220"])(
    "recusa %s (sem 10 ou 11 dígitos)",
    (phone) => {
      expect(() => phoneDigits(phone)).toThrow("telefone inválido");
    },
  );
});
