import * as Haptics from 'expo-haptics';
import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { PersonalRecordKind } from '../../domain/types';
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
const INITIAL_SCALE = 0.95;
const EASE_OUT = Reanimated.Easing.bezier(0.23, 1, 0.32, 1);

export interface PRBadgeProps {
  value: string | number;
  unit?: string;
  label?: string;
  kind?: PersonalRecordKind;
  hapticOnMount?: boolean;
  accessibilityLabel?: string;
  testID?: string;
}

export function PRBadge({
  value,
  unit,
  label = 'Récord',
  hapticOnMount = true,
  accessibilityLabel,
  testID = 'pr-badge',
}: PRBadgeProps) {
  const reducedMotion = Reanimated.useReducedMotion();
  const opacity = Reanimated.useSharedValue(reducedMotion ? 1 : 0);
  const scale = Reanimated.useSharedValue(reducedMotion ? 1 : INITIAL_SCALE);

  useEffect(() => {
    if (!hapticOnMount) {
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  }, [hapticOnMount]);

  useEffect(() => {
    if (reducedMotion) {
      opacity.set(1);
      scale.set(1);
      return;
    }
    opacity.set(
      Reanimated.withTiming(1, {
        duration: motion.quick,
        easing: EASE_OUT,
        reduceMotion: Reanimated.ReduceMotion.System,
      }),
    );
    scale.set(
      Reanimated.withSpring(1, {
        duration: motion.base,
        dampingRatio: 0.8,
        reduceMotion: Reanimated.ReduceMotion.System,
      }),
    );
  }, [opacity, reducedMotion, scale]);

  const entranceStyle = Reanimated.useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ scale: scale.get() }],
  }));

  const formattedValue = unit ? `${value} ${unit}` : String(value);
  const displayCopy = label ? `${label}: ${formattedValue}` : formattedValue;
  const resolvedAccessibilityLabel = accessibilityLabel ?? `Récord personal: ${formattedValue}`;

  return (
    <AnimatedView testID={testID} style={[styles.badge, entranceStyle]}>
      <Text testID="pr-badge-icon" accessible={false} style={styles.icon}>
        ★
      </Text>
      <Text
        testID="pr-badge-value"
        accessibilityRole="text"
        accessibilityLabel={resolvedAccessibilityLabel}
        style={styles.valueText}
      >
        {displayCopy}
      </Text>
    </AnimatedView>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: color.accentSubtle,
    borderWidth: BORDER_WIDTH,
    borderColor: color.accent,
    borderRadius: radius.pill,
    paddingVertical: space.xxs,
    paddingHorizontal: space.sm,
    gap: space.xxs,
  },
  icon: {
    color: color.accent,
    fontSize: space.md,
    lineHeight: lineHeight.caption,
  },
  valueText: {
    color: color.ink,
    fontFamily: font.bodySemibold,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    fontVariant: ['tabular-nums'],
  },
});
