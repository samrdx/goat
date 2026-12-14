import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { useDatabase } from '@/data/provider';
import type { PersonalRecord, WorkoutSession } from '@/domain/types';
import { sessionVolume } from '@/domain/volume';
import {
  formatSessionDate,
  formatSessionDuration,
  sessionSets,
  setCountLabel,
  timedSetLabel,
} from '@/features/history/session-format';
import { DeleteSessionSheet } from '@/features/today/delete-session-sheet';
import { AppAlertHost, appAlert } from '@/ui/app-alert';
import { Button } from '@/ui/components';
import { color, font, fontSize, lineHeight, radius, size, space } from '@/ui/theme';

export interface SessionDetailScreenProps {
  sessionId: string | undefined;
}

type Loaded =
  | { kind: 'loading' }
  | { kind: 'missing' }
  | { kind: 'unreadable' }
  | { kind: 'open' }
  | {
      kind: 'ready';
      session: WorkoutSession;
      names: Record<string, string>;
      /** Ids of the sets that hold at least one personal record. */
      recordSetIds: ReadonlySet<string>;
    };

const EMPTY_COPY = {
  missing: { title: 'No encontramos este entrenamiento', body: 'Puede que se haya borrado.' },
  unreadable: {
    title: 'No pudimos abrir este entrenamiento',
    body: 'Volvé a intentarlo más tarde.',
  },
  open: {
    title: 'Este entrenamiento sigue en curso',
    body: 'Retomalo desde Inicio o Historial; acá se revisan los terminados.',
  },
} as const;

/**
 * Read-only review of a finished session.
 *
 * An open session is not this screen's job: it is worked, not reviewed. Rather
 * than redirecting (a second navigation, and a flash of this screen first) it
 * gets the same empty state as an unknown id, with its own honest copy and the
 * way back to Hoy, where it is listed under "En curso".
 */
export function SessionDetailScreen({ sessionId }: SessionDetailScreenProps) {
  const { repositories } = useDatabase();
  const [loaded, setLoaded] = useState<Loaded>({ kind: 'loading' });
  const [repeating, setRepeating] = useState(false);
  const [actionsFor, setActionsFor] = useState<WorkoutSession | null>(null);
  // State alone only blocks the next render; the ref blocks a second press in the same frame.
  const repeatingRef = useRef(false);

  useEffect(() => {
    if (!repositories) return;
    let cancelled = false;
    const load = async (): Promise<Loaded> => {
      try {
        const session = sessionId ? await repositories.session.getById(sessionId) : null;
        if (!session) return { kind: 'missing' };
        if (session.finishedAt === null) return { kind: 'open' };
        const exerciseIds = [...new Set(session.exercises.map((exercise) => exercise.exerciseId))];
        const [catalogue, recordLists] = await Promise.all([
          repositories.exercise.listAll(),
          Promise.all(exerciseIds.map((id) => repositories.pr.listByExercise(id))),
        ]);
        const records: PersonalRecord[] = recordLists.flat();
        return {
          kind: 'ready',
          session,
          names: Object.fromEntries(catalogue.map((exercise) => [exercise.id, exercise.name])),
          recordSetIds: new Set(records.map((record) => record.setId)),
        };
      } catch {
        return { kind: 'unreadable' };
      }
    };
    void load().then((result) => {
      if (!cancelled) setLoaded(result);
    });
    return () => {
      cancelled = true;
    };
  }, [repositories, sessionId]);

  const repeat = async () => {
    if (!repositories || !sessionId || repeatingRef.current) return;
    repeatingRef.current = true;
    setRepeating(true);
    try {
      const next = await repositories.session.repeatSession(sessionId);
      router.push(`/workout/${next.id}`);
    } catch {
      // Stay on the detail; the button is free to try again.
      appAlert.alert('No se pudo repetir el entrenamiento', 'Volvé a intentarlo.');
    } finally {
      repeatingRef.current = false;
      setRepeating(false);
    }
  };

  const rename = async (name: string) => {
    const target = actionsFor;
    setActionsFor(null);
    if (!target || !repositories) return;
    try {
      await repositories.session.renameSession(target.id, name);
    } catch {
      appAlert.alert('No se pudo renombrar el entrenamiento', 'Volvé a intentarlo.');
    }
    // Same rule as the repository: blank clears back to the date fallback.
    const trimmed = name.trim();
    setLoaded((prev) =>
      prev.kind === 'ready'
        ? {
            ...prev,
            session: { ...prev.session, name: trimmed.length > 0 ? trimmed : null },
          }
        : prev,
    );
  };

  const remove = async () => {
    const target = actionsFor;
    setActionsFor(null);
    if (!target || !repositories) return;
    try {
      await repositories.session.deleteSession(target.id);
    } catch {
      appAlert.alert('No se pudo eliminar el entrenamiento', 'Volvé a intentarlo.');
      return;
    }
    goBack();
  };

  if (loaded.kind === 'loading') {
    // Local SQLite answers at once: no spinner, just the ground colour.
    return <View style={styles.screen} />;
  }

  if (loaded.kind !== 'ready') {
    const copy = EMPTY_COPY[loaded.kind];
    return (
      <View style={styles.empty} testID="session-detail-empty">
        <Text style={styles.emptyTitle} accessibilityRole="header">
          {copy.title}
        </Text>
        <Text style={styles.emptyBody}>{copy.body}</Text>
        <Button label="Volver" variant="secondary" onPress={goBack} testID="session-detail-back" />
      </View>
    );
  }

  const { session, names, recordSetIds } = loaded;
  const sets = sessionSets(session);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.date} accessibilityRole="header" testID="session-detail-date">
        {session.name ?? formatSessionDate(session.startedAt)}
      </Text>
      {session.name ? (
        <Text style={styles.dateSub} testID="session-detail-date-sub">
          {formatSessionDate(session.startedAt)}
        </Text>
      ) : null}

      <View style={styles.summary}>
        <Stat
          testID="session-detail-duration"
          label="Duración"
          value={formatSessionDuration(session)}
        />
        <Stat testID="session-detail-sets" label="Series" value={setCountLabel(session)} />
        <Stat
          testID="session-detail-volume"
          label="Volumen"
          value={`${Math.round(sessionVolume(sets))} kg`}
        />
      </View>

      {session.exercises.map((exercise) => (
        <View
          key={exercise.id}
          style={styles.exercise}
          testID={`session-detail-exercise-${exercise.id}`}
        >
          <Text style={styles.exerciseName} accessibilityRole="header">
            {names[exercise.exerciseId] ?? exercise.exerciseId}
          </Text>
          {exercise.sets.map((set) => (
            <View key={set.id} style={styles.setRow}>
              <Text style={styles.setText} testID={`session-detail-set-${set.id}`}>
                {set.weightKg} kg × {set.reps}
              </Text>
              {set.isWarmup ? <Text style={styles.setTag}>Calentamiento</Text> : null}
              {recordSetIds.has(set.id) ? <RecordMark setId={set.id} /> : null}
            </View>
          ))}
          {exercise.timedSets.map((set) => (
            <View key={set.id} style={styles.setRow}>
              <Text style={styles.setText} testID={`session-detail-timed-set-${set.id}`}>
                {timedSetLabel(set)}
              </Text>
            </View>
          ))}
        </View>
      ))}

      <Button
        label="Repetir"
        accessibilityLabel="Repetir entrenamiento"
        onPress={() => void repeat()}
        disabled={repeating}
        testID="session-detail-repeat"
      />
      <Button
        label="Más acciones"
        accessibilityLabel="Más acciones del entrenamiento"
        variant="secondary"
        onPress={() => setActionsFor(session)}
        testID="session-detail-actions"
      />
      <AppAlertHost />
      <DeleteSessionSheet
        session={actionsFor}
        onConfirm={() => void remove()}
        onRename={(name) => void rename(name)}
        onClose={() => setActionsFor(null)}
      />
    </ScrollView>
  );
}

/** Back to wherever the lifter came from; Hoy when there is no history to pop. */
function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

function Stat({ label, value, testID }: { label: string; value: string; testID: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue} testID={testID}>
        {value}
      </Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

/**
 * A quiet mark for a set that holds a record. `PRBadge` is the celebration
 * (entrance animation, haptic); a review list must not celebrate again.
 */
function RecordMark({ setId }: { setId: string }) {
  return (
    <View
      style={styles.record}
      accessible
      accessibilityRole="text"
      accessibilityLabel="Récord personal"
      testID={`session-detail-pr-${setId}`}
    >
      <Text style={styles.recordStar}>★</Text>
      <Text style={styles.recordText}>Récord</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  content: { padding: space.lg, gap: space.md },
  date: {
    fontFamily: font.display,
    fontSize: fontSize.title,
    lineHeight: lineHeight.title,
    color: color.ink,
    textTransform: 'uppercase',
  },
  dateSub: {
    fontFamily: font.body,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: color.inkSecondary,
    fontVariant: ['tabular-nums'],
  },
  summary: {
    flexDirection: 'row',
    backgroundColor: color.surface,
    borderRadius: radius.lg,
    borderWidth: size.hairline,
    borderColor: color.border,
    padding: space.md,
  },
  stat: { flex: 1, alignItems: 'center', gap: space.xxs },
  statValue: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: color.ink,
    fontVariant: ['tabular-nums'],
  },
  statLabel: {
    fontFamily: font.body,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: color.inkSecondary,
  },
  exercise: {
    backgroundColor: color.surface,
    borderRadius: radius.md,
    borderWidth: size.hairline,
    borderColor: color.border,
    padding: space.md,
    gap: space.xs,
  },
  exerciseName: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: color.ink,
  },
  setRow: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  setText: {
    fontFamily: font.body,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.ink,
    fontVariant: ['tabular-nums'],
  },
  setTag: {
    fontFamily: font.body,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: color.inkSecondary,
  },
  record: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xxs,
    backgroundColor: color.accentSubtle,
    borderWidth: size.hairline,
    borderColor: color.accent,
    borderRadius: radius.pill,
    paddingHorizontal: space.xs,
  },
  recordStar: {
    color: color.accent,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
  },
  recordText: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: color.ink,
  },
  empty: {
    flex: 1,
    backgroundColor: color.bg,
    justifyContent: 'center',
    padding: space.lg,
    gap: space.md,
  },
  emptyTitle: {
    fontFamily: font.display,
    fontSize: fontSize.title,
    lineHeight: lineHeight.title,
    color: color.ink,
  },
  emptyBody: {
    fontFamily: font.body,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: color.inkSecondary,
  },
});
