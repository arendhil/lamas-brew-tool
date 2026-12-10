// i18n sem dependência de React/Expo (regra de pureza no eslint.config.js).
// Por enquanto só pt-BR; um 2º idioma entra com expo-localization.
import { ptBR } from "./pt-BR";

export type MessageKey = keyof typeof ptBR;
export type MessageParams = Readonly<Record<string, string | number>>;

const PLACEHOLDER = /\{(\w+)\}/g;

/**
 * Devolve o texto da chave, trocando `{nome}` pelos parâmetros numa única passada.
 * Um parâmetro que não foi informado continua visível como `{nome}`, para o erro aparecer na tela.
 * Os valores entram literalmente: `$&` não é interpretado e `{x}` dentro de um valor não é trocado de novo.
 */
export function t(key: MessageKey, params?: MessageParams): string {
  const template: string = ptBR[key];
  if (!params) return template;
  return template.replace(PLACEHOLDER, (placeholder: string, name: string) =>
    Object.hasOwn(params, name) ? String(params[name]) : placeholder,
  );
}
