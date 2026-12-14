import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { color, font, fontSize, lineHeight, radius, size, space } from '@/ui/theme';

export interface AlternativesSheetProps {
  /** The exercise being replaced. */
  exerciseName: string;
  /** Exercises that can stand in for it, the routine's own choice among them. */
  options: readonly string[];
  onSelect: (name: string) => void;
  onClose: () => void;
}

/**
 * Bottom sheet to choose which exercise of a routine target you did: one tap on
 * an option swaps it in place. The choice counts for the same target.
 */
export function AlternativesSheet({
  exerciseName,
  options,
  onSelect,
  onClose,
}: AlternativesSheetProps) {
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.root} testID="alternatives-sheet">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cerrar"
          testID="alternatives-sheet-backdrop"
          style={styles.backdrop}
          onPress={onClose}
        />
        <View style={styles.sheet}>
          <View style={styles.grabber} />
          <Text style={styles.title} accessibilityRole="header">
            Alternativas de {exerciseName}
          </Text>
          <Text style={styles.hint}>Cuenta igual para la serie objetivo.</Text>
          {options.map((name, index) => (
            <Pressable
              key={name}
              accessibilityRole="button"
              accessibilityLabel={`Usar ${name}`}
              testID={`alternatives-sheet-option-${index}`}
              onPress={() => onSelect(name)}
              style={({ pressed }) => [styles.option, pressed ? styles.optionPressed : null]}
            >
              <Text style={styles.optionText}>{name}</Text>
            </Pressable>
          ))}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cancelar"
            testID="alternatives-sheet-cancel"
            onPress={onClose}
            style={({ pressed }) => [styles.cancel, pressed ? styles.optionPressed : null]}
          >
            <Text style={styles.cancelText}>Cancelar</Text>
          </Pressable>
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
    gap: space.xs,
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
  hint: {
    fontFamily: font.body,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: color.inkSecondary,
  },
  option: {
    minHeight: size.touchMin,
    justifyContent: 'center',
    paddingHorizontal: space.md,
    borderRadius: radius.md,
    backgroundColor: color.surface,
  },
  optionPressed: { backgroundColor: color.bg },
  optionText: { fontFamily: font.bodySemibold, fontSize: fontSize.body, color: color.ink },
  cancel: {
    minHeight: size.touchMin,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    borderWidth: size.hairline,
    borderColor: color.border,
  },
  cancelText: { fontFamily: font.bodyMedium, fontSize: fontSize.body, color: color.ink },
});
