import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { color, font, fontSize, lineHeight, radius, size, space } from '../theme';

const BORDER_WIDTH = size.hairline;

export type ButtonVariant = 'primary' | 'secondary' | 'destructive';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  borderless?: boolean;
  icon?: ReactNode;
  accessibilityLabel?: string;
  testID?: string;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  borderless = false,
  icon,
  accessibilityLabel,
  testID,
}: ButtonProps) {
  const isDisabled = Boolean(disabled);
  const resolvedTestId = testID ?? `button-${variant}`;
  const resolvedAccessibilityLabel = accessibilityLabel ?? label;

  const handlePress = () => {
    if (isDisabled) {
      return;
    }
    onPress();
  };

  return (
    <Pressable
      testID={resolvedTestId}
      accessibilityRole="button"
      accessibilityLabel={resolvedAccessibilityLabel}
      accessibilityState={{ disabled: isDisabled }}
      disabled={isDisabled}
      onPress={handlePress}
      style={({ pressed }) => [
        styles.base,
        variant === 'primary' ? styles.primary : null,
        variant === 'secondary' && !isDisabled ? styles.secondary : null,
        variant === 'destructive' ? styles.destructive : null,
        variant === 'destructive' && !borderless && !isDisabled ? styles.bordered : null,
        pressed && !isDisabled && variant === 'primary' ? styles.primaryPressed : null,
        pressed && !isDisabled && variant !== 'primary' ? styles.nonPrimaryPressed : null,
        isDisabled ? styles.disabled : null,
      ]}
    >
      {icon ? <View style={styles.iconContainer}>{icon}</View> : null}
      <Text
        style={[
          styles.labelBase,
          variant === 'primary' ? styles.labelPrimary : null,
          variant === 'secondary' ? styles.labelSecondary : null,
          variant === 'destructive' ? styles.labelDestructive : null,
          isDisabled ? styles.labelDisabled : null,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: size.touchMin,
    minWidth: size.touchMin,
    paddingHorizontal: space.lg,
    gap: space.xs,
    borderRadius: radius.md,
  },
  primary: {
    backgroundColor: color.accent,
  },
  primaryPressed: {
    backgroundColor: color.accentPressed,
  },
  secondary: {
    backgroundColor: 'transparent',
    borderWidth: BORDER_WIDTH,
    borderColor: color.border,
  },
  destructive: {
    backgroundColor: 'transparent',
  },
  bordered: {
    borderWidth: BORDER_WIDTH,
    borderColor: color.border,
  },
  nonPrimaryPressed: {
    backgroundColor: color.surfaceRaised,
  },
  disabled: {
    backgroundColor: color.surface,
    borderColor: 'transparent',
  },
  iconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  labelBase: {
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
  },
  labelPrimary: {
    color: color.bg,
    fontFamily: font.bodySemibold,
  },
  labelSecondary: {
    color: color.ink,
    fontFamily: font.bodyMedium,
  },
  labelDestructive: {
    color: color.danger,
    fontFamily: font.bodySemibold,
  },
  labelDisabled: {
    color: color.inkMuted,
  },
});
