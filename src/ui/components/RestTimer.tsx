import { Pressable, StyleSheet, Text, View } from 'react-native';
import { color, font, fontSize, lineHeight, radius, size, space } from '../theme';

const BORDER_WIDTH = size.hairline;
const SECONDS_PER_MINUTE = 60;
const DEFAULT_ADD_SECONDS = 15;
const PERCENT_MAX = 100;

export interface RestTimerProps {
  remainingSeconds: number;
  totalSeconds?: number;
  onSkip: () => void;
  onAddSeconds?: (seconds: number) => void;
  onAdd15?: () => void;
  label?: string;
  skipLabel?: string;
  testID?: string;
}

export function formatRestSeconds(seconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(safeSeconds / SECONDS_PER_MINUTE);
  const remainder = safeSeconds % SECONDS_PER_MINUTE;
  const mm = String(minutes).padStart(2, '0');
  const ss = String(remainder).padStart(2, '0');
  return `${mm}:${ss}`;
}

export function RestTimer({
  remainingSeconds,
  totalSeconds,
  onSkip,
  onAddSeconds,
  onAdd15,
  label = 'Descanso',
  skipLabel = 'Omitir',
  testID = 'rest-timer',
}: RestTimerProps) {
  const formatted = formatRestSeconds(remainingSeconds);
  const effectiveTotal = Math.max(totalSeconds ?? remainingSeconds, BORDER_WIDTH);
  const clampedRatio = Math.min(1, Math.max(0, remainingSeconds / effectiveTotal));
  const progressPercent = Math.round(clampedRatio * PERCENT_MAX);

  const handleAdd15 = () => {
    onAddSeconds?.(DEFAULT_ADD_SECONDS);
    onAdd15?.();
  };

  return (
    <View testID={testID} style={styles.container}>
      <View style={styles.topRow}>
        <View style={styles.countdownSection}>
          <Text testID="rest-timer-label" style={styles.label}>
            {label}
          </Text>
          <Text
            testID="rest-timer-countdown"
            accessibilityRole="timer"
            accessibilityLabel={`Tiempo restante de descanso: ${formatted}`}
            style={styles.countdown}
          >
            {formatted}
          </Text>
        </View>

        <View style={styles.actionsRow}>
          <Pressable
            testID="rest-timer-add-15"
            accessibilityRole="button"
            accessibilityLabel="Sumar 15 segundos"
            onPress={handleAdd15}
            style={({ pressed }) => [
              styles.actionButton,
              pressed ? styles.actionButtonPressed : null,
            ]}
          >
            <Text style={styles.addSecondsText}>+15s</Text>
          </Pressable>

          <Pressable
            testID="rest-timer-skip"
            accessibilityRole="button"
            accessibilityLabel="Omitir descanso"
            onPress={onSkip}
            style={({ pressed }) => [
              styles.actionButton,
              pressed ? styles.actionButtonPressed : null,
            ]}
          >
            <Text style={styles.skipText}>{skipLabel}</Text>
          </Pressable>
        </View>
      </View>

      <View testID="rest-timer-progress-track" style={styles.progressTrack}>
        <View
          testID="rest-timer-progress-fill"
          style={[styles.progressFill, { width: `${progressPercent}%` }]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: color.surfaceRaised,
    borderWidth: BORDER_WIDTH,
    borderColor: color.border,
    borderRadius: radius.lg,
    margin: space.md,
    paddingVertical: space.sm,
    paddingHorizontal: space.md,
    gap: space.sm,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  countdownSection: {
    gap: space.xxs,
  },
  label: {
    color: color.inkSecondary,
    fontFamily: font.body,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
  },
  countdown: {
    color: color.ink,
    fontFamily: font.bodySemibold,
    fontSize: fontSize.title,
    lineHeight: lineHeight.title,
    fontVariant: ['tabular-nums'],
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
  },
  actionButton: {
    minWidth: size.touchMin,
    minHeight: size.touchMin,
    height: size.touchMin,
    paddingHorizontal: space.md,
    borderRadius: radius.sm,
    borderWidth: BORDER_WIDTH,
    borderColor: color.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionButtonPressed: {
    backgroundColor: color.surface,
  },
  addSecondsText: {
    color: color.ink,
    fontFamily: font.bodySemibold,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    fontVariant: ['tabular-nums'],
  },
  skipText: {
    color: color.ink,
    fontFamily: font.bodySemibold,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
  },
  progressTrack: {
    height: space.xxs,
    backgroundColor: color.border,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  progressFill: {
    height: space.xxs,
    backgroundColor: color.accent,
    borderRadius: radius.pill,
  },
});
