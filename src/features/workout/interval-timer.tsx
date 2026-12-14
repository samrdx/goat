import { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { formatTimedDuration } from '@/features/history/session-format';
import { appAlert } from '@/ui/app-alert';
import { formatRestSeconds } from '@/ui/components/RestTimer';
import { color, font, fontSize, lineHeight, radius, size, space } from '@/ui/theme';
import { intervalFinishedFeedback, intervalTransitionFeedback } from './interval-feedback';
import {
  activeSeconds,
  advance,
  type IntervalPlan,
  pauseRun,
  planSeconds,
  remainingSeconds,
  remainingTotalSeconds,
  resumeRun,
  roundsCompleted,
  skipPhase,
  startRun,
} from './interval-run';
import { cancelRestFinished, scheduleIntervalFinished } from './rest-notifications';

/** How often the countdown re-reads the clock; the deadline logic is exact either way. */
const TICK_MS = 250;

export interface IntervalResult {
  /** Active seconds of the run (pauses excluded), at least what was done. */
  durationSeconds: number;
  /** Rounds passed from start to end; 0 when the run stopped inside the first one. */
  rounds: number;
  /** The run reached its end; false for a partial run the lifter chose to save. */
  completed: boolean;
}

export interface IntervalTimerProps {
  plan: IntervalPlan;
  /** The run ended, or the lifter chose to save a partial one. */
  onFinish: (result: IntervalResult) => void;
  /** The lifter closed it and chose to save nothing. */
  onDiscard: () => void;
}

/**
 * Full-screen interval timer: rounds of work and rest with a big countdown, the
 * current and next exercise, pause and skip, a haptic on each transition, and a
 * notification (a visible alert on the web) when it ends.
 *
 * It saves nothing itself: it reports the result and the owner logs it, so a
 * block and a single timed target share one screen. Closing early asks before
 * keeping a partial run.
 */
export function IntervalTimer({ plan, onFinish, onDiscard }: IntervalTimerProps) {
  const [run, setRun] = useState(() => startRun(plan, Date.now()));
  const [now, setNow] = useState(() => Date.now());
  const reportedRef = useRef(false);
  const notificationRef = useRef<string | null>(null);
  const previousRef = useRef({ index: run.index, finished: run.finished });

  const paused = run.pausedRemainingMs !== null;
  const phase = plan.phases[run.index] ?? plan.phases[plan.phases.length - 1];

  useEffect(() => {
    if (run.finished || paused) return;
    const timer = setInterval(() => {
      const tickAt = Date.now();
      setNow(tickAt);
      setRun((current) => advance(current, plan, tickAt));
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [run.finished, paused, plan]);

  // A haptic on every phase change, skips included.
  useEffect(() => {
    const previous = previousRef.current;
    previousRef.current = { index: run.index, finished: run.finished };
    if (run.finished || run.index === previous.index) return;
    void intervalTransitionFeedback(phase?.kind ?? 'work');
  }, [run.index, run.finished, phase?.kind]);

  // The end notification follows the run: moved by pause, resume and skip.
  // biome-ignore lint/correctness/useExhaustiveDependencies: it must re-plan only when the phase or the pause changes, not on every tick.
  useEffect(() => {
    let cancelled = false;
    const previous = notificationRef.current;
    notificationRef.current = null;
    void (async () => {
      await cancelRestFinished(previous);
      if (cancelled || run.finished || paused) return;
      const id = await scheduleIntervalFinished(remainingTotalSeconds(run, plan, Date.now()));
      if (cancelled) {
        await cancelRestFinished(id);
        return;
      }
      notificationRef.current = id;
    })();
    return () => {
      cancelled = true;
    };
  }, [run.index, run.finished, paused, plan]);

  useEffect(
    () => () => {
      void cancelRestFinished(notificationRef.current);
    },
    [],
  );

  const result = useCallback(
    (completed: boolean): IntervalResult => ({
      durationSeconds: activeSeconds(run, plan, Date.now()),
      rounds: roundsCompleted(run, plan),
      completed,
    }),
    [run, plan],
  );

  useEffect(() => {
    if (!run.finished || reportedRef.current) return;
    reportedRef.current = true;
    const done = result(true);
    void intervalFinishedFeedback();
    if (Platform.OS === 'web') {
      // No OS notification in a browser tab: say it where the lifter is looking.
      appAlert.alert(
        'Temporizador terminado',
        `${plan.title} · ${formatTimedDuration(done.durationSeconds)}`,
      );
    }
    onFinish(done);
  }, [run.finished, result, plan.title, onFinish]);

  const togglePause = () => {
    const at = Date.now();
    setNow(at);
    setRun((current) =>
      current.pausedRemainingMs === null ? pauseRun(current, at) : resumeRun(current, at),
    );
  };

  const skip = () => {
    const at = Date.now();
    setNow(at);
    setRun((current) => skipPhase(current, plan, at));
  };

  const requestClose = useCallback(() => {
    if (run.finished) return;
    const at = Date.now();
    const spent = activeSeconds(run, plan, at);
    if (spent < 1) {
      onDiscard();
      return;
    }
    // The clock stops while the question is open.
    setRun((current) => pauseRun(current, at));
    appAlert.alert(
      'Terminar temporizador',
      `Llevás ${formatTimedDuration(spent)} de ${formatTimedDuration(planSeconds(plan))}. ¿Guardar lo hecho?`,
      [
        {
          text: 'Seguir',
          style: 'cancel',
          onPress: () => setRun((current) => resumeRun(current, Date.now())),
        },
        {
          text: 'Guardar parcial',
          onPress: () =>
            onFinish({
              durationSeconds: spent,
              rounds: roundsCompleted(run, plan),
              completed: false,
            }),
        },
        { text: 'Descartar', style: 'destructive', onPress: onDiscard },
      ],
    );
  }, [run, plan, onFinish, onDiscard]);

  // Android back asks the same question as the close button.
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      requestClose();
      return true;
    });
    return () => subscription.remove();
  }, [requestClose]);

  if (!phase) return null;

  const seconds = remainingSeconds(run, plan, now);
  const isRest = phase.kind === 'rest';
  const roundLine = plan.rounds > 1 ? `Ronda ${phase.round}/${plan.rounds} · ` : '';
  const total = remainingTotalSeconds(run, plan, now);

  return (
    <View style={styles.overlay} testID="interval-timer">
      <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <Text style={styles.title} accessibilityRole="header" numberOfLines={1}>
            {plan.title}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cerrar temporizador"
            testID="interval-timer-close"
            onPress={requestClose}
            style={styles.closeButton}
          >
            <Text style={styles.closeLabel}>Cerrar</Text>
          </Pressable>
        </View>

        <View style={styles.body}>
          <Text style={styles.round} testID="interval-timer-round">
            {roundLine}
            {isRest ? 'DESCANSO' : 'TRABAJO'}
          </Text>
          <Text
            style={[styles.countdown, isRest ? styles.countdownRest : null]}
            accessibilityLabel={`${seconds} segundos`}
            testID="interval-timer-countdown"
          >
            {formatRestSeconds(seconds)}
          </Text>
          <Text style={styles.current} testID="interval-timer-current">
            {phase.label}
          </Text>
          {phase.next ? (
            <Text style={styles.next} testID="interval-timer-next">
              Sigue {phase.next}
            </Text>
          ) : null}
          {paused ? (
            <Text style={styles.paused} testID="interval-timer-paused">
              En pausa
            </Text>
          ) : null}
          {plan.phases.length > 1 ? (
            <Text style={styles.total} testID="interval-timer-total">
              Quedan {formatRestSeconds(total)}
            </Text>
          ) : null}
        </View>

        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={paused ? 'Reanudar' : 'Pausa'}
            testID="interval-timer-pause"
            onPress={togglePause}
            style={({ pressed }) => [styles.primary, pressed ? styles.primaryPressed : null]}
          >
            <Text style={styles.primaryLabel}>{paused ? 'Reanudar' : 'Pausa'}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Saltar"
            testID="interval-timer-skip"
            onPress={skip}
            style={({ pressed }) => [styles.secondary, pressed ? styles.secondaryPressed : null]}
          >
            <Text style={styles.secondaryLabel}>Saltar</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFill, backgroundColor: color.bg },
  screen: { flex: 1, padding: space.lg, gap: space.lg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  title: {
    flex: 1,
    fontFamily: font.display,
    fontSize: fontSize.title,
    lineHeight: lineHeight.title,
    color: color.ink,
    textTransform: 'uppercase',
  },
  closeButton: {
    minHeight: size.touchMin,
    minWidth: size.touchMin,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.sm,
  },
  closeLabel: {
    fontFamily: font.bodyMedium,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.inkSecondary,
  },
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.xs },
  round: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.inkSecondary,
    fontVariant: ['tabular-nums'],
  },
  countdown: {
    fontFamily: font.display,
    fontSize: fontSize.displayXl,
    lineHeight: lineHeight.displayXl,
    color: color.ink,
    fontVariant: ['tabular-nums'],
  },
  countdownRest: { color: color.inkSecondary },
  current: {
    fontFamily: font.display,
    fontSize: fontSize.headline,
    lineHeight: lineHeight.headline,
    color: color.ink,
    textTransform: 'uppercase',
    textAlign: 'center',
  },
  next: {
    fontFamily: font.body,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: color.inkSecondary,
    textAlign: 'center',
  },
  paused: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.warning,
  },
  total: {
    marginTop: space.md,
    fontFamily: font.body,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: color.inkMuted,
    fontVariant: ['tabular-nums'],
  },
  actions: { flexDirection: 'row', gap: space.sm },
  primary: {
    flex: 1,
    minHeight: size.touchMin,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    backgroundColor: color.accent,
  },
  primaryPressed: { backgroundColor: color.accentPressed },
  primaryLabel: { fontFamily: font.bodySemibold, fontSize: fontSize.body, color: color.bg },
  secondary: {
    flex: 1,
    minHeight: size.touchMin,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    borderWidth: size.hairline,
    borderColor: color.border,
  },
  secondaryPressed: { backgroundColor: color.surface },
  secondaryLabel: { fontFamily: font.bodyMedium, fontSize: fontSize.body, color: color.ink },
});
