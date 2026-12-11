import type { Exercise } from '@/domain/types';
import type { RoutineTemplate } from '@/features/routines/routines-data';
import { applyRoutineToActiveSession } from '@/features/routines/routines-data';

const ROUTINE: RoutineTemplate = {
  id: 'routine-1',
  name: 'Día 1: Empuje',
  subtitle: 'Pecho y tríceps',
  exerciseNames: ['Press banca', 'Press inclinado con mancuernas'],
  level: 'beginner',
  goal: 'hypertrophy',
  equipment: 'gym',
};

function exercise(id: string, name: string): Exercise {
  return {
    id,
    name,
    primaryMuscle: 'chest',
    equipment: 'barbell',
    isCustom: false,
    createdAt: '2026-01-01T00:00:00.000Z',
  };
}

function createPorts(catalogue: Exercise[], activeSessionId: string | null) {
  return {
    exercise: { listAll: jest.fn(() => Promise.resolve(catalogue)) },
    session: {
      getActiveSession: jest.fn(() =>
        Promise.resolve(
          activeSessionId
            ? {
                id: activeSessionId,
                startedAt: '2026-01-01T10:00:00.000Z',
                finishedAt: null,
                notes: null,
                exercises: [],
              }
            : null,
        ),
      ),
      addExerciseToSession: jest.fn(() => Promise.resolve()),
      setRoutine: jest.fn(() => Promise.resolve()),
    },
  };
}

describe('applyRoutineToActiveSession', () => {
  it('adds every matched exercise to the existing session in routine order', async () => {
    const ports = createPorts(
      [
        exercise('ex-bench', 'Press banca'),
        exercise('ex-incline', 'Press inclinado con mancuernas'),
      ],
      'session-1',
    );

    const result = await applyRoutineToActiveSession(ports, ROUTINE);

    expect(result).toEqual({ status: 'applied', added: 2, skipped: [] });
    expect(ports.session.addExerciseToSession).toHaveBeenNthCalledWith(1, 'session-1', 'ex-bench');
    expect(ports.session.addExerciseToSession).toHaveBeenNthCalledWith(
      2,
      'session-1',
      'ex-incline',
    );
    expect(ports.session.setRoutine).toHaveBeenCalledTimes(1);
    expect(ports.session.setRoutine).toHaveBeenCalledWith('session-1', ROUTINE.id);
  });

  it('never starts a session when there is none active', async () => {
    const ports = createPorts([exercise('ex-bench', 'Press banca')], null);

    const result = await applyRoutineToActiveSession(ports, ROUTINE);

    expect(result).toEqual({ status: 'no-active-session', added: 0, skipped: [] });
    expect(ports.session.addExerciseToSession).not.toHaveBeenCalled();
    expect(ports.session.setRoutine).not.toHaveBeenCalled();
  });

  it('does not match a substring of a longer catalogue name', async () => {
    const ports = createPorts([exercise('ex-incline', 'Press banca inclinado')], 'session-1');

    const result = await applyRoutineToActiveSession(ports, ROUTINE);

    expect(result.added).toBe(0);
    expect(result.skipped).toEqual(['Press banca', 'Press inclinado con mancuernas']);
    expect(ports.session.addExerciseToSession).not.toHaveBeenCalled();
  });

  it('never substitutes an unrelated exercise when nothing matches', async () => {
    const ports = createPorts([exercise('ex-curl', 'Curl con barra')], 'session-1');

    const result = await applyRoutineToActiveSession(ports, ROUTINE);

    expect(result).toEqual({
      status: 'applied',
      added: 0,
      skipped: ['Press banca', 'Press inclinado con mancuernas'],
    });
    expect(ports.session.addExerciseToSession).not.toHaveBeenCalled();
  });

  it('reports only the names missing from the catalogue', async () => {
    const ports = createPorts(
      [exercise('ex-bench', 'Press banca'), exercise('ex-curl', 'Curl con barra')],
      'session-1',
    );

    const result = await applyRoutineToActiveSession(ports, {
      ...ROUTINE,
      exerciseNames: ['Press banca', 'Face pull'],
    });

    expect(result).toEqual({ status: 'applied', added: 1, skipped: ['Face pull'] });
  });

  it('matches across case, extra whitespace and the preposition de', async () => {
    const ports = createPorts([exercise('ex-bench', '  press DE Banca  ')], 'session-1');

    const result = await applyRoutineToActiveSession(ports, {
      ...ROUTINE,
      exerciseNames: ['Press banca'],
    });

    expect(result).toEqual({ status: 'applied', added: 1, skipped: [] });
  });

  it('adds to the given session without asking for the newest open one (S7)', async () => {
    const ports = createPorts([exercise('ex-bench', 'Press banca')], 'session-1');

    const result = await applyRoutineToActiveSession(ports, ROUTINE, 'session-2');

    expect(result).toEqual({
      status: 'applied',
      added: 1,
      skipped: ['Press inclinado con mancuernas'],
    });
    expect(ports.session.addExerciseToSession).toHaveBeenCalledWith('session-2', 'ex-bench');
    expect(ports.session.setRoutine).toHaveBeenCalledWith('session-2', ROUTINE.id);
    expect(ports.session.getActiveSession).not.toHaveBeenCalled();
  });
});
