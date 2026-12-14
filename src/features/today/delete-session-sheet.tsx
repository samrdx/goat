import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { WorkoutSession } from '@/domain/types';
import { countLabel, formatStartTime, sessionSetCount } from '@/features/history/session-format';
import { Button } from '@/ui/components';
import { color, font, fontSize, lineHeight, radius, size, space } from '@/ui/theme';

export interface DeleteSessionSheetProps {
  /** The session the actions are about; `null` keeps the sheet closed. */
  session: WorkoutSession | null;
  onConfirm: () => void;
  /** Saves the session name; the repository trims and an empty value clears it. */
  onRename: (name: string) => void;
  onClose: () => void;
}

function confirmationMessage(session: WorkoutSession): string {
  const exercises = session.exercises.length;
  const verb = exercises === 1 ? 'Se borra' : 'Se borran';
  const exerciseLabel = countLabel(exercises, 'ejercicio', 'ejercicios');
  const setLabel = countLabel(sessionSetCount(session), 'serie', 'series');
  return `${verb} ${exerciseLabel} y ${setLabel}. No se puede deshacer.`;
}

/**
 * Bottom sheet for the actions that are not resuming an open session.
 *
 * Renaming is a plain form; deleting takes two steps on purpose: the action
 * first, then a confirmation with the real numbers. Back and the backdrop
 * only ever close the sheet.
 */
export function DeleteSessionSheet({
  session,
  onConfirm,
  onRename,
  onClose,
}: DeleteSessionSheetProps) {
  return (
    <Modal visible={session !== null} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.root} testID="delete-session-sheet">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cerrar"
          testID="delete-session-sheet-backdrop"
          style={styles.backdrop}
          onPress={onClose}
        />
        {session ? (
          <SheetBody
            session={session}
            onConfirm={onConfirm}
            onRename={onRename}
            onClose={onClose}
          />
        ) : null}
      </View>
    </Modal>
  );
}

function SheetBody({
  session,
  onConfirm,
  onRename,
  onClose,
}: {
  session: WorkoutSession;
  onConfirm: () => void;
  onRename: (name: string) => void;
  onClose: () => void;
}) {
  const [mode, setMode] = useState<'actions' | 'confirm' | 'rename'>('actions');
  const [draft, setDraft] = useState(session.name ?? '');
  const title = session.name ?? `Entrenamiento de las ${formatStartTime(session.startedAt)}`;

  return (
    <View style={styles.sheet}>
      <View style={styles.grabber} />
      <Text style={styles.title} accessibilityRole="header" testID="delete-session-sheet-title">
        {title}
      </Text>
      {mode === 'rename' ? (
        <>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Nombre del entrenamiento (opcional)"
            placeholderTextColor={color.inkMuted}
            accessibilityLabel="Nombre del entrenamiento"
            testID="delete-session-sheet-name-input"
            style={styles.input}
          />
          <Button
            label="Guardar nombre"
            variant="primary"
            onPress={() => onRename(draft)}
            testID="delete-session-sheet-save-name"
          />
        </>
      ) : mode === 'confirm' ? (
        <>
          <Text style={styles.message} testID="delete-session-sheet-message">
            {confirmationMessage(session)}
          </Text>
          <Button
            label="Confirmar eliminación"
            variant="destructive"
            onPress={onConfirm}
            testID="delete-session-sheet-confirm"
          />
        </>
      ) : (
        <>
          <Button
            label="Renombrar entrenamiento"
            variant="secondary"
            onPress={() => setMode('rename')}
            testID="delete-session-sheet-rename"
          />
          <Button
            label="Eliminar entrenamiento"
            variant="destructive"
            onPress={() => setMode('confirm')}
            testID="delete-session-sheet-delete"
          />
        </>
      )}
      <Button
        label="Cancelar"
        variant="secondary"
        onPress={onClose}
        testID="delete-session-sheet-cancel"
      />
    </View>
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
    fontVariant: ['tabular-nums'],
  },
  message: {
    fontFamily: font.body,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: color.ink,
    fontVariant: ['tabular-nums'],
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
    color: color.ink,
  },
});
