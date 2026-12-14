import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useDatabase } from '@/data/provider';
import type { PersonalRecord, WorkoutSession } from '@/domain/types';
import { sessionVolume } from '@/domain/volume';
import { DeleteSessionSheet } from '@/features/today/delete-session-sheet';
import { OpenSessionRow } from '@/features/today/open-session-row';
import { useSessionDeletion } from '@/features/today/use-session-deletion';
import { AppAlertHost, appAlert } from '@/ui/app-alert';
import { Card } from '@/ui/components';
import { useFloatingBarMetrics } from '@/ui/floating-bar';
import { color, font, fontSize, lineHeight, radius, size, space } from '@/ui/theme';
import {
  exerciseCountLabel,
  formatSessionDate,
  formatSessionDuration,
  sessionHasWork,
  sessionSets,
  setCountLabel,
  timedSetLabel,
} from './session-format';

const SESSION_LIMIT = 20;
const RECORD_LIMIT = 5;

function recordValueLabel(record: PersonalRecord): string {
  if (record.kind === 'best_1rm_estimate') return `${record.value.toFixed(1)} kg est.`;
  if (record.kind === 'max_weight') return `${record.value} kg`;
  return `${record.value} reps`;
}

export function HistoryScreen() {
  const { status, repositories } = useDatabase();
  const metrics = useFloatingBarMetrics();
  const [openSessions, setOpenSessions] = useState<WorkoutSession[]>([]);
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [records, setRecords] = useState<PersonalRecord[]>([]);
  const [names, setNames] = useState<Record<string, string>>({});
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [detailsById, setDetailsById] = useState<Record<string, WorkoutSession>>({});

  const load = useCallback(
    async (isCancelled: () => boolean) => {
      if (!repositories) return;
      try {
        // Historial is where every open session can be reached, so it reads them all.
        const openCount = await repositories.session.countOpenSessions();
        const open = await repositories.session.listOpenSessions(openCount);
        const [loadedSessions, loadedRecords, catalogue] = await Promise.all([
          repositories.session.listFinishedSessions(SESSION_LIMIT),
          repositories.pr.listRecent(RECORD_LIMIT),
          repositories.exercise.listAll(),
        ]);
        if (isCancelled()) return;
        setOpenSessions(open);
        setSessions(loadedSessions.filter(sessionHasWork));
        setRecords(loadedRecords);
        setNames(Object.fromEntries(catalogue.map((exercise) => [exercise.id, exercise.name])));
      } catch {
        if (isCancelled()) return;
        setOpenSessions([]);
        setSessions([]);
        setRecords([]);
      }
    },
    [repositories],
  );

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      void load(() => cancelled);
      return () => {
        cancelled = true;
      };
    }, [load]),
  );

  const reload = useCallback(() => {
    void load(() => false);
  }, [load]);
  const deletion = useSessionDeletion(repositories?.session, reload);

  const rename = async (name: string) => {
    const target = deletion.pending;
    deletion.cancel();
    if (!target || !repositories) return;
    try {
      await repositories.session.renameSession(target.id, name);
    } catch {
      appAlert.alert('No se pudo renombrar el entrenamiento', 'Volvé a intentarlo.');
    }
    reload();
  };

  const toggleSession = async (session: WorkoutSession) => {
    const nextExpanded = !expandedIds[session.id];
    setExpandedIds((current) => ({ ...current, [session.id]: nextExpanded }));
    if (!nextExpanded || detailsById[session.id]) {
      return;
    }

    const sessionRepoWithDetail = repositories?.session as
      | (NonNullable<typeof repositories>['session'] & {
          getDetail?: (sessionId: string) => Promise<WorkoutSession | null>;
        })
      | undefined;

    if (typeof sessionRepoWithDetail?.getDetail === 'function') {
      try {
        const fetched = await sessionRepoWithDetail.getDetail(session.id);
        if (fetched) {
          setDetailsById((current) => ({ ...current, [session.id]: fetched }));
          return;
        }
      } catch {
        // Fall back to the session already loaded in memory.
      }
    }

    setDetailsById((current) => ({ ...current, [session.id]: session }));
  };

  const totals = useMemo(
    () => ({
      sessions: sessions.length,
      volume: sessions.reduce((sum, session) => sum + sessionVolume(sessionSets(session)), 0),
    }),
    [sessions],
  );

  if (status === 'loading') {
    return (
      <View style={styles.centered}>
        <Text style={styles.muted}>Abriendo la base…</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView
        testID="history-scroll"
        contentContainerStyle={[styles.content, { paddingBottom: metrics.contentInset + space.lg }]}
      >
        <Text style={styles.title} accessibilityRole="header">
          Historial
        </Text>

        {openSessions.length > 0 ? (
          <View style={styles.openBlock} testID="history-open-sessions">
            <Text style={styles.sectionTitle} accessibilityRole="header">
              En curso
            </Text>
            {openSessions.map((session) => (
              <OpenSessionRow
                key={session.id}
                session={session}
                testIDPrefix="history"
                onOpen={() => router.push(`/workout/${session.id}`)}
                onOpenMenu={deletion.request}
              />
            ))}
          </View>
        ) : null}

        {sessions.length === 0 && openSessions.length === 0 ? (
          <Card
            title="Sin sesiones todavía."
            subtitle="Cada entrenamiento que cierres aparece acá."
            testID="history-empty-state"
          />
        ) : sessions.length === 0 ? null : (
          <>
            <View style={styles.summary} testID="history-summary">
              <View style={styles.summaryItem}>
                <Text style={styles.summaryValue}>{totals.sessions}</Text>
                <Text style={styles.summaryLabel}>sesiones</Text>
              </View>
              <View style={styles.summaryDivider} />
              <View style={styles.summaryItem}>
                <Text style={styles.summaryValue}>{Math.round(totals.volume)}</Text>
                <Text style={styles.summaryLabel}>kg totales</Text>
              </View>
            </View>

            {sessions.map((session) => {
              const sets = sessionSets(session);
              const volume = Math.round(sessionVolume(sets));
              const isExpanded = Boolean(expandedIds[session.id]);
              const detailSession = detailsById[session.id] ?? session;
              const detailSets = sessionSets(detailSession);
              const detailVolume = Math.round(sessionVolume(detailSets));
              const formattedDate = formatSessionDate(session.startedAt);
              const title = session.name ?? `Sesión del ${formattedDate}`;

              return (
                <View
                  key={session.id}
                  style={styles.sessionWrapper}
                  testID={`history-session-${session.id}`}
                >
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ expanded: isExpanded }}
                    accessibilityLabel={`${title}, ${exerciseCountLabel(session)}, ${setCountLabel(session)}, ${volume} kg`}
                    testID={`history-session-card-${session.id}`}
                    onPress={() => void toggleSession(session)}
                    style={({ pressed }) => [
                      styles.sessionCard,
                      pressed ? styles.sessionCardPressed : null,
                    ]}
                  >
                    <View style={styles.sessionHeader}>
                      <Text style={styles.sessionDate}>{title}</Text>
                      <Text style={styles.sessionDuration}>{formatSessionDuration(session)}</Text>
                    </View>
                    <Text style={styles.sessionMeta}>
                      {exerciseCountLabel(session)} · {setCountLabel(session)} · {volume} kg
                    </Text>
                  </Pressable>

                  {isExpanded ? (
                    <View
                      style={styles.sessionDetail}
                      testID={`history-session-detail-${session.id}`}
                    >
                      <Text
                        style={styles.detailVolume}
                        testID={`history-session-volume-${session.id}`}
                      >
                        Volumen total: {detailVolume} kg
                      </Text>

                      {detailSession.exercises.map((exercise) => {
                        const exerciseName = names[exercise.exerciseId] ?? exercise.exerciseId;
                        return (
                          <View
                            key={exercise.id}
                            style={styles.detailExerciseBlock}
                            testID={`history-session-exercise-${exercise.id}`}
                          >
                            <Text style={styles.detailExerciseName}>{exerciseName}</Text>
                            <View style={styles.detailSetList}>
                              {exercise.sets.map((set) => (
                                <Text
                                  key={set.id}
                                  style={styles.detailSetText}
                                  testID={`history-session-set-${set.id}`}
                                >
                                  {set.weightKg} kg × {set.reps}
                                </Text>
                              ))}
                              {exercise.timedSets.map((set) => (
                                <Text
                                  key={set.id}
                                  style={styles.detailSetText}
                                  testID={`history-session-timed-set-${set.id}`}
                                >
                                  {timedSetLabel(set)}
                                </Text>
                              ))}
                            </View>
                          </View>
                        );
                      })}

                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Ver detalle completo"
                        testID={`history-session-detail-link-${session.id}`}
                        onPress={() => router.push(`/session/${session.id}`)}
                        style={({ pressed }) => [
                          styles.detailLink,
                          pressed ? styles.detailLinkPressed : null,
                        ]}
                      >
                        <Text style={styles.detailLinkText}>Ver detalle completo</Text>
                      </Pressable>
                    </View>
                  ) : null}
                </View>
              );
            })}
          </>
        )}

        {records.length > 0 ? (
          <View style={styles.recordsBlock} testID="history-records">
            <Text style={styles.sectionTitle} accessibilityRole="header">
              Récords
            </Text>
            {records.map((record) => {
              const exerciseName = names[record.exerciseId] ?? record.exerciseId;
              const value = recordValueLabel(record);
              return (
                <Pressable
                  key={record.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Ver ${exerciseName}, récord ${value}`}
                  testID={`history-record-${record.id}`}
                  onPress={() => router.push(`/exercise/${record.exerciseId}`)}
                  style={({ pressed }) => [
                    styles.recordRow,
                    pressed ? styles.recordRowPressed : null,
                  ]}
                >
                  <Text style={styles.recordName} numberOfLines={1}>
                    {exerciseName}
                  </Text>
                  <Text style={styles.recordValue}>{value}</Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </ScrollView>

      <DeleteSessionSheet
        session={deletion.pending}
        onConfirm={() => void deletion.confirm()}
        onRename={(name) => void rename(name)}
        onClose={deletion.cancel}
      />
      <AppAlertHost />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  content: { padding: space.lg, gap: space.sm },
  centered: {
    flex: 1,
    backgroundColor: color.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  muted: {
    fontFamily: font.body,
    fontSize: fontSize.body,
    color: color.inkSecondary,
  },
  title: {
    fontFamily: font.display,
    fontSize: fontSize.title,
    lineHeight: lineHeight.title,
    color: color.ink,
    marginBottom: space.xs,
  },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: color.surface,
    borderRadius: radius.lg,
    borderWidth: size.hairline,
    borderColor: color.border,
    padding: space.md,
    marginBottom: space.xs,
  },
  summaryItem: { flex: 1, alignItems: 'center', gap: space.xxs },
  summaryDivider: { width: size.hairline, alignSelf: 'stretch', backgroundColor: color.border },
  summaryValue: {
    fontFamily: font.display,
    fontSize: fontSize.title,
    lineHeight: lineHeight.title,
    color: color.ink,
    fontVariant: ['tabular-nums'],
  },
  summaryLabel: {
    fontFamily: font.body,
    fontSize: fontSize.caption,
    color: color.inkMuted,
  },
  sessionWrapper: {
    gap: space.xxs,
  },
  sessionCard: {
    minHeight: size.touchMin,
    justifyContent: 'center',
    backgroundColor: color.surface,
    borderRadius: radius.md,
    borderWidth: size.hairline,
    borderColor: color.border,
    padding: space.md,
    gap: space.xxs,
  },
  sessionCardPressed: {
    backgroundColor: color.surfaceRaised,
  },
  sessionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  sessionDate: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.body,
    color: color.ink,
  },
  sessionDuration: {
    fontFamily: font.body,
    fontSize: fontSize.caption,
    color: color.inkMuted,
    fontVariant: ['tabular-nums'],
  },
  sessionMeta: {
    fontFamily: font.body,
    fontSize: fontSize.caption,
    color: color.inkSecondary,
    fontVariant: ['tabular-nums'],
  },
  sessionDetail: {
    backgroundColor: color.surfaceRaised,
    borderRadius: radius.md,
    borderWidth: size.hairline,
    borderColor: color.border,
    padding: space.md,
    gap: space.sm,
  },
  detailVolume: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.ink,
    fontVariant: ['tabular-nums'],
  },
  detailExerciseBlock: {
    gap: space.xxs,
  },
  detailExerciseName: {
    fontFamily: font.bodyMedium,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.ink,
  },
  detailSetList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.xs,
  },
  detailSetText: {
    fontFamily: font.body,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: color.ink,
    fontVariant: ['tabular-nums'],
  },
  openBlock: { gap: space.xs, marginBottom: space.xs },
  recordsBlock: { marginTop: space.lg, gap: space.xs },
  sectionTitle: {
    fontFamily: font.display,
    fontSize: fontSize.headline,
    lineHeight: lineHeight.headline,
    color: color.ink,
    textTransform: 'uppercase',
  },
  recordRow: {
    minHeight: size.touchMin,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
    paddingHorizontal: space.md,
    backgroundColor: color.surface,
    borderRadius: radius.md,
    borderWidth: size.hairline,
    borderColor: color.border,
  },
  recordRowPressed: { backgroundColor: color.surfaceRaised },
  recordName: {
    flex: 1,
    fontFamily: font.body,
    fontSize: fontSize.callout,
    color: color.ink,
  },
  recordValue: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.callout,
    color: color.ink,
    fontVariant: ['tabular-nums'],
  },
  detailLink: {
    minHeight: size.touchMin,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    borderWidth: size.hairline,
    borderColor: color.border,
  },
  detailLinkPressed: { backgroundColor: color.surfaceRaised },
  detailLinkText: {
    fontFamily: font.bodyMedium,
    fontSize: fontSize.body,
    color: color.ink,
  },
});
