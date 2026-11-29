import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { color, font, fontSize, lineHeight, radius, size, space } from '@/ui/theme';

export interface ExerciseNoteSheetProps {
  /** The exercise the note is about; `null` keeps the sheet closed. */
  exerciseName: string;
  note: string | null;
  onSave: (note: string) => void;
  onClose: () => void;
}

/**
 * Bottom sheet for the pinned note of one exercise in a session.
 *
 * The note travels with the exercise when the session is repeated, so the
 * lifter can park reminders like "agarrar más ancho" once and see them again.
 */
export function ExerciseNoteSheet({ exerciseName, note, onSave, onClose }: ExerciseNoteSheetProps) {
  const [draft, setDraft] = useState(note ?? '');

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.root} testID="exercise-note-sheet">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cerrar"
          testID="exercise-note-sheet-backdrop"
          style={styles.backdrop}
          onPress={onClose}
        />
        <View style={styles.sheet}>
          <View style={styles.grabber} />
          <Text style={styles.title} accessibilityRole="header" testID="exercise-note-sheet-title">
            Nota de {exerciseName}
          </Text>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Ej. Agarrar más ancho, bajar despacio…"
            placeholderTextColor={color.inkMuted}
            accessibilityLabel="Nota del ejercicio"
            testID="exercise-note-sheet-input"
            multiline
            style={styles.input}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Guardar nota"
            testID="exercise-note-sheet-save"
            onPress={() => onSave(draft)}
            style={({ pressed }) => [styles.save, pressed ? styles.savePressed : null]}
          >
            <Text style={styles.saveText}>Guardar nota</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cancelar"
            testID="exercise-note-sheet-cancel"
            onPress={onClose}
            style={({ pressed }) => [styles.cancel, pressed ? styles.cancelPressed : null]}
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
  input: {
    minHeight: size.touchMin,
    borderRadius: radius.md,
    borderWidth: size.hairline,
    borderColor: color.border,
    backgroundColor: color.bg,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    fontFamily: font.body,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: color.ink,
  },
  save: {
    minHeight: size.touchMin,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    backgroundColor: color.accent,
  },
  savePressed: { backgroundColor: color.accentPressed },
  saveText: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.body,
    color: color.bg,
  },
  cancel: {
    minHeight: size.touchMin,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    borderWidth: size.hairline,
    borderColor: color.border,
  },
  cancelPressed: { backgroundColor: color.surface },
  cancelText: { fontFamily: font.bodyMedium, fontSize: fontSize.body, color: color.ink },
});
