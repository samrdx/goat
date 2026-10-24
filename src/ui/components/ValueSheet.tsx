import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { color, font, fontSize, lineHeight, radius, size, space } from '../theme';
import { Button } from './Button';
import { Stepper, type StepperUnit } from './Stepper';

export interface ValueSheetProps {
  visible: boolean;
  title: string;
  value: number;
  unit: StepperUnit;
  onValueChange: (next: number) => void;
  onClose: () => void;
  testID?: string;
}

/**
 * Bottom sheet for correcting a value that was already logged.
 *
 * It exists because `SetRow` has no room for inline minus/plus controls at
 * 411dp, and correcting must never require the keyboard.
 */
export function ValueSheet({
  visible,
  title,
  value,
  unit,
  onValueChange,
  onClose,
  testID = 'value-sheet',
}: ValueSheetProps) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.root} testID={testID}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cerrar"
          testID="value-sheet-backdrop"
          style={styles.backdrop}
          onPress={onClose}
        />
        <View style={styles.sheet}>
          <View style={styles.grabber} />
          <Text style={styles.title} accessibilityRole="header">
            {title}
          </Text>
          <Stepper
            value={value}
            unit={unit}
            onValueChange={onValueChange}
            testID="value-sheet-stepper"
          />
          <Button label="Listo" onPress={onClose} variant="primary" testID="value-sheet-done" />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { flex: 1, backgroundColor: color.bg, opacity: 0.85 },
  sheet: {
    backgroundColor: color.surfaceRaised,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    borderTopWidth: size.hairline,
    borderColor: color.border,
    padding: space.lg,
    paddingBottom: space.xxl,
    gap: space.md,
  },
  grabber: {
    alignSelf: 'center',
    width: space.xxxl,
    height: space.xxs,
    borderRadius: radius.pill,
    backgroundColor: color.border,
  },
  title: {
    fontFamily: font.display,
    fontSize: fontSize.headline,
    lineHeight: lineHeight.headline,
    color: color.ink,
    textTransform: 'uppercase',
  },
});
