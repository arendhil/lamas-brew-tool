// Implementação Expo dos avisos do modo brassagem (tarefa 0017). Só o app importa este arquivo
// (src/app/recipes/_layout.tsx); os testes usam fake-brew-alerts.ts.
//
// - Android: canal `brew-alarm-v1`, importância alta, com o som do projeto. O canal não muda depois de criado;
//   trocar o som exige um id novo. O canal é criado antes de pedir a permissão (o pedido do Android 13+ só
//   aparece depois que existe um canal).
// - Com o app aberto, a notificação aparece sem som: quem toca é o som em repetição da tela.
// - Sem a permissão de alarme exato, o Android entrega o aviso de forma aproximada (pode atrasar).
import {
  createAudioPlayer,
  setAudioModeAsync,
  type AudioPlayer,
} from "expo-audio";
import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import { Platform } from "react-native";

import { t } from "@/i18n";

import type {
  BrewAlerts,
  ExactAlarmState,
  PermissionState,
} from "./brew-alerts";

const CHANNEL_ID = "brew-alarm-v1";
const SOUND_FILE = "alarm.wav";
// Asset do Metro: o require devolve o id do arquivo empacotado.
const SOUND_ASSET: number = require("../../assets/sounds/alarm.wav");

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

let channel: Promise<void> | undefined;

function ensureChannel(): Promise<void> {
  if (Platform.OS !== "android") return Promise.resolve();
  channel ??= Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: t("brew.channelName"),
    importance: AndroidImportance.HIGH,
    sound: SOUND_FILE,
    vibrationPattern: [0, 500, 500, 500],
  }).then(
    () => undefined,
    (error: unknown) => {
      channel = undefined;
      throw error;
    },
  );
  return channel;
}

function permission(
  response: Notifications.PermissionResponse,
): PermissionState {
  if (response.granted) return "granted";
  return response.canAskAgain ? "undetermined" : "denied";
}

function needsExactAlarm(): boolean {
  return Platform.OS === "android" && Number(Platform.Version) >= 31;
}

function exact(response: Notifications.PermissionResponse): ExactAlarmState {
  return response.granted ? "granted" : "denied";
}

let player: AudioPlayer | undefined;

function soundPlayer(): AudioPlayer {
  if (player === undefined) {
    player = createAudioPlayer(SOUND_ASSET);
    player.loop = true;
    // Toca mesmo com a chave de silêncio do iPhone; sem tocar em segundo plano (quem avisa é a notificação).
    void setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: false,
    });
  }
  return player;
}

export const expoBrewAlerts: BrewAlerts = {
  async syncAlarms(alarms) {
    await ensureChannel();
    await Notifications.cancelAllScheduledNotificationsAsync();
    for (const alarm of alarms) {
      await Notifications.scheduleNotificationAsync({
        identifier: alarm.id,
        content: { title: alarm.title, body: alarm.body, sound: SOUND_FILE },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: alarm.fireAt,
          channelId: CHANNEL_ID,
        },
      });
    }
  },

  startSound() {
    const p = soundPlayer();
    if (p.playing) return;
    void p.seekTo(0);
    p.play();
  },

  stopSound() {
    player?.pause();
  },

  async notificationStatus() {
    return permission(await Notifications.getPermissionsAsync());
  },

  async requestNotifications() {
    await ensureChannel();
    return permission(await Notifications.requestPermissionsAsync());
  },

  async exactAlarmStatus() {
    if (!needsExactAlarm()) return "notNeeded";
    return exact(await Notifications.getExactAlarmPermissionsAsync());
  },

  async requestExactAlarm() {
    if (!needsExactAlarm()) return "notNeeded";
    return exact(await Notifications.requestExactAlarmPermissionsAsync());
  },
};
