import { act, cleanup, render, screen } from '@testing-library/react-native';
import type { WorkoutSession } from '@/domain/types';
import { OpenSessionRow } from '@/features/today/open-session-row';

function localDate(
  year: number,
  monthIndex: number,
  day: number,
  hour: number,
  minute: number,
  second = 0,
) {
  return new Date(year, monthIndex, day, hour, minute, second, 0);
}

function makeSession(overrides: Partial<WorkoutSession> = {}): WorkoutSession {
  const startedAt = overrides.startedAt ?? localDate(2026, 11, 8, 18, 5, 0).toISOString();
  return {
    id: 'open-1',
    name: 'Pecho y tríceps',
    startedAt,
    finishedAt: null,
    notes: null,
    routineId: null,
    targetOverrides: {},
    exercises: Array.from({ length: 3 }, (_, exIndex) => ({
      id: `se-${exIndex}`,
      sessionId: 'open-1',
      exerciseId: `ex-${exIndex}`,
      position: exIndex,
      notes: null,
      timedSets: [],
      sets: Array.from({ length: 3 }, (_, setIndex) => ({
        id: `set-${exIndex}-${setIndex}`,
        sessionExerciseId: `se-${exIndex}`,
        setNumber: setIndex + 1,
        weightKg: 80,
        reps: 8,
        rir: null,
        isWarmup: false,
        completedAt: startedAt,
      })),
    })),
    ...overrides,
  };
}

describe('OpenSessionRow', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(async () => {
    await cleanup();
    jest.useRealTimers();
  });

  it('renders three lines with title, start + elapsed, counts, and tabular-nums', async () => {
    const started = localDate(2026, 11, 8, 18, 5, 0);
    const now = localDate(2026, 11, 8, 18, 47, 0);
    jest.setSystemTime(now);

    await render(
      <OpenSessionRow
        session={makeSession({ startedAt: started.toISOString() })}
        testIDPrefix="today"
        onOpen={jest.fn()}
        onOpenMenu={jest.fn()}
      />,
    );

    const title = screen.getByTestId('today-open-session-time-open-1');
    const elapsed = screen.getByTestId('today-open-session-elapsed-open-1');
    const counts = screen.getByText('3 ejercicios · 9 series');

    expect(title).toHaveTextContent('Pecho y tríceps');
    expect(elapsed).toHaveTextContent('Empezó 18:05 · lleva 42 min');
    expect(counts).toBeOnTheScreen();

    expect(title).toHaveStyle({ fontVariant: ['tabular-nums'] });
    expect(elapsed).toHaveStyle({ fontVariant: ['tabular-nums'] });
    expect(counts).toHaveStyle({ fontVariant: ['tabular-nums'] });

    expect(screen.getByTestId('today-open-session-open-1')).toHaveAccessibleName(
      'Entrenamiento en curso Pecho y tríceps, empezó 18:05, lleva 42 minutos, 3 ejercicios, 9 series',
    );
  });

  it('uses "Entrenamiento" as the generic title when the session has no name', async () => {
    const started = localDate(2026, 11, 8, 18, 5, 0);
    const now = localDate(2026, 11, 8, 18, 47, 0);
    jest.setSystemTime(now);

    await render(
      <OpenSessionRow
        session={makeSession({ name: null, startedAt: started.toISOString() })}
        testIDPrefix="today"
        onOpen={jest.fn()}
        onOpenMenu={jest.fn()}
      />,
    );

    expect(screen.getByTestId('today-open-session-time-open-1')).toHaveTextContent('Entrenamiento');
    expect(screen.getByTestId('today-open-session-elapsed-open-1')).toHaveTextContent(
      'Empezó 18:05 · lleva 42 min',
    );
    expect(screen.getByTestId('today-open-session-open-1')).toHaveAccessibleName(
      'Entrenamiento en curso, empezó 18:05, lleva 42 minutos, 3 ejercicios, 9 series',
    );
  });

  it('includes the day on line 2 when the session started yesterday or earlier', async () => {
    const now = localDate(2026, 11, 8, 23, 30, 0);
    jest.setSystemTime(now);

    const { rerender } = await render(
      <OpenSessionRow
        session={makeSession({
          startedAt: localDate(2026, 11, 7, 21, 30, 0).toISOString(),
        })}
        testIDPrefix="today"
        onOpen={jest.fn()}
        onOpenMenu={jest.fn()}
      />,
    );

    expect(screen.getByTestId('today-open-session-elapsed-open-1')).toHaveTextContent(
      'Empezó ayer 21:30 · lleva 1 d 2 h',
    );

    await rerender(
      <OpenSessionRow
        session={makeSession({
          startedAt: localDate(2026, 11, 5, 21, 30, 0).toISOString(),
        })}
        testIDPrefix="today"
        onOpen={jest.fn()}
        onOpenMenu={jest.fn()}
      />,
    );

    expect(screen.getByTestId('today-open-session-elapsed-open-1')).toHaveTextContent(
      'Empezó 5 dic 21:30 · lleva 3 d 2 h',
    );
  });

  it('updates from lleva 41 min to lleva 42 min on the minute boundary and clears its timer on unmount', async () => {
    const started = localDate(2026, 11, 8, 18, 5, 0);
    const now = localDate(2026, 11, 8, 18, 46, 15);
    jest.setSystemTime(now);

    const setTimeoutSpy = jest.spyOn(global, 'setTimeout');
    const clearTimeoutSpy = jest.spyOn(global, 'clearTimeout');

    const { unmount } = await render(
      <OpenSessionRow
        session={makeSession({ startedAt: started.toISOString() })}
        testIDPrefix="today"
        onOpen={jest.fn()}
        onOpenMenu={jest.fn()}
      />,
    );

    expect(screen.getByTestId('today-open-session-elapsed-open-1')).toHaveTextContent(
      'Empezó 18:05 · lleva 41 min',
    );
    // Initial schedule waits 45 s until the next minute boundary (18:47:00).
    expect(setTimeoutSpy).toHaveBeenCalledWith(expect.any(Function), 45_000);

    // Still 1 second before the minute boundary: no tick yet.
    await act(async () => {
      jest.advanceTimersByTime(44_000);
    });
    expect(screen.getByTestId('today-open-session-elapsed-open-1')).toHaveTextContent(
      'Empezó 18:05 · lleva 41 min',
    );

    // Cross the minute boundary (60 s total elapsed from render).
    await act(async () => {
      jest.advanceTimersByTime(16_000);
    });
    expect(screen.getByTestId('today-open-session-elapsed-open-1')).toHaveTextContent(
      'Empezó 18:05 · lleva 42 min',
    );
    expect(screen.getByTestId('today-open-session-open-1')).toHaveAccessibleName(
      'Entrenamiento en curso Pecho y tríceps, empezó 18:05, lleva 42 minutos, 3 ejercicios, 9 series',
    );

    // After ticking at 18:47:00, the hook scheduled the next 60 s minute tick.
    const minuteCalls = () =>
      setTimeoutSpy.mock.calls
        .map((call, index) => ({ delay: call[1], result: setTimeoutSpy.mock.results[index] }))
        .filter((entry) => entry.delay === 45_000 || entry.delay === 60_000);

    const beforeUnmount = minuteCalls();
    expect(beforeUnmount.map((entry) => entry.delay)).toEqual([45_000, 60_000]);
    const activeTimerId = beforeUnmount[beforeUnmount.length - 1]?.result?.value;

    await unmount();

    expect(clearTimeoutSpy).toHaveBeenCalledWith(activeTimerId);

    // Advancing another minute after unmount never fires or schedules another tick.
    await act(async () => {
      jest.advanceTimersByTime(60_000);
    });
    expect(minuteCalls()).toHaveLength(2);

    setTimeoutSpy.mockRestore();
    clearTimeoutSpy.mockRestore();
  });
});
