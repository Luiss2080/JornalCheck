/** Programa los recordatorios como notificaciones locales del teléfono (en web: `notificaciones.web.ts`). */
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import type { Recordatorio } from './recordatorios';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

/** Pide el permiso si hace falta; devuelve si se puede avisar. */
export async function pedirPermisoAvisos(): Promise<boolean> {
  const actual = await Notifications.getPermissionsAsync();
  if (actual.granted) return true;
  if (!actual.canAskAgain) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
}

/** Reemplaza los recordatorios programados por los de la lista. */
export async function programarRecordatorios(lista: Recordatorio[]): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!lista.length) return;
  if (!(await Notifications.getPermissionsAsync()).granted) return;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('recordatorios', { name: 'Recordatorios', importance: AndroidImportance.DEFAULT });
  }
  for (const r of lista) {
    await Notifications.scheduleNotificationAsync({
      identifier: r.id,
      content: { title: r.titulo, body: r.cuerpo },
      trigger:
        r.diaSemana == null
          ? { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: r.hora, minute: r.minuto, channelId: 'recordatorios' }
          : { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday: r.diaSemana, hour: r.hora, minute: r.minuto, channelId: 'recordatorios' },
    });
  }
}

export const AVISOS_DEL_SISTEMA = true;
