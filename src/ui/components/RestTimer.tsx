import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { color, font, fontSize, lineHeight, motion, radius, size, space } from '../theme';

interface SharedValueLike<T> {
  value: T;
  get: () => T;
  set: (next: T) => void;
}

interface ReanimatedBinding {
  View: typeof View;
  ReduceMotion: { System: string };
  Easing: { bezier: (x1: number, y1: number, x2: number, y2: number) => (t: number) => number };
  useReducedMotion: () => boolean;
  useSharedValue: <T>(initial: T) => SharedValueLike<T>;
  useAnimatedStyle: <T extends object>(updater: () => T) => T;
  withTiming: <T>(toValue: T, config?: Record<string, unknown>) => T;
  withSpring: <T>(toValue: T, config?: Record<string, unknown>) => T;
}

function useFallbackSharedValue<T>(initial: T): SharedValueLike<T> {
  const [val, setVal] = useState<T>(initial);
  const ref = useRef<T>(val);
  ref.current = val;
  return useMemo(
    () => ({
      get value() {
        return ref.current;
      },
      set value(next: T) {
        ref.current = next;
        setVal(next);
      },
      get: () => ref.current,
      set: (next: T) => {
        ref.current = next;
        setVal(next);
      },
    }),
    [],
  );
}

function loadReanimated(): ReanimatedBinding {
  try {
    const mod = require('react-native-reanimated');
    const AnimatedDefault = mod.default ?? mod;
    return {
      View: AnimatedDefault.View ?? View,
      ReduceMotion: mod.ReduceMotion ?? { System: 'system' },
      Easing: mod.Easing ?? { bezier: () => (t: number) => t },
      useReducedMotion: mod.useReducedMotion ?? (() => false),
      useSharedValue: mod.useSharedValue,
      useAnimatedStyle: mod.useAnimatedStyle,
      withTiming: mod.withTiming,
      withSpring: mod.withSpring,
    };
  } catch {
    return {
      View,
      ReduceMotion: { System: 'system' },
      Easing: { bezier: () => (t: number) => t },
      useReducedMotion: () => false,
      useSharedValue: useFallbackSharedValue,
      useAnimatedStyle: <T extends object>(updater: () => T): T => updater(),
      withTiming: <T,>(toValue: T): T => toValue,
      withSpring: <T,>(toValue: T): T => toValue,
    };
  }
}

const Reanimated = loadReanimated();
const AnimatedView = Reanimated.View;

const BORDER_WIDTH = size.hairline;
const SECONDS_PER_MINUTE = 60;
const DEFAULT_ADD_SECONDS = 15;
const DEFAULT_TOTAL_SECONDS = 90;
const PERCENT_MAX = 100;
const EASE_OUT = Reanimated.Easing.bezier(0.23, 1, 0.32, 1);

export interface RestTimerProps {
  remainingSeconds: number;
  totalSeconds?: number;
  onSkip: () => void;
  onAddSeconds?: (seconds: number) => void;
  onAdd15?: () => void;
  onSubtract15?: () => void;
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
  onSubtract15,
  label = 'Descanso',
  skipLabel = 'Omitir',
  testID = 'rest-timer',
}: RestTimerProps) {
  const reducedMotion = Reanimated.useReducedMotion();
  const opacity = Reanimated.useSharedValue(reducedMotion ? 1 : 0);
  const translateY = Reanimated.useSharedValue(reducedMotion ? 0 : space.xs);

  useEffect(() => {
    if (reducedMotion) {
      opacity.set(1);
      translateY.set(0);
      return;
    }
    opacity.set(
      Reanimated.withTiming(1, {
        duration: motion.quick,
        easing: EASE_OUT,
        reduceMotion: Reanimated.ReduceMotion.System,
      }),
    );
    translateY.set(
      Reanimated.withSpring(0, {
        duration: motion.base,
        dampingRatio: 1,
        reduceMotion: Reanimated.ReduceMotion.System,
      }),
    );
  }, [opacity, reducedMotion, translateY]);

  const entranceStyle = Reanimated.useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ translateY: translateY.get() }],
  }));

  const formatted = formatRestSeconds(remainingSeconds);
  const resolvedTotal = totalSeconds ?? Math.max(remainingSeconds, DEFAULT_TOTAL_SECONDS);
  const effectiveTotal = Math.max(resolvedTotal, BORDER_WIDTH);
  const clampedRatio = Math.min(1, Math.max(0, remainingSeconds / effectiveTotal));
  const progressPercent = Math.round(clampedRatio * PERCENT_MAX);

  const handleSubtract15 = () => {
    onAddSeconds?.(-DEFAULT_ADD_SECONDS);
    onSubtract15?.();
  };

  const handleAdd15 = () => {
    onAddSeconds?.(DEFAULT_ADD_SECONDS);
    onAdd15?.();
  };

  return (
    <AnimatedView testID={testID} style={[styles.container, entranceStyle]}>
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
            testID="rest-timer-subtract-15"
            accessibilityRole="button"
            accessibilityLabel="Restar 15 segundos"
            onPress={handleSubtract15}
            style={({ pressed }) => [
              styles.actionButton,
              pressed ? styles.actionButtonPressed : null,
            ]}
          >
            <Text style={styles.addSecondsText}>-15s</Text>
          </Pressable>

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
    </AnimatedView>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: color.surfaceRaised,
    borderWidth: BORDER_WIDTH,
    borderColor: color.border,
    borderRadius: radius.lg,
    paddingVertical: space.sm,
    paddingHorizontal: space.md,
    gap: space.sm,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.xs,
  },
  countdownSection: {
    flexShrink: 1,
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
    paddingHorizontal: space.sm,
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
