// Toque numa notificação do modo brassagem (tarefa 0017): abre a tela da brassagem, também quando a
// notificação abriu o app. Nada dos dados da notificação é lido; a tela recalcula tudo a partir do banco.
// Nos testes, o Jest troca `expo-notifications` por `__mocks__/expo-notifications.ts` (plano v2.2).
import * as Notifications from "expo-notifications";
import { router } from "expo-router";
import { useEffect } from "react";

const BREW_ROUTE = "/recipes/brew";

/** Chamado no layout raiz (src/app/_layout.tsx). */
export function useBrewNotificationTap(): void {
  useEffect(() => {
    // `navigate` (e não `push`): se o mesmo toque chegar pelos dois caminhos, a tela abre uma vez só.
    if (Notifications.getLastNotificationResponse() !== null) {
      router.navigate(BREW_ROUTE);
      Notifications.clearLastNotificationResponse();
    }
    const subscription = Notifications.addNotificationResponseReceivedListener(
      () => router.navigate(BREW_ROUTE),
    );
    return () => subscription.remove();
  }, []);
}
