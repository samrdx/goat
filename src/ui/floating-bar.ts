import { useContext } from 'react';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import { size, space } from './theme';

export interface FloatingBarMetrics {
  /** Gap between the bottom edge of the screen and the bar. */
  bottomOffset: number;
  /** Distance from the bottom edge of the screen to the top of the bar. */
  barTop: number;
  /** Bottom padding that keeps scrolling content from hiding behind the bar. */
  contentInset: number;
}

/**
 * Geometry of the floating tab bar for a given bottom safe-area inset. One
 * function feeds the bar, the Hoy button and every screen's bottom padding, so
 * they cannot drift apart.
 */
export function floatingBarMetrics(bottomInset: number): FloatingBarMetrics {
  const bottomOffset = Math.max(bottomInset, space.md);
  const barTop = bottomOffset + size.floatingBar;
  return { bottomOffset, barTop, contentInset: barTop + space.md };
}

/** Same as `floatingBarMetrics`, reading the inset from context (0 without a provider). */
export function useFloatingBarMetrics(): FloatingBarMetrics {
  const insets = useContext(SafeAreaInsetsContext);
  return floatingBarMetrics(insets?.bottom ?? 0);
}
