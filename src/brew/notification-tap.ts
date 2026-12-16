// Toque numa notificação do modo brassagem (tarefa 0017): abre a tela da brassagem, também quando a
// notificação abriu o app. Nada dos dados da notificação é lido; a tela recalcula tudo a partir do banco.
// Nos testes, o Jest troca `expo-notifications` por `__mocks__/expo-notifications.ts` (plano v2.2).
import * as Notifications from "expo-notifications";
import { useRouter } from "expo-router";
import { useEffect } from "react";

/** Rota da aba Brassagem (tarefa 0018). Tudo que leva à brassagem usa `router.navigate`, nunca `push`. */
export const BREW_ROUTE = "/brew";

/**
 * Chamado em `AppTabs` (src/components/app-tabs.tsx), que monta as abas. Usa o `useRouter` (e não o `router`
 * global): no primeiro efeito do layout raiz o global ainda não existe e lança erro (tarefa 0018).
 */
export function useBrewNotificationTap(): void {
  const router = useRouter();
  useEffect(() => {
    // `navigate` (e não `push`): se o mesmo toque chegar pelos dois caminhos, a tela abre uma vez só.
    if (Notifications.getLastNotificationResponse() !== null) {
      Notifications.clearLastNotificationResponse();
      router.navigate(BREW_ROUTE);
    }
    const subscription = Notifications.addNotificationResponseReceivedListener(
      () => router.navigate(BREW_ROUTE),
    );
    return () => subscription.remove();
  }, [router]);
}
