import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { planNotifications, type AppState } from './domain';

const supported = Platform.OS !== 'web';

if (supported) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

export const notificationsSupported = supported;

export async function requestNotificationPermission(): Promise<boolean> {
  if (!supported) return false;
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  return (await Notifications.requestPermissionsAsync()).granted;
}

/** Ersetzt alle geplanten Benachrichtigungen durch den aktuellen Plan. */
export async function syncNotifications(state: AppState): Promise<void> {
  if (!supported) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!state.notifications) return;
  // iOS erlaubt höchstens 64 geplante Benachrichtigungen
  for (const n of planNotifications(state, new Date()).slice(0, 60)) {
    await Notifications.scheduleNotificationAsync({
      content: { title: n.title, body: n.body },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: n.at },
    });
  }
}
