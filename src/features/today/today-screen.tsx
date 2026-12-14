import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { useDatabase } from '@/data/provider';
import type { SavedRoutine } from '@/domain/routine';
import { buildWeekStreak, type WeekStreak } from '@/domain/streak';
import type { WorkoutSession } from '@/domain/types';
import { sessionVolume } from '@/domain/volume';
import type { WeeklyPlan } from '@/domain/weekly-plan';
import { routineIdForDate, weekdayOf } from '@/domain/weekly-plan';
import {
  exerciseCountLabel,
  formatSessionDate,
  formatSessionDuration,
  formatTimeAgo,
  sessionHasWork,
  sessionSets,
  setCountLabel,
} from '@/features/history/session-format';
import { CATALOGUE_ROUTINES } from '@/features/routines/routines-data';
import { useStartRoutine } from '@/features/routines/use-start-routine';
import { AppAlertHost, appAlert } from '@/ui/app-alert';
import { Card } from '@/ui/components';
import { useFloatingBarMetrics } from '@/ui/floating-bar';
import { decorativeSvg } from '@/ui/svg-a11y';
import { color, font, fontSize, lineHeight, radius, size, space } from '@/ui/theme';
import { DeleteSessionSheet } from './delete-session-sheet';
import { OpenSessionRow } from './open-session-row';
import { PlannedRoutineCard } from './planned-routine-card';
import { StartTray } from './start-tray';
import { localWeekBounds, StreakBar } from './streak-bar';
import { useSessionDeletion } from './use-session-deletion';

/** Open sessions shown in "En curso"; the rest are one tap away in Historial. */
const OPEN_VISIBLE = 5;
const RECENT_VISIBLE = 5;

interface TodayData {
  /** The newest open sessions, at most `OPEN_VISIBLE`. */
  open: WorkoutSession[];
  /** Every open session, for `Ver todas (N)`. */
  openCount: number;
  recent: WorkoutSession[];
  /** Newest session shown in `recent`: it is what `Repetir último` clones. */
  lastFinished: WorkoutSession | null;
  /** Saved routines, for the «Rutina guardada» option of the start tray. */
  savedRoutines: SavedRoutine[];
  /** Monday-to-Sunday streak for the current local week; `null` when loading failed. */
  streak: WeekStreak | null;
  /** The routine the weekly plan proposes for today, or `null` when there is none. */
  planned: { weekday: number; routine: SavedRoutine } | null;
}

export function TodayScreen() {
  const { status, repositories } = useDatabase();
  const [data, setData] = useState<TodayData | null>(null);
  // State alone only blocks the next render; the ref blocks a second press in the same frame.
  const startingRef = useRef(false);
  const [repeating, setRepeating] = useState(false);
  const [trayOpen, setTrayOpen] = useState(false);
  const metrics = useFloatingBarMetrics();
  const startRoutine = useStartRoutine();
  // State alone only blocks the next render; the ref blocks a second press in the same frame.
  const repeatingRef = useRef(false);

  const load = useCallback(
    async (isCancelled: () => boolean) => {
      if (!repositories) return;
      try {
        const now = new Date();
        const { fromIso, toIso } = localWeekBounds(now);
        // The streak is extra information: if its reads fail, Hoy still shows
        // the sessions and only the bar is left out.
        const streakPromise = Promise.all([
          repositories.session.listSessionsStartedBetween(fromIso, toIso),
          repositories.routine.list(),
          repositories.exercise.listAll(),
        ])
          .then(([weekSessions, savedRoutines, catalogue]) =>
            buildWeekStreak({
              now,
              sessions: weekSessions,
              routines: [...CATALOGUE_ROUTINES, ...savedRoutines],
              exerciseNames: Object.fromEntries(
                catalogue.map((exercise) => [exercise.id, exercise.name]),
              ),
            }),
          )
          .catch(() => null);
        // Extra too: without them the tray only loses «Rutina guardada» entries.
        const savedPromise = repositories.routine.list().catch((): SavedRoutine[] => []);
        // Extra as well: without the plan Hoy simply proposes nothing.
        const planPromise = Promise.resolve()
          .then(() => repositories.weeklyPlan.get())
          .catch((): WeeklyPlan => ({}));
        const [openCount, open, finished, streak, savedRoutines, plan] = await Promise.all([
          repositories.session.countOpenSessions(),
          repositories.session.listOpenSessions(OPEN_VISIBLE),
          repositories.session.listFinishedSessions(RECENT_VISIBLE),
          streakPromise,
          savedPromise,
          planPromise,
        ]);
        if (isCancelled()) return;
        const recent = finished.filter(sessionHasWork).slice(0, RECENT_VISIBLE);
        const plannedId = routineIdForDate(now, plan);
        const plannedRoutine =
          plannedId === null
            ? undefined
            : [...CATALOGUE_ROUTINES, ...savedRoutines].find((routine) => routine.id === plannedId);
        setData({
          open,
          openCount,
          planned: plannedRoutine ? { weekday: weekdayOf(now), routine: plannedRoutine } : null,
          recent,
          // "Repetir último" clones what "Recientes" lists first, never a hidden empty session.
          lastFinished: recent[0] ?? null,
          savedRoutines,
          streak,
        });
      } catch {
        if (!isCancelled()) {
          setData({
            open: [],
            openCount: 0,
            recent: [],
            lastFinished: null,
            savedRoutines: [],
            streak: null,
            planned: null,
          });
        }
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

  // Leaving Hoy (another tab, a pushed route) must not bring the tray back open.
  useFocusEffect(
    useCallback(() => {
      return () => setTrayOpen(false);
    }, []),
  );

  // Android back closes the tray first instead of leaving the app.
  useEffect(() => {
    if (!trayOpen) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      setTrayOpen(false);
      return true;
    });
    return () => subscription.remove();
  }, [trayOpen]);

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

  const start = async () => {
    setTrayOpen(false);
    if (!repositories || startingRef.current) return;
    startingRef.current = true;
    try {
      const session = await repositories.session.startSession();
      router.push(`/workout/${session.id}`);
    } finally {
      startingRef.current = false;
    }
  };

  const repeatLast = async () => {
    setTrayOpen(false);
    if (!repositories || !data?.lastFinished || repeatingRef.current) return;
    repeatingRef.current = true;
    setRepeating(true);
    try {
      const session = await repositories.session.repeatSession(data.lastFinished.id);
      router.push(`/workout/${session.id}`);
    } catch {
      appAlert.alert('No se pudo repetir el entrenamiento', 'Volvé a intentarlo.');
    } finally {
      repeatingRef.current = false;
      setRepeating(false);
    }
  };

  const databaseLabel =
    status === 'ready'
      ? 'Base local lista'
      : status === 'error'
        ? 'Error de base'
        : 'Abriendo base';

  const open = data?.open ?? [];
  const openCount = data?.openCount ?? 0;
  const recent = data?.recent ?? [];
  const hasAnySession = open.length > 0 || recent.length > 0;
  const lastFinished = data?.lastFinished ?? null;
  const planned = data?.planned ?? null;
  const ctaBottom = metrics.barTop + space.sm;

  const goExplore = () => {
    setTrayOpen(false);
    router.navigate('/explore');
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView
        testID="today-scroll"
        contentContainerStyle={[
          styles.content,
          { paddingBottom: ctaBottom + size.touchMin + space.md },
        ]}
      >
        <Text style={styles.brand} accessibilityRole="header" testID="home-brand">
          GOAT
        </Text>

        {data?.streak ? <StreakBar streak={data.streak} /> : null}

        {planned ? (
          <PlannedRoutineCard
            weekday={planned.weekday}
            routine={planned.routine}
            onStart={() => void startRoutine(planned.routine)}
          />
        ) : null}

        {open.length > 0 ? (
          <View style={styles.section} testID="today-open-sessions">
            <Text style={styles.sectionTitle} accessibilityRole="header">
              En curso
            </Text>
            {open.slice(0, OPEN_VISIBLE).map((session) => (
              <OpenSessionRow
                key={session.id}
                session={session}
                testIDPrefix="today"
                onOpen={() => router.push(`/workout/${session.id}`)}
                onOpenMenu={deletion.request}
              />
            ))}
            {openCount > OPEN_VISIBLE ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Ver todas (${openCount})`}
                testID="today-open-sessions-all"
                onPress={() => router.navigate('/history')}
                style={({ pressed }) => [styles.seeAll, pressed ? styles.seeAllPressed : null]}
              >
                <Text style={styles.seeAllLabel}>Ver todas ({openCount})</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}

        {recent.length > 0 ? (
          <View style={styles.section} testID="today-recent-sessions">
            <Text style={styles.sectionTitle} accessibilityRole="header">
              Recientes
            </Text>
            {recent.map((session) => {
              const date = formatSessionDate(session.startedAt);
              const sets = setCountLabel(session);
              const volume = Math.round(sessionVolume(sessionSets(session)));
              const title = session.name ?? `Sesión del ${date}`;
              return (
                <View key={session.id} style={styles.recentRow}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${title}, ${exerciseCountLabel(session)}, ${sets}, ${volume} kg`}
                    testID={`today-recent-session-${session.id}`}
                    onPress={() => router.push(`/session/${session.id}`)}
                    style={({ pressed }) => [styles.recent, pressed ? styles.recentPressed : null]}
                  >
                    <View style={styles.recentHeader}>
                      <Text
                        style={styles.recentDate}
                        testID={`today-recent-session-date-${session.id}`}
                      >
                        {title}
                      </Text>
                      <Text style={styles.recentDuration}>{formatSessionDuration(session)}</Text>
                    </View>
                    <Text style={styles.recentMeta}>
                      {sets} · {volume} kg
                    </Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Opciones de ${title}`}
                    testID={`today-recent-session-menu-${session.id}`}
                    onPress={() => deletion.request(session)}
                    style={({ pressed }) => [
                      styles.recentMenu,
                      pressed ? styles.recentPressed : null,
                    ]}
                  >
                    <Text style={styles.recentMenuGlyph}>⋯</Text>
                  </Pressable>
                </View>
              );
            })}
          </View>
        ) : null}

        {data && !hasAnySession ? (
          <Card
            title="Todavía no hay series."
            subtitle="Arrancá un entrenamiento y las series quedan guardadas en el teléfono."
            testID="home-empty-state"
          />
        ) : null}

        <Text style={styles.status} testID="home-database-status">
          {databaseLabel}
        </Text>
      </ScrollView>

      {trayOpen ? (
        <StartTray
          bottom={ctaBottom}
          lastSession={
            lastFinished
              ? {
                  title:
                    lastFinished.name ?? `Sesión del ${formatSessionDate(lastFinished.startedAt)}`,
                  ago: formatTimeAgo(lastFinished.finishedAt ?? lastFinished.startedAt),
                }
              : null
          }
          repeatBusy={repeating}
          savedRoutines={data?.savedRoutines ?? []}
          onClose={() => setTrayOpen(false)}
          onStartEmpty={() => void start()}
          onRepeatLast={() => void repeatLast()}
          onStartRoutine={(routine) => {
            setTrayOpen(false);
            void startRoutine(routine);
          }}
          onExplore={goExplore}
        />
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Empezar entrenamiento"
          accessibilityHint="Abre las opciones para arrancar"
          testID="home-start-session"
          onPress={() => setTrayOpen(true)}
          style={({ pressed }) => [
            styles.primary,
            { bottom: ctaBottom },
            pressed && styles.primaryPressed,
          ]}
        >
          <Svg
            width={size.icon}
            height={size.icon}
            viewBox="0 0 24 24"
            fill={color.bg}
            {...decorativeSvg}
          >
            <Path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" />
          </Svg>
          <Text style={styles.primaryLabel}>Empezar entrenamiento</Text>
        </Pressable>
      )}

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
  content: { padding: space.lg, gap: space.lg },
  brand: {
    fontFamily: font.display,
    fontSize: fontSize.displayXl,
    lineHeight: lineHeight.displayXl,
    color: color.accent,
    letterSpacing: 1,
  },
  primary: {
    position: 'absolute',
    left: space.md,
    right: space.md,
    minHeight: size.touchMin,
    flexDirection: 'row',
    gap: space.xs,
    borderRadius: radius.md,
    backgroundColor: color.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryPressed: { backgroundColor: color.accentPressed },
  primaryLabel: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.body,
    color: color.bg,
  },
  section: { gap: space.xs },
  sectionTitle: {
    fontFamily: font.display,
    fontSize: fontSize.headline,
    lineHeight: lineHeight.headline,
    color: color.ink,
    textTransform: 'uppercase',
  },
  seeAll: {
    minHeight: size.touchMin,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    borderWidth: size.hairline,
    borderColor: color.border,
  },
  seeAllPressed: { backgroundColor: color.surfaceRaised },
  seeAllLabel: {
    fontFamily: font.bodyMedium,
    fontSize: fontSize.body,
    color: color.ink,
    fontVariant: ['tabular-nums'],
  },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: color.surface,
    borderRadius: radius.md,
    borderWidth: size.hairline,
    borderColor: color.border,
  },
  recent: {
    flex: 1,
    minHeight: size.touchMin,
    justifyContent: 'center',
    paddingVertical: space.md,
    paddingLeft: space.md,
    gap: space.xxs,
  },
  recentPressed: { backgroundColor: color.surfaceRaised },
  recentMenu: {
    width: size.touchMin,
    height: size.touchMin,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recentMenuGlyph: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.headline,
    lineHeight: lineHeight.headline,
    color: color.ink,
  },
  recentHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  recentDate: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.body,
    color: color.ink,
  },
  recentDuration: {
    fontFamily: font.body,
    fontSize: fontSize.caption,
    color: color.inkSecondary,
    fontVariant: ['tabular-nums'],
  },
  recentMeta: {
    fontFamily: font.body,
    fontSize: fontSize.caption,
    color: color.inkSecondary,
    fontVariant: ['tabular-nums'],
  },
  status: {
    fontFamily: font.body,
    fontSize: fontSize.caption,
    color: color.inkMuted,
  },
});
