import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import type { WorkoutSession } from '@/domain/types';
import { countLabel, formatStartTime, sessionSets } from '@/features/history/session-format';
import { Button } from '@/ui/components';
import { color, font, fontSize, lineHeight, radius, size, space } from '@/ui/theme';

export interface DeleteSessionSheetProps {
  /** The session about to be deleted; `null` keeps the sheet closed. */
  session: WorkoutSession | null;
  onConfirm: () => void;
  onClose: () => void;
}

function confirmationMessage(session: WorkoutSession): string {
  const exercises = session.exercises.length;
  const verb = exercises === 1 ? 'Se borra' : 'Se borran';
  const exerciseLabel = countLabel(exercises, 'ejercicio', 'ejercicios');
  const setLabel = countLabel(sessionSets(session).length, 'serie', 'series');
  return `${verb} ${exerciseLabel} y ${setLabel}. No se puede deshacer.`;
}

/**
 * Bottom sheet for the one destructive action on an open session.
 *
 * Deleting takes two steps on purpose: the action first, then a confirmation
 * with the real numbers. Back and the backdrop only ever close the sheet.
 */
export function DeleteSessionSheet({ session, onConfirm, onClose }: DeleteSessionSheetProps) {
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
        {session ? <SheetBody session={session} onConfirm={onConfirm} onClose={onClose} /> : null}
      </View>
    </Modal>
  );
}

function SheetBody({
  session,
  onConfirm,
  onClose,
}: {
  session: WorkoutSession;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const [confirming, setConfirming] = useState(false);

  return (
    <View style={styles.sheet}>
      <View style={styles.grabber} />
      <Text style={styles.title} accessibilityRole="header">
        Entrenamiento de las {formatStartTime(session.startedAt)}
      </Text>
      {confirming ? (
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
        <Button
          label="Eliminar entrenamiento"
          variant="destructive"
          onPress={() => setConfirming(true)}
          testID="delete-session-sheet-delete"
        />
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
});
