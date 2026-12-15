// Avisos do modo brassagem (tarefa 0017): notificações agendadas, som do alarme e permissões, atrás de uma
// interface só. No app a implementação é a do Expo (expo-brew-alerts.ts); nos testes, o falso
// (fake-brew-alerts.ts). `RecipesStack` recebe a implementação e a entrega às telas por este contexto.
import { createContext, useContext, type ReactNode } from "react";

/** Notificação a agendar: título e texto já prontos para mostrar. */
export type AlarmNotification = {
  readonly id: string;
  /** Instante em epoch ms. */
  readonly fireAt: number;
  readonly title: string;
  readonly body: string;
};

export type PermissionState = "granted" | "denied" | "undetermined";

/** Alarme exato: só existe no Android 12+; nos outros casos, "notNeeded". */
export type ExactAlarmState = "granted" | "denied" | "notNeeded";

export interface BrewAlerts {
  /**
   * Cancela todas as notificações agendadas do app e agenda as dadas. Idempotente: chamada a cada transição,
   * ao abrir a tela da brassagem e quando o app volta ao primeiro plano, sempre depois de gravar o estado.
   */
  syncAlarms(alarms: readonly AlarmNotification[]): Promise<void>;
  /** Toca o som do alarme em repetição, até `stopSound`. */
  startSound(): void;
  stopSound(): void;
  notificationStatus(): Promise<PermissionState>;
  requestNotifications(): Promise<PermissionState>;
  exactAlarmStatus(): Promise<ExactAlarmState>;
  /** Abre o ajuste do sistema; a resposta só vale ao voltar para o app. */
  requestExactAlarm(): Promise<ExactAlarmState>;
}

const BrewAlertsContext = createContext<BrewAlerts | undefined>(undefined);

export function BrewAlertsProvider({
  alerts,
  children,
}: {
  alerts: BrewAlerts;
  children: ReactNode;
}) {
  return (
    <BrewAlertsContext.Provider value={alerts}>
      {children}
    </BrewAlertsContext.Provider>
  );
}

export function useBrewAlerts(): BrewAlerts {
  const value = useContext(BrewAlertsContext);
  if (value === undefined) {
    throw new Error("useBrewAlerts fora do BrewAlertsProvider");
  }
  return value;
}
