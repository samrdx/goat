import type { ReactNode } from 'react';
import {
  type AccessibilityRole,
  Pressable,
  type StyleProp,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from 'react-native';
import { color, font, fontSize, lineHeight, radius, size, space } from '../theme';

const BORDER_WIDTH = size.hairline;

export interface CardProps {
  title?: string;
  subtitle?: string;
  children?: ReactNode;
  bordered?: boolean;
  onPress?: () => void;
  accessibilityRole?: AccessibilityRole;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function Card({
  title,
  subtitle,
  children,
  bordered = true,
  onPress,
  accessibilityRole = 'summary',
  accessibilityLabel,
  style,
  testID = 'card',
}: CardProps) {
  const resolvedAccessibilityLabel = accessibilityLabel ?? title ?? 'Tarjeta';

  const content = (
    <>
      {title || subtitle ? (
        <View style={styles.header}>
          {title ? (
            <Text testID={`${testID}-title`} style={styles.title}>
              {title}
            </Text>
          ) : null}
          {subtitle ? (
            <Text testID={`${testID}-subtitle`} style={styles.subtitle}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      ) : null}
      {children}
    </>
  );

  if (onPress) {
    return (
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={resolvedAccessibilityLabel}
        onPress={onPress}
        style={({ pressed }) => [
          styles.container,
          styles.pressableContainer,
          bordered ? styles.bordered : null,
          pressed ? styles.pressed : null,
          style,
        ]}
      >
        {content}
      </Pressable>
    );
  }

  return (
    <View
      testID={testID}
      accessible
      accessibilityRole={accessibilityRole}
      accessibilityLabel={resolvedAccessibilityLabel}
      style={[styles.container, bordered ? styles.bordered : null, style]}
    >
      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: color.surface,
    borderRadius: radius.lg,
    padding: space.md,
    gap: space.sm,
  },
  pressableContainer: {
    minHeight: size.touchMin,
    minWidth: size.touchMin,
  },
  bordered: {
    borderWidth: BORDER_WIDTH,
    borderColor: color.border,
  },
  pressed: {
    backgroundColor: color.surfaceRaised,
  },
  header: {
    gap: space.xxs,
  },
  title: {
    color: color.ink,
    fontFamily: font.bodySemibold,
    fontSize: fontSize.headline,
    lineHeight: lineHeight.headline,
  },
  subtitle: {
    color: color.inkSecondary,
    fontFamily: font.body,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
  },
});
