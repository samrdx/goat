import type { RoutineExerciseTarget, SavedRoutine, TimedBlock } from '@/domain/routine';
import { buildWeekStreak } from '@/domain/streak';
import type { WorkoutSession } from '@/domain/types';

const SANTIAGO = 'America/Santiago';
/** Wednesday 2026-12-09 in Santiago; Monday 2026-12-07 is a past day of the week. */
const NOW = '2026-12-09T15:00:00.000Z';
const MONDAY = '2026-12-07T13:00:00.000Z';

const NAMES: Record<string, string> = {
  bench: 'Press banca',
  dbBench: 'Press plano con mancuernas',
  pullups: 'Dominadas',
  lat: 'Jalón al pecho',
  press: 'Press militar con mancuernas',
  row: 'Remo con barra',
  cableRow: 'Remo en polea baja',
  curl: 'Curl con barra',
  dips: 'Fondos en paralelas',
  pushdown: 'Extensión de tríceps en polea',
  lunges: 'Zancadas caminando',
  plank: 'Plancha con peso',
  swing: 'Kettlebell swing',
  climbers: 'Mountain climbers',
};

function target(
  exerciseName: string,
  sets: number,
  extra: Partial<RoutineExerciseTarget> = {},
): RoutineExerciseTarget {
  return {
    exerciseName,
    sets,
    reps: { min: 6, max: 8 },
    seconds: null,
    perLeg: false,
    supersetGroup: null,
    alternatives: [],
    ...extra,
  };
}

const HIIT: TimedBlock = {
  name: 'Finisher HIIT',
  rounds: 4,
  intervals: [
    { exerciseName: 'Kettlebell swing', workSeconds: 40 },
    { exerciseName: 'Mountain climbers', workSeconds: 40 },
  ],
  // 4 rounds x (40 + 20 + 40 + 20) = 480 s, the plan's "8 min".
  restSeconds: 20,
};

const TORSO_A_TARGETS: RoutineExerciseTarget[] = [
  target('Press banca', 4, { alternatives: ['Press plano con mancuernas'] }),
  target('Dominadas', 4, { alternatives: ['Jalón al pecho'] }),
  target('Press militar con mancuernas', 3),
  target('Remo con barra', 3, { alternatives: ['Remo en polea baja'] }),
  target('Curl con barra', 3, { supersetGroup: 'a' }),
  target('Fondos en paralelas', 3, {
    supersetGroup: 'a',
    alternatives: ['Extensión de tríceps en polea'],
  }),
];

function routine(overrides: Partial<SavedRoutine> = {}): SavedRoutine {
  return {
    id: 'torso-a',
    name: 'Torso A',
    subtitle: '',
    exerciseNames: TORSO_A_TARGETS.map((entry) => entry.exerciseName),
    level: 'intermediate',
    goal: 'hypertrophy',
    equipment: 'gym',
    createdAt: '2026-12-01T10:00:00.000Z',
    targets: TORSO_A_TARGETS,
    timedBlocks: [HIIT],
    ...overrides,
  };
}

interface Logged {
  /** Working sets logged on the exercise. */
  sets?: number;
  /** Warm-up sets logged on the exercise. */
  warmups?: number;
  /** Timed sets: `[durationSeconds, rounds, blockName]`. */
  timed?: [number, number | null, string | null][];
}

function session(
  logged: Record<string, Logged>,
  options: {
    routineId?: string | null;
    startedAt?: string;
    targetOverrides?: WorkoutSession['targetOverrides'];
  } = {},
): WorkoutSession {
  const startedAt = options.startedAt ?? MONDAY;
  return {
    id: 's1',
    name: null,
    startedAt,
    finishedAt: null,
    notes: null,
    routineId: options.routineId === undefined ? 'torso-a' : options.routineId,
    targetOverrides: options.targetOverrides ?? {},
    exercises: Object.entries(logged).map(([exerciseId, entry], index) => {
      const sessionExerciseId = `s1-${exerciseId}`;
      const working = entry.sets ?? 0;
      const warmups = entry.warmups ?? 0;
      return {
        id: sessionExerciseId,
        sessionId: 's1',
        exerciseId,
        position: index + 1,
        notes: null,
        sets: Array.from({ length: working + warmups }, (_, setIndex) => ({
          id: `${sessionExerciseId}-${setIndex + 1}`,
          sessionExerciseId,
          setNumber: setIndex + 1,
          weightKg: 60,
          reps: 8,
          rir: null,
          isWarmup: setIndex < warmups,
          completedAt: startedAt,
        })),
        timedSets: (entry.timed ?? []).map(([durationSeconds, rounds, blockName], timedIndex) => ({
          id: `${sessionExerciseId}-t${timedIndex + 1}`,
          sessionExerciseId,
          setNumber: timedIndex + 1,
          durationSeconds,
          rounds,
          blockName,
          completedAt: startedAt,
        })),
      };
    }),
  };
}

function mondayStatus(sessions: WorkoutSession[], routines: SavedRoutine[] = [routine()]) {
  const result = buildWeekStreak({
    now: NOW,
    timeZone: SANTIAGO,
    sessions,
    routines,
    exerciseNames: NAMES,
  });
  return result.days[0]?.status;
}

const FULL_MONDAY: Record<string, Logged> = {
  bench: { sets: 4 },
  pullups: { sets: 4 },
  press: { sets: 3 },
  row: { sets: 3 },
  curl: { sets: 3 },
  dips: { sets: 3 },
  swing: { timed: [[480, 4, 'Finisher HIIT']] },
};

describe('weekly program completion', () => {
  it('completes a full Monday: every target, the superset, an alternative and the HIIT block', () => {
    const monday = session({
      ...FULL_MONDAY,
      // Pull-ups swapped for the lat pulldown, and dips for the cable pushdown.
      pullups: { sets: 0 },
      lat: { sets: 4 },
      dips: { sets: 0 },
      pushdown: { sets: 3 },
    });

    expect(mondayStatus([monday])).toBe('completed');
    expect(mondayStatus([session(FULL_MONDAY)])).toBe('completed');
  });

  it('keeps the day attended when one target set is missing', () => {
    expect(mondayStatus([session({ ...FULL_MONDAY, bench: { sets: 3 } })])).toBe('attended');
  });

  it('counts the members of a superset individually', () => {
    expect(mondayStatus([session({ ...FULL_MONDAY, dips: { sets: 2 } })])).toBe('attended');
    expect(mondayStatus([session({ ...FULL_MONDAY, curl: { sets: 2 } })])).toBe('attended');
  });

  it('counts sets of the exercise and of its alternative together, up to the target', () => {
    const split = session({ ...FULL_MONDAY, bench: { sets: 2 }, dbBench: { sets: 2 } });
    const short = session({ ...FULL_MONDAY, bench: { sets: 2 }, dbBench: { sets: 1 } });

    expect(mondayStatus([split])).toBe('completed');
    expect(mondayStatus([short])).toBe('attended');
  });

  it('does not let one set satisfy two targets when an alternative is also a target', () => {
    const lunges = routine({
      targets: [
        target('Dominadas', 1, { alternatives: ['Jalón al pecho'] }),
        target('Jalón al pecho', 1),
      ],
      timedBlocks: undefined,
    });

    expect(mondayStatus([session({ lat: { sets: 1 } })], [lunges])).toBe('attended');
    expect(mondayStatus([session({ lat: { sets: 2 } })], [lunges])).toBe('completed');
    expect(mondayStatus([session({ pullups: { sets: 1 }, lat: { sets: 1 } })], [lunges])).toBe(
      'completed',
    );
  });

  it('does not count warm-up sets toward a target', () => {
    expect(mondayStatus([session({ ...FULL_MONDAY, bench: { sets: 3, warmups: 2 } })])).toBe(
      'attended',
    );
    expect(mondayStatus([session({ ...FULL_MONDAY, bench: { sets: 4, warmups: 2 } })])).toBe(
      'completed',
    );
  });

  it('counts a per-leg target by the sets as logged', () => {
    const legs = routine({
      targets: [target('Zancadas caminando', 3, { perLeg: true })],
      timedBlocks: undefined,
    });

    expect(mondayStatus([session({ lunges: { sets: 3 } })], [legs])).toBe('completed');
    expect(mondayStatus([session({ lunges: { sets: 2 } })], [legs])).toBe('attended');
  });

  it('counts timed sets toward a target measured in seconds', () => {
    const core = routine({
      targets: [target('Plancha con peso', 3, { reps: null, seconds: 45 })],
      timedBlocks: undefined,
    });
    const plank = (count: number) =>
      session({
        plank: {
          timed: Array.from({ length: count }, () => [45, null, null] as [number, null, null]),
        },
      });

    expect(mondayStatus([plank(3)], [core])).toBe('completed');
    expect(mondayStatus([plank(2)], [core])).toBe('attended');
  });

  describe('timed blocks', () => {
    it('stays attended without a finished block', () => {
      const { swing: _swing, ...strengthOnly } = FULL_MONDAY;

      expect(mondayStatus([session(strengthOnly)])).toBe('attended');
    });

    it('needs the block name of the routine', () => {
      const other = {
        ...FULL_MONDAY,
        swing: { timed: [[480, 4, 'Otro bloque'] as [number, number, string]] },
      };

      expect(mondayStatus([session(other)])).toBe('attended');
    });

    it('accepts the block on any exercise of the session and by its rounds or its duration', () => {
      const onClimbers = (timed: [number, number | null, string | null]) =>
        session({ ...FULL_MONDAY, swing: {}, climbers: { timed: [timed] } });

      expect(mondayStatus([onClimbers([470, 4, 'Finisher HIIT'])])).toBe('completed');
      expect(mondayStatus([onClimbers([480, null, 'Finisher HIIT'])])).toBe('completed');
      expect(mondayStatus([onClimbers([500, 2, 'Finisher HIIT'])])).toBe('completed');
    });

    it('rejects a block cut short on both rounds and duration', () => {
      const cut = (timed: [number, number | null, string | null]) =>
        session({ ...FULL_MONDAY, swing: { timed: [timed] } });

      expect(mondayStatus([cut([240, 2, 'Finisher HIIT'])])).toBe('attended');
      expect(mondayStatus([cut([479, null, 'Finisher HIIT'])])).toBe('attended');
    });

    it('requires every block of the routine', () => {
      const sprints: TimedBlock = {
        name: 'Sprints',
        rounds: 10,
        intervals: [{ exerciseName: 'Caminadora', workSeconds: 30 }],
        restSeconds: 30,
      };
      const friday = routine({
        targets: undefined,
        exerciseNames: [],
        timedBlocks: [HIIT, sprints],
      });
      const hiitOnly = session({ swing: { timed: [[480, 4, 'Finisher HIIT']] } });
      const both = session({
        swing: { timed: [[480, 4, 'Finisher HIIT']] },
        climbers: { timed: [[600, 10, 'Sprints']] },
      });

      expect(mondayStatus([hiitOnly], [friday])).toBe('attended');
      expect(mondayStatus([both], [friday])).toBe('completed');
    });
  });

  describe('attendance and unchanged rules', () => {
    it('counts a day with only timed work as attended', () => {
      const timedOnly = session({ swing: { timed: [[300, null, null]] } }, { routineId: null });

      expect(mondayStatus([timedOnly])).toBe('attended');
    });

    it('does not count a session with an exercise and no work as attended', () => {
      expect(mondayStatus([session({ bench: {} })])).toBe('missed');
    });

    it('keeps the one-set-per-exercise rule for a routine without targets', () => {
      const plain = routine({
        targets: undefined,
        timedBlocks: undefined,
        exerciseNames: ['Press banca', 'Curl con barra'],
      });

      expect(mondayStatus([session({ bench: { sets: 1 }, curl: { sets: 1 } })], [plain])).toBe(
        'completed',
      );
      expect(mondayStatus([session({ bench: { sets: 1 } })], [plain])).toBe('attended');
    });

    it('stays attended when the routine was deleted or the session has none', () => {
      expect(mondayStatus([session(FULL_MONDAY)], [])).toBe('attended');
      expect(mondayStatus([session(FULL_MONDAY, { routineId: null })])).toBe('attended');
    });
  });
});

describe('weekly program completion with session target overrides', () => {
  it('completes after lowering Press banca to 3 sets and logging 3', () => {
    const lowered = { 'Press banca': target('Press banca', 3) };
    const logged = { ...FULL_MONDAY, bench: { sets: 3 } };

    expect(mondayStatus([session(logged)])).toBe('attended');
    expect(mondayStatus([session(logged, { targetOverrides: lowered })])).toBe('completed');
  });

  it('requires 5 sets once Press banca is raised to 5', () => {
    const raised = { 'Press banca': target('Press banca', 5) };

    expect(mondayStatus([session(FULL_MONDAY, { targetOverrides: raised })])).toBe('attended');
    expect(
      mondayStatus([session({ ...FULL_MONDAY, bench: { sets: 5 } }, { targetOverrides: raised })]),
    ).toBe('completed');
  });

  it('matches the override by normalized name and leaves the other targets alone', () => {
    const lowered = { 'press BANCA': target('Press banca', 3) };

    expect(
      mondayStatus([session({ ...FULL_MONDAY, bench: { sets: 3 } }, { targetOverrides: lowered })]),
    ).toBe('completed');
    expect(
      mondayStatus([
        session(
          { ...FULL_MONDAY, bench: { sets: 3 }, press: { sets: 2 } },
          { targetOverrides: lowered },
        ),
      ]),
    ).toBe('attended');
  });

  it('uses the override alternatives, not the routine ones, and an unknown override name is ignored', () => {
    const noAlternative = { 'Press banca': target('Press banca', 4) };
    const split = { ...FULL_MONDAY, bench: { sets: 2 }, dbBench: { sets: 2 } };

    expect(mondayStatus([session(split)])).toBe('completed');
    expect(mondayStatus([session(split, { targetOverrides: noAlternative })])).toBe('attended');
    expect(
      mondayStatus([
        session(FULL_MONDAY, { targetOverrides: { Sentadilla: target('Sentadilla', 9) } }),
      ]),
    ).toBe('completed');
  });

  it('ignores overrides for a routine without targets (one set per listed exercise)', () => {
    const plain = routine({ targets: undefined, timedBlocks: undefined });

    expect(
      mondayStatus(
        [session(FULL_MONDAY, { targetOverrides: { 'Press banca': target('Press banca', 5) } })],
        [plain],
      ),
    ).toBe('completed');
  });
});
