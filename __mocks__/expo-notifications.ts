// Substituto de `expo-notifications` só para os testes (tarefa 0017, plano v2.2). O Jest usa este arquivo no
// lugar do pacote porque ele fica em `__mocks__/`, ao lado de `node_modules`. Os substitutos que o
// `jest-expo` dá ao módulo nativo não devolvem o que a biblioteca espera, então aqui ficam só as funções que
// o app usa no toque numa notificação (src/brew/notification-tap.ts). Os avisos da brassagem
// (expo-brew-alerts.ts) não entram nos testes, que usam src/brew/fake-brew-alerts.ts.
type Listener = (response: unknown) => void;

const listeners = new Set<Listener>();
let lastResponse: unknown = null;

export function getLastNotificationResponse(): unknown {
  return lastResponse;
}

export function clearLastNotificationResponse(): void {
  lastResponse = null;
}

/** Só para os testes (tarefa 0018): a notificação que abriu o app, para a partida a frio. */
export function setLastNotificationResponse(response: unknown): void {
  lastResponse = response;
}

export function addNotificationResponseReceivedListener(listener: Listener): {
  remove: () => void;
} {
  listeners.add(listener);
  return { remove: () => listeners.delete(listener) };
}

/** Só para os testes: simula o toque numa notificação. */
export function simulateNotificationTap(): void {
  for (const listener of [...listeners]) listener({});
}
