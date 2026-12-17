// Lojas da Lamas Brew Shop (tarefa 0020): dados enviados pelo usuário em 2026-12-17 e os links que a tela abre.
// Sem React: a tela só percorre a lista de `shopActions`. Endereços e nomes são dados da Lamas; os textos da
// interface (rótulos, horários montados) ficam no i18n.

export type Hours = { readonly open: string; readonly close: string };

export type PhysicalShop = {
  readonly kind: "physical";
  readonly name: string;
  readonly street: string;
  readonly district: string;
  readonly postalCode: string;
  readonly city: string;
  readonly weekdays: Hours;
  readonly saturday: Hours;
  /** Abre em feriados? */
  readonly holidays: boolean;
  /** Como a Lamas enviou, com DDD: "(19) 3257-3220". */
  readonly phone: string;
  readonly whatsApp: string;
  readonly email: string;
};

export type OnlineShop = {
  readonly kind: "online";
  readonly name: string;
  readonly site: string;
};

export type Shop = PhysicalShop | OnlineShop;

export type ShopActionKind = "site" | "map" | "phone" | "whatsApp" | "email";

export type ShopAction = {
  readonly kind: ShopActionKind;
  /** O que a tela mostra. */
  readonly value: string;
  /** O que o toque abre. */
  readonly url: string;
};

export const SHOPS: readonly Shop[] = [
  {
    kind: "online",
    name: "Loja virtual",
    site: "https://lamasbrewshop.com.br",
  },
  {
    kind: "physical",
    name: "Campinas",
    street: "Rua Presidente Wenceslau, 35",
    district: "Jd. Flamboyant",
    postalCode: "13090-509",
    city: "Campinas-SP",
    weekdays: { open: "9:00", close: "18:00" },
    saturday: { open: "9:00", close: "13:00" },
    holidays: false,
    phone: "(19) 3257-3220",
    whatsApp: "(19) 99810-6557",
    email: "campinas@lamasbrewshop.com.br",
  },
  {
    kind: "physical",
    name: "São Paulo",
    street: "Rua Fabia, 383",
    district: "Vila Romana",
    postalCode: "05051-030",
    city: "São Paulo-SP",
    weekdays: { open: "9:00", close: "18:00" },
    saturday: { open: "9:00", close: "13:00" },
    holidays: false,
    phone: "(11) 98555-2581",
    whatsApp: "(19) 99810-6557",
    email: "sampa@lamasbrewshop.com.br",
  },
];

/** Os dígitos de um telefone brasileiro com DDD (10 ou 11); qualquer outra quantidade é erro nos dados. */
export function phoneDigits(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length !== 10 && digits.length !== 11) {
    throw new Error(`telefone inválido: ${phone}`);
  }
  return digits;
}

export function fullAddress(shop: PhysicalShop): string {
  return [shop.street, shop.district, shop.postalCode, shop.city].join(", ");
}

/** As ações de uma loja, na ordem da tela. A loja virtual só tem o site. */
export function shopActions(shop: Shop): readonly ShopAction[] {
  if (shop.kind === "online") {
    return [
      {
        kind: "site",
        value: shop.site.replace(/^https:\/\//, ""),
        url: shop.site,
      },
    ];
  }
  const address = fullAddress(shop);
  return [
    {
      kind: "map",
      value: address,
      url: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`,
    },
    {
      kind: "phone",
      value: shop.phone,
      url: `tel:+55${phoneDigits(shop.phone)}`,
    },
    {
      kind: "whatsApp",
      value: shop.whatsApp,
      url: `https://wa.me/55${phoneDigits(shop.whatsApp)}`,
    },
    { kind: "email", value: shop.email, url: `mailto:${shop.email}` },
  ];
}
