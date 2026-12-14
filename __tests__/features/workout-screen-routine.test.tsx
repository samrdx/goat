import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { WorkoutSession } from '@/domain/types';
import { WorkoutScreen } from '@/features/workout/workout-screen';

jest.mock('expo-router', () => {
  const React = require('react');
  return {
    useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn() }),
    useFocusEffect: (cb: () => void) => {
      React.useEffect(() => cb(), [cb]);
    },
  };
});

jest.mock('@/features/workout/rest-notifications', () => ({
  cancelRestFinished: jest.fn(() => Promise.resolve()),
  scheduleRestFinished: jest.fn(() => Promise.resolve('notif-1')),
}));

jest.mock('@/features/workout/gym-feedback', () => ({
  confirmSetFeedback: jest.fn(() => Promise.resolve()),
  restFinishedFeedback: jest.fn(() => Promise.resolve()),
}));

jest.mock('expo-keep-awake', () => ({ useKeepAwake: jest.fn() }));

// The hub's own UI is covered elsewhere; here it only has to start one routine.
jest.mock('@/features/routines/routines-hub', () => ({
  RoutinesHub: ({ onStartRoutine }: { onStartRoutine: (routine: unknown) => void }) => {
    const { Pressable, Text } = require('react-native');
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Iniciar rutina de prueba"
        onPress={() =>
          onStartRoutine({
            id: 'r1',
            name: 'R',
            subtitle: '',
            exerciseNames: ['Press de banca'],
            level: 'beginner',
            goal: 'strength',
            equipment: 'gym',
          })
        }
      >
        <Text>Iniciar rutina de prueba</Text>
      </Pressable>
    );
  },
}));

function emptySession(id: string): WorkoutSession {
  return {
    id,
    name: null,
    startedAt: '2026-01-01T10:00:00.000Z',
    finishedAt: null,
    notes: null,
    routineId: null,
    targetOverrides: {},
    exercises: [],
  };
}

const mockAddExerciseToSession = jest.fn(() => Promise.resolve());
const mockSetRoutine = jest.fn(() => Promise.resolve());
const mockGetActiveSession = jest.fn(() => Promise.resolve(emptySession('session-1')));
const mockGetById = jest.fn(() => Promise.resolve(emptySession('session-2')));

const mockDbState = {
  status: 'ready' as const,
  error: null,
  repositories: {
    exercise: {
      listAll: jest.fn(() =>
        Promise.resolve([
          {
            id: 'ex-bench',
            name: 'Press de banca',
            primaryMuscle: 'chest',
            equipment: 'barbell',
            isCustom: false,
            createdAt: '2026-01-01T00:00:00.000Z',
          },
        ]),
      ),
    },
    session: {
      getActiveSession: mockGetActiveSession,
      getById: mockGetById,
      addExerciseToSession: mockAddExerciseToSession,
      setRoutine: mockSetRoutine,
      getLastSetsForExercise: jest.fn(() => Promise.resolve([])),
    },
    settings: { getDefaultRestSeconds: jest.fn(() => Promise.resolve(90)) },
  },
};

jest.mock('@/data/provider', () => ({
  useDatabase: () => mockDbState,
}));

describe('WorkoutScreen routines panel (S7)', () => {
  it('applies a routine to the session on screen, not the newest open one', async () => {
    await render(<WorkoutScreen sessionId="session-2" />);

    await fireEvent.press(await screen.findByRole('button', { name: 'Iniciar rutina de prueba' }));

    await waitFor(() => {
      expect(mockAddExerciseToSession).toHaveBeenCalledWith('session-2', 'ex-bench');
    });
    expect(mockSetRoutine).toHaveBeenCalledWith('session-2', 'r1');
    expect(mockAddExerciseToSession).not.toHaveBeenCalledWith('session-1', expect.anything());
    expect(mockGetActiveSession).not.toHaveBeenCalled();
  });
});
