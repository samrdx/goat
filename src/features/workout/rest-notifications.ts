import Constants, { ExecutionEnvironment } from 'expo-constants';
import type * as NotificationsModule from 'expo-notifications';
import { Platform } from 'react-native';
import { color } from '@/ui/theme';

/**
 * Rest-timer notifications.
 *
 * An in-app countdown is not enough: a lifter locks the phone and pockets it
 * between sets, and the OS suspends a foreground interval. Scheduling one local
 * notification against an absolute fire time is what makes the timer survive a
 * locked screen.
 *
 * The module is loaded lazily and only in a client that can actually serve it.
 * Expo Go ships an older native client without `expo-notifications`; a static
 * import there throws while the module graph is being evaluated, which no
 * try/catch around a screen can survive. Every entry point below degrades to a
 * no-op instead, so the workout loop keeps working on a phone without the
 * notification client.
 */

const REST_CHANNEL_ID = 'rest';

type NotificationsApi = typeof NotificationsModule;

let cached: NotificationsApi | null | undefined;
let handlerReady = false;
let channelReady = false;

function loadNotifications(): NotificationsApi | null {
  if (cached !== undefined) {
    return cached;
  }

  // Expo Go cannot serve the module at all: skip the require entirely.
  if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient) {
    cached = null;
    return cached;
  }

  try {
    cached = require('expo-notifications') as NotificationsApi;
  } catch {
    cached = null;
  }

  return cached;
}

function ensureHandler(notifications: NotificationsApi): void {
  if (handlerReady) {
    return;
  }
  notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  handlerReady = true;
}

async function ensureChannel(notifications: NotificationsApi): Promise<void> {
  if (Platform.OS !== 'android' || channelReady) {
    return;
  }
  await notifications.setNotificationChannelAsync(REST_CHANNEL_ID, {
    name: 'Descanso',
    importance: notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: color.accent,
  });
  channelReady = true;
}

async function canNotify(notifications: NotificationsApi): Promise<boolean> {
  const current = await notifications.getPermissionsAsync();
  if (current.granted) {
    return true;
  }
  const asked = await notifications.requestPermissionsAsync();
  return asked.granted;
}

/** Schedules the "rest over" ping. Returns null when it cannot be scheduled. */
export async function scheduleRestFinished(seconds: number): Promise<string | null> {
  if (seconds <= 0) {
    return null;
  }

  const notifications = loadNotifications();
  if (!notifications) {
    return null;
  }

  try {
    ensureHandler(notifications);
    if (!(await canNotify(notifications))) {
      return null;
    }
    await ensureChannel(notifications);
    return await notifications.scheduleNotificationAsync({
      content: { title: 'Descanso terminado', body: 'Siguiente serie.' },
      trigger: {
        type: notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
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

  const notifications = loadNotifications();
  if (!notifications) {
    return;
  }

  try {
    await notifications.cancelScheduledNotificationAsync(identifier);
  } catch {
    // Already fired or already cancelled.
  }
}

/** True when this build can schedule local notifications. */
export function canScheduleRestNotifications(): boolean {
  return loadNotifications() !== null;
}
