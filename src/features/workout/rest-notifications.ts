import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { color } from '@/ui/theme';

/**
 * Rest-timer notifications.
 *
 * An in-app countdown is not enough: a lifter locks the phone and pockets it
 * between sets, and the OS suspends a foreground interval. Scheduling one local
 * notification against an absolute fire time is what makes the timer survive a
 * locked screen. This runs in the development build; Expo Go ships an older
 * native client and cannot load the module.
 */

const REST_CHANNEL_ID = 'rest';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

let channelReady = false;

async function ensureChannel(): Promise<void> {
  if (Platform.OS !== 'android' || channelReady) {
    return;
  }
  await Notifications.setNotificationChannelAsync(REST_CHANNEL_ID, {
    name: 'Descanso',
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: color.accent,
  });
  channelReady = true;
}

async function canNotify(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) {
    return true;
  }
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

/** Schedules the "rest over" ping. Returns null when it cannot be scheduled. */
export async function scheduleRestFinished(seconds: number): Promise<string | null> {
  if (seconds <= 0) {
    return null;
  }
  try {
    if (!(await canNotify())) {
      return null;
    }
    await ensureChannel();
    return await Notifications.scheduleNotificationAsync({
      content: { title: 'Descanso terminado', body: 'Siguiente serie.' },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: Math.ceil(seconds),
        channelId: REST_CHANNEL_ID,
      },
    });
  } catch {
    return null;
  }
}

export async function cancelRestFinished(identifier: string | null): Promise<void> {
  if (!identifier) {
    return;
  }
  try {
    await Notifications.cancelScheduledNotificationAsync(identifier);
  } catch {
    // Already fired or already cancelled.
  }
}
