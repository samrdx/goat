import * as Haptics from 'expo-haptics';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { PersonalRecordKind } from '../../domain/types';
import { color, font, fontSize, lineHeight, radius, size, space } from '../theme';

const BORDER_WIDTH = size.hairline;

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
  useEffect(() => {
    if (!hapticOnMount) {
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  }, [hapticOnMount]);

  const formattedValue = unit ? `${value} ${unit}` : String(value);
  const displayCopy = label ? `${label}: ${formattedValue}` : formattedValue;
  const resolvedAccessibilityLabel = accessibilityLabel ?? `Récord personal: ${formattedValue}`;

  return (
    <View testID={testID} style={styles.badge}>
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
    </View>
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
