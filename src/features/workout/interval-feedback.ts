import * as Haptics from 'expo-haptics';

import type { IntervalPhaseKind } from './interval-run';

/**
 * Tactile cues of the interval timer. The lifter is mid-effort and not looking
 * at the screen: a heavy tap says «work», a light one «rest», a success pattern
 * says the run is over. Every call swallows its rejection so a device without a
 * haptic motor never stops the timer.
 */

/** A tap when a phase starts: heavy for work, light for rest. */
export async function intervalTransitionFeedback(kind: IntervalPhaseKind): Promise<void> {
  try {
    await Haptics.impactAsync(
      kind === 'work' ? Haptics.ImpactFeedbackStyle.Heavy : Haptics.ImpactFeedbackStyle.Light,
    );
  } catch {
    // Swallow rejection: devices without haptic motors must never break the timer.
  }
}

/** The success pattern when the whole run is over. */
export async function intervalFinishedFeedback(): Promise<void> {
  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } catch {
    // Swallow rejection: devices without haptic motors must never break the timer.
  }
}
