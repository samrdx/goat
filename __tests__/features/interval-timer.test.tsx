import { act, render, screen, userEvent } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';
import { Alert, Platform } from 'react-native';

import type { TimedBlock } from '@/domain/routine';
import { planForBlock, planForTarget } from '@/features/workout/interval-run';
import { IntervalTimer } from '@/features/workout/interval-timer';
import { color, fontSize } from '@/ui/theme';

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
  NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
}));

const mockSchedule = jest.fn(() => Promise.resolve('notif-1'));
const mockCancel = jest.fn(() => Promise.resolve());
jest.mock('@/features/workout/rest-notifications', () => ({
  scheduleIntervalFinished: (...args: unknown[]) => mockSchedule(...(args as [])),
  cancelRestFinished: (...args: unknown[]) => mockCancel(...(args as [])),
}));

const HIIT: TimedBlock = {
  name: 'Finisher HIIT',
  rounds: 4,
  restSeconds: 20,
  intervals: [
    { exerciseName: 'Kettlebell swing', workSeconds: 40 },
    { exerciseName: 'Mountain climbers', workSeconds: 40 },
  ],
};

let user: ReturnType<typeof userEvent.setup>;
const onFinish = jest.fn();
const onDiscard = jest.fn();

async function renderTimer(plan = planForBlock(HIIT)) {
  await render(<IntervalTimer plan={plan} onFinish={onFinish} onDiscard={onDiscard} />);
}

async function elapse(seconds: number) {
  await act(async () => {
    jest.advanceTimersByTime(seconds * 1000);
  });
}

function lastAlertButtons() {
  const call = (Alert.alert as jest.Mock).mock.calls.at(-1);
  return (call?.[2] ?? []) as { text: string; style?: string; onPress?: () => void }[];
}

async function pressAlert(text: string) {
  const button = lastAlertButtons().find((candidate) => candidate.text === text);
  if (!button?.onPress) throw new Error(`no «${text}» button in the alert`);
  await act(async () => {
    button.onPress?.();
  });
}

describe('IntervalTimer (S3, S7)', () => {
  beforeEach(() => {
    jest.useFakeTimers({ doNotFake: ['nextTick', 'queueMicrotask'] });
    jest.setSystemTime(new Date(2026, 11, 7, 18, 0, 0, 0));
    jest.clearAllMocks();
    jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('shows the round, the phase, the big countdown, the exercise and what comes next', async () => {
    await renderTimer();

    expect(screen.getByRole('header', { name: 'Finisher HIIT' })).toBeOnTheScreen();
    expect(screen.getByTestId('interval-timer-round')).toHaveTextContent('Ronda 1/4 · TRABAJO');
    expect(screen.getByTestId('interval-timer-countdown')).toHaveTextContent('00:40');
    expect(screen.getByTestId('interval-timer-current')).toHaveTextContent('Kettlebell swing');
    expect(screen.getByTestId('interval-timer-next')).toHaveTextContent('Sigue Mountain climbers');
    expect(screen.getByTestId('interval-timer-countdown')).toHaveStyle({
      fontVariant: ['tabular-nums'],
      color: color.ink,
      fontSize: fontSize.displayXl,
    });
  });

  it('counts down with the clock', async () => {
    await renderTimer();

    await elapse(13);

    expect(screen.getByTestId('interval-timer-countdown')).toHaveTextContent('00:27');
  });

  it('moves to the rest and then to the next exercise, with a haptic on each transition', async () => {
    await renderTimer();

    await elapse(41);
    expect(screen.getByTestId('interval-timer-round')).toHaveTextContent('Ronda 1/4 · DESCANSO');
    expect(screen.getByTestId('interval-timer-current')).toHaveTextContent('Descanso');
    expect(screen.getByTestId('interval-timer-next')).toHaveTextContent('Sigue Mountain climbers');
    expect(Haptics.impactAsync).toHaveBeenCalledTimes(1);
    expect(Haptics.impactAsync).toHaveBeenLastCalledWith('light');

    await elapse(20);
    expect(screen.getByTestId('interval-timer-round')).toHaveTextContent('Ronda 1/4 · TRABAJO');
    expect(screen.getByTestId('interval-timer-current')).toHaveTextContent('Mountain climbers');
    expect(Haptics.impactAsync).toHaveBeenCalledTimes(2);
    expect(Haptics.impactAsync).toHaveBeenLastCalledWith('heavy');
  });

  it('pauses and resumes without losing the seconds left', async () => {
    await renderTimer();
    await elapse(10);

    await user.press(screen.getByRole('button', { name: 'Pausa' }));
    await elapse(120);
    expect(screen.getByTestId('interval-timer-countdown')).toHaveTextContent('00:30');
    expect(screen.getByRole('button', { name: 'Reanudar' })).toBeOnTheScreen();
    expect(screen.getByTestId('interval-timer-paused')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Reanudar' }));
    await elapse(5);
    expect(screen.getByTestId('interval-timer-countdown')).toHaveTextContent('00:25');
    expect(screen.queryByTestId('interval-timer-paused')).toBeNull();
  });

  it('skips to the next phase with a haptic', async () => {
    await renderTimer();
    await elapse(5);

    await user.press(screen.getByRole('button', { name: 'Saltar' }));

    expect(screen.getByTestId('interval-timer-current')).toHaveTextContent('Descanso');
    expect(screen.getByTestId('interval-timer-countdown')).toHaveTextContent('00:20');
    expect(Haptics.impactAsync).toHaveBeenCalledTimes(1);
  });

  it('keeps every control at 56 px or more', async () => {
    await renderTimer();

    for (const name of ['Pausa', 'Saltar', 'Cerrar temporizador']) {
      expect(screen.getByRole('button', { name })).toHaveStyle({ minHeight: 56 });
    }
  });

  it('finishes after the last phase: reports the whole run once and signals the end', async () => {
    await renderTimer();

    await elapse(480 + 5);

    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish).toHaveBeenCalledWith({ durationSeconds: 480, rounds: 4, completed: true });
    expect(Haptics.notificationAsync).toHaveBeenCalledWith('success');
    expect(onDiscard).not.toHaveBeenCalled();
    // A phone shows the notification; the in-app alert is for the browser only.
    expect(Alert.alert).not.toHaveBeenCalled();
  });

  it('shows a visible alert when it ends on the web', async () => {
    const original = Platform.OS;
    Platform.OS = 'web';
    try {
      await renderTimer();
      await elapse(480 + 1);
    } finally {
      Platform.OS = original;
    }

    expect(Alert.alert).toHaveBeenCalledWith('Temporizador terminado', 'Finisher HIIT · 8:00');
  });

  it('runs a single timed target such as the 45 s plank', async () => {
    await renderTimer(planForTarget('Plancha con peso', 45));

    expect(screen.getByRole('header', { name: 'Plancha con peso' })).toBeOnTheScreen();
    expect(screen.getByTestId('interval-timer-round')).toHaveTextContent('TRABAJO');
    expect(screen.getByTestId('interval-timer-countdown')).toHaveTextContent('00:45');
    expect(screen.queryByTestId('interval-timer-next')).toBeNull();

    await elapse(46);
    expect(onFinish).toHaveBeenCalledWith({ durationSeconds: 45, rounds: 1, completed: true });
  });

  it('asks before saving a partial run and saves what was done', async () => {
    await renderTimer();
    await elapse(70);

    await user.press(screen.getByRole('button', { name: 'Cerrar temporizador' }));

    expect(Alert.alert).toHaveBeenCalledWith(
      'Terminar temporizador',
      'Llevás 1:10 de 8:00. ¿Guardar lo hecho?',
      expect.any(Array),
    );
    expect(lastAlertButtons().map((button) => button.text)).toEqual([
      'Seguir',
      'Guardar parcial',
      'Descartar',
    ]);
    expect(onFinish).not.toHaveBeenCalled();

    await pressAlert('Guardar parcial');
    expect(onFinish).toHaveBeenCalledWith({ durationSeconds: 70, rounds: 0, completed: false });
    expect(onDiscard).not.toHaveBeenCalled();
  });

  it('discards a partial run when the lifter says so, saving nothing', async () => {
    await renderTimer();
    await elapse(70);
    await user.press(screen.getByRole('button', { name: 'Cerrar temporizador' }));

    await pressAlert('Descartar');

    expect(onDiscard).toHaveBeenCalledTimes(1);
    expect(onFinish).not.toHaveBeenCalled();
  });

  it('keeps timing when the lifter chooses «Seguir», paused only while the question is open', async () => {
    await renderTimer();
    await elapse(10);
    await user.press(screen.getByRole('button', { name: 'Cerrar temporizador' }));
    await elapse(60);
    expect(screen.getByTestId('interval-timer-countdown')).toHaveTextContent('00:30');

    await pressAlert('Seguir');
    await elapse(5);

    expect(screen.getByTestId('interval-timer-countdown')).toHaveTextContent('00:25');
    expect(onFinish).not.toHaveBeenCalled();
    expect(onDiscard).not.toHaveBeenCalled();
  });

  it('closes at once when nothing was done yet: there is nothing to save', async () => {
    await renderTimer();

    await user.press(screen.getByRole('button', { name: 'Cerrar temporizador' }));

    expect(Alert.alert).not.toHaveBeenCalled();
    expect(onDiscard).toHaveBeenCalledTimes(1);
    expect(onFinish).not.toHaveBeenCalled();
  });

  it('schedules the end notification for the whole run and moves it with pause and skip', async () => {
    await renderTimer();
    await act(async () => {});
    expect(mockSchedule).toHaveBeenCalledWith(480);

    await user.press(screen.getByRole('button', { name: 'Pausa' }));
    await act(async () => {});
    expect(mockCancel).toHaveBeenCalledWith('notif-1');

    mockSchedule.mockClear();
    await user.press(screen.getByRole('button', { name: 'Reanudar' }));
    await act(async () => {});
    expect(mockSchedule).toHaveBeenCalledWith(480);

    mockSchedule.mockClear();
    await user.press(screen.getByRole('button', { name: 'Saltar' }));
    await act(async () => {});
    expect(mockSchedule).toHaveBeenCalledWith(440);
  });

  it('cancels the pending notification when it unmounts', async () => {
    await renderTimer();
    await act(async () => {});

    await screen.unmount();

    expect(mockCancel).toHaveBeenCalledWith('notif-1');
  });
});
