// Avisos falsos para os testes de tela (tarefa 0017): guardam o que foi agendado e se o som está tocando,
// e respondem às permissões com o que o teste escolher. Só os testes importam este arquivo.
import type {
  AlarmNotification,
  BrewAlerts,
  ExactAlarmState,
  PermissionState,
} from "./brew-alerts";

export type FakeBrewAlerts = BrewAlerts & {
  /** Notificações agendadas agora (a última sincronização que deu certo). */
  scheduled: readonly AlarmNotification[];
  soundPlaying: boolean;
  syncCalls: number;
  notification: PermissionState;
  /** Resposta ao pedido de permissão de notificação. */
  notificationAnswer: PermissionState;
  exactAlarm: ExactAlarmState;
  exactAlarmAnswer: ExactAlarmState;
  /** Quantas das próximas sincronizações falham (para simular o app morrendo no meio). */
  failNextSyncs: number;
};

export function fakeBrewAlerts(
  options: Partial<
    Pick<
      FakeBrewAlerts,
      "notification" | "notificationAnswer" | "exactAlarm" | "exactAlarmAnswer"
    >
  > = {},
): FakeBrewAlerts {
  const fake: FakeBrewAlerts = {
    scheduled: [],
    soundPlaying: false,
    syncCalls: 0,
    notification: options.notification ?? "undetermined",
    notificationAnswer: options.notificationAnswer ?? "granted",
    exactAlarm: options.exactAlarm ?? "notNeeded",
    exactAlarmAnswer: options.exactAlarmAnswer ?? "granted",
    failNextSyncs: 0,

    async syncAlarms(alarms) {
      fake.syncCalls += 1;
      if (fake.failNextSyncs > 0) {
        fake.failNextSyncs -= 1;
        throw new Error("falha simulada ao agendar");
      }
      fake.scheduled = [...alarms];
    },
    startSound() {
      fake.soundPlaying = true;
    },
    stopSound() {
      fake.soundPlaying = false;
    },
    async notificationStatus() {
      return fake.notification;
    },
    async requestNotifications() {
      fake.notification = fake.notificationAnswer;
      return fake.notification;
    },
    async exactAlarmStatus() {
      return fake.exactAlarm;
    },
    async requestExactAlarm() {
      fake.exactAlarm = fake.exactAlarmAnswer;
      return fake.exactAlarm;
    },
  };
  return fake;
}
