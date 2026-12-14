import type { TimedBlock } from '@/domain/routine';

/**
 * The pure engine behind the interval timer.
 *
 * A plan is the flat list of phases (work, rest) a block runs through; a run is
 * the position in it. Time is a wall-clock deadline, never a tick counter, so
 * the countdown stays right after the app is backgrounded and one `advance`
 * catches up however many phases went by. Every function takes `now` instead
 * of reading the clock, which keeps them deterministic to test.
 */

export type IntervalPhaseKind = 'work' | 'rest';

export interface IntervalPhase {
  kind: IntervalPhaseKind;
  /** 1-based round this phase belongs to. */
  round: number;
  /** The exercise on a work phase, «Descanso» on a rest phase. */
  label: string;
  seconds: number;
  /** The exercise of the next work phase, or null on the last one. */
  next: string | null;
}

export interface IntervalPlan {
  title: string;
  rounds: number;
  phases: IntervalPhase[];
}

export const REST_LABEL = 'Descanso';

function withNext(phases: Omit<IntervalPhase, 'next'>[]): IntervalPhase[] {
  return phases.map((phase, index) => ({
    ...phase,
    next: phases.slice(index + 1).find((later) => later.kind === 'work')?.label ?? null,
  }));
}

/** Every interval of every round, each followed by the block's rest (when it has one). */
export function planForBlock(block: TimedBlock): IntervalPlan {
  const phases: Omit<IntervalPhase, 'next'>[] = [];
  for (let round = 1; round <= block.rounds; round += 1) {
    for (const interval of block.intervals) {
      phases.push({
        kind: 'work',
        round,
        label: interval.exerciseName,
        seconds: interval.workSeconds,
      });
      if (block.restSeconds > 0) {
        phases.push({ kind: 'rest', round, label: REST_LABEL, seconds: block.restSeconds });
      }
    }
  }
  return { title: block.name, rounds: block.rounds, phases: withNext(phases) };
}

/** One work phase, for a target in seconds such as a plank. */
export function planForTarget(exerciseName: string, seconds: number): IntervalPlan {
  return {
    title: exerciseName,
    rounds: 1,
    phases: withNext([{ kind: 'work', round: 1, label: exerciseName, seconds }]),
  };
}

export function planSeconds(plan: IntervalPlan): number {
  return plan.phases.reduce((total, phase) => total + phase.seconds, 0);
}

export interface RunState {
  /** Index of the current phase. */
  index: number;
  /** When the current phase ends, or null while paused or finished. */
  deadlineMs: number | null;
  /** Time left in the current phase while paused, otherwise null. */
  pausedRemainingMs: number | null;
  /** Active time of the phases already left behind. */
  doneMs: number;
  finished: boolean;
}

function phaseAt(plan: IntervalPlan, index: number): IntervalPhase {
  const phase = plan.phases[index];
  if (!phase) {
    throw new Error('Interval plan has no phase at that index');
  }
  return phase;
}

export function startRun(plan: IntervalPlan, now: number): RunState {
  return {
    index: 0,
    deadlineMs: now + phaseAt(plan, 0).seconds * 1000,
    pausedRemainingMs: null,
    doneMs: 0,
    finished: false,
  };
}

function remainingMs(run: RunState, plan: IntervalPlan, now: number): number {
  if (run.finished) return 0;
  if (run.pausedRemainingMs !== null) return run.pausedRemainingMs;
  if (run.deadlineMs === null) return phaseAt(plan, run.index).seconds * 1000;
  return Math.max(0, run.deadlineMs - now);
}

/** Whole seconds left in the current phase, rounded up like the rest timer. */
export function remainingSeconds(run: RunState, plan: IntervalPlan, now: number): number {
  return Math.ceil(remainingMs(run, plan, now) / 1000);
}

/** Seconds left from now to the end of the plan. */
export function remainingTotalSeconds(run: RunState, plan: IntervalPlan, now: number): number {
  if (run.finished) return 0;
  const later = plan.phases.slice(run.index + 1).reduce((total, phase) => total + phase.seconds, 0);
  return remainingSeconds(run, plan, now) + later;
}

/** Leaves the phases whose deadline already passed, keeping the overflow for the next one. */
export function advance(run: RunState, plan: IntervalPlan, now: number): RunState {
  if (run.finished || run.deadlineMs === null || now < run.deadlineMs) return run;

  let { index, deadlineMs, doneMs } = run;
  while (deadlineMs !== null && now >= deadlineMs) {
    doneMs += phaseAt(plan, index).seconds * 1000;
    if (index === plan.phases.length - 1) {
      return { index, deadlineMs: null, pausedRemainingMs: null, doneMs, finished: true };
    }
    index += 1;
    deadlineMs += phaseAt(plan, index).seconds * 1000;
  }
  return { index, deadlineMs, pausedRemainingMs: null, doneMs, finished: false };
}

export function pauseRun(run: RunState, now: number): RunState {
  if (run.finished || run.deadlineMs === null) return run;
  return {
    ...run,
    deadlineMs: null,
    pausedRemainingMs: Math.max(0, run.deadlineMs - now),
  };
}

export function resumeRun(run: RunState, now: number): RunState {
  if (run.finished || run.pausedRemainingMs === null) return run;
  return { ...run, deadlineMs: now + run.pausedRemainingMs, pausedRemainingMs: null };
}

/** Leaves the current phase now. Skipping the last one finishes the run; a pause stays paused. */
export function skipPhase(run: RunState, plan: IntervalPlan, now: number): RunState {
  if (run.finished) return run;
  const phase = phaseAt(plan, run.index);
  const spentMs = phase.seconds * 1000 - remainingMs(run, plan, now);
  const doneMs = run.doneMs + spentMs;
  if (run.index === plan.phases.length - 1) {
    return { index: run.index, deadlineMs: null, pausedRemainingMs: null, doneMs, finished: true };
  }
  const index = run.index + 1;
  const nextMs = phaseAt(plan, index).seconds * 1000;
  const paused = run.pausedRemainingMs !== null;
  return {
    index,
    deadlineMs: paused ? null : now + nextMs,
    pausedRemainingMs: paused ? nextMs : null,
    doneMs,
    finished: false,
  };
}

/** Whole seconds of active time so far: the phases left behind plus the current one. */
export function activeSeconds(run: RunState, plan: IntervalPlan, now: number): number {
  if (run.finished) return Math.floor(run.doneMs / 1000);
  const current = phaseAt(plan, run.index).seconds * 1000 - remainingMs(run, plan, now);
  return Math.floor((run.doneMs + current) / 1000);
}

/** Rounds passed from start to end; every round once the run finished. */
export function roundsCompleted(run: RunState, plan: IntervalPlan): number {
  if (run.finished) return plan.rounds;
  return phaseAt(plan, run.index).round - 1;
}
