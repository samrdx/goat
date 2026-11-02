import * as Haptics from 'expo-haptics';

/**
 * Gym physical feedback: tactile responses during workouts.
 *
 * Confirms taps landed under sweaty hands and gym noise without glancing
 * down, and signals the end of a rest timer. Every haptic call swallows
 * its rejection so devices without haptic motors (or failing native services)
 * never disrupt set logging.
 */

/** Tactile feedback when a workout set is confirmed. */
export async function confirmSetFeedback(): Promise<void> {
  try {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  } catch {
    // Swallow rejection: devices without haptic motors must never break a set.
  }
}

/** Tactile feedback when the rest timer reaches zero. */
export async function restFinishedFeedback(): Promise<void> {
  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } catch {
    // Swallow rejection: devices without haptic motors must never break a set.
  }
}
