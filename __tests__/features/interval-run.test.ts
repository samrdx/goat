import type { TimedBlock } from '@/domain/routine';
import {
  activeSeconds,
  advance,
  pauseRun,
  planForBlock,
  planForTarget,
  planSeconds,
  remainingSeconds,
  remainingTotalSeconds,
  resumeRun,
  roundsCompleted,
  skipPhase,
  startRun,
} from '@/features/workout/interval-run';

const HIIT: TimedBlock = {
  name: 'Finisher HIIT',
  rounds: 4,
  restSeconds: 20,
  intervals: [
    { exerciseName: 'Kettlebell swing', workSeconds: 40 },
    { exerciseName: 'Mountain climbers', workSeconds: 40 },
  ],
};

describe('interval plan', () => {
  it('builds work and rest phases for every interval of every round', () => {
    const plan = planForBlock(HIIT);

    expect(plan.title).toBe('Finisher HIIT');
    expect(plan.rounds).toBe(4);
    expect(plan.phases).toHaveLength(16);
    expect(plan.phases.slice(0, 4)).toEqual([
      { kind: 'work', round: 1, label: 'Kettlebell swing', seconds: 40, next: 'Mountain climbers' },
      { kind: 'rest', round: 1, label: 'Descanso', seconds: 20, next: 'Mountain climbers' },
      { kind: 'work', round: 1, label: 'Mountain climbers', seconds: 40, next: 'Kettlebell swing' },
      { kind: 'rest', round: 1, label: 'Descanso', seconds: 20, next: 'Kettlebell swing' },
    ]);
    expect(plan.phases.at(-1)).toMatchObject({ kind: 'rest', round: 4, next: null });
    expect(planSeconds(plan)).toBe(480);
  });

  it('adds no rest phases when the block rests 0 seconds', () => {
    const plan = planForBlock({ ...HIIT, restSeconds: 0 });

    expect(plan.phases.every((phase) => phase.kind === 'work')).toBe(true);
    expect(plan.phases).toHaveLength(8);
  });

  it('plans a single work phase for a timed target such as a plank', () => {
    const plan = planForTarget('Plancha con peso', 45);

    expect(plan.title).toBe('Plancha con peso');
    expect(plan.rounds).toBe(1);
    expect(plan.phases).toEqual([
      { kind: 'work', round: 1, label: 'Plancha con peso', seconds: 45, next: null },
    ]);
  });
});

describe('interval run', () => {
  const plan = planForBlock({ ...HIIT, rounds: 2 });
  const T0 = 1_000_000;

  it('counts down the current phase from a wall-clock deadline', () => {
    const run = startRun(plan, T0);

    expect(remainingSeconds(run, plan, T0)).toBe(40);
    expect(remainingSeconds(run, plan, T0 + 13_000)).toBe(27);
    expect(remainingSeconds(run, plan, T0 + 13_200)).toBe(27);
  });

  it('moves to the next phase when the deadline passes and keeps the overflow', () => {
    const run = advance(startRun(plan, T0), plan, T0 + 42_000);

    expect(run.index).toBe(1);
    expect(remainingSeconds(run, plan, T0 + 42_000)).toBe(18);
  });

  it('catches up several phases after a throttled clock', () => {
    const run = advance(startRun(plan, T0), plan, T0 + 130_000);

    // 40 work + 20 rest + 40 work = 100 s, so 30 s into the 20 s rest of round 1's end.
    expect(run.index).toBe(4);
    expect(plan.phases[run.index]).toMatchObject({ round: 2, kind: 'work' });
  });

  it('finishes after the last phase with the planned duration', () => {
    const total = planSeconds(plan) * 1000;
    const run = advance(startRun(plan, T0), plan, T0 + total + 5_000);

    expect(run.finished).toBe(true);
    expect(activeSeconds(run, plan, T0 + total + 5_000)).toBe(240);
    expect(roundsCompleted(run, plan)).toBe(2);
  });

  it('does not move while paused and resumes with the remaining time', () => {
    const paused = pauseRun(startRun(plan, T0), T0 + 10_000);

    expect(advance(paused, plan, T0 + 500_000)).toBe(paused);
    expect(remainingSeconds(paused, plan, T0 + 500_000)).toBe(30);

    const resumed = resumeRun(paused, T0 + 500_000);
    expect(remainingSeconds(resumed, plan, T0 + 505_000)).toBe(25);
    expect(activeSeconds(resumed, plan, T0 + 505_000)).toBe(15);
  });

  it('skips the current phase and counts only the time actually spent', () => {
    const skipped = skipPhase(startRun(plan, T0), plan, T0 + 12_000);

    expect(skipped.index).toBe(1);
    expect(remainingSeconds(skipped, plan, T0 + 12_000)).toBe(20);
    expect(activeSeconds(skipped, plan, T0 + 12_000)).toBe(12);
  });

  it('keeps a skip paused when it happens while paused', () => {
    const paused = pauseRun(startRun(plan, T0), T0 + 5_000);
    const skipped = skipPhase(paused, plan, T0 + 9_000);

    expect(skipped.index).toBe(1);
    expect(remainingSeconds(skipped, plan, T0 + 60_000)).toBe(20);
  });

  it('finishes when the last phase is skipped', () => {
    const lastIndex = plan.phases.length - 1;
    const atLast = advance(startRun(plan, T0), plan, T0 + (planSeconds(plan) - 5) * 1000);
    expect(atLast.index).toBe(lastIndex);

    const done = skipPhase(atLast, plan, T0 + (planSeconds(plan) - 5) * 1000);
    expect(done.finished).toBe(true);
    expect(roundsCompleted(done, plan)).toBe(2);
  });

  it('counts the rounds fully passed while running', () => {
    expect(roundsCompleted(startRun(plan, T0), plan)).toBe(0);
    const secondRound = advance(startRun(plan, T0), plan, T0 + 125_000);
    expect(plan.phases[secondRound.index]?.round).toBe(2);
    expect(roundsCompleted(secondRound, plan)).toBe(1);
  });

  it('reports the seconds left in the whole plan', () => {
    const run = startRun(plan, T0);

    expect(remainingTotalSeconds(run, plan, T0)).toBe(240);
    expect(remainingTotalSeconds(run, plan, T0 + 15_000)).toBe(225);
  });
});
