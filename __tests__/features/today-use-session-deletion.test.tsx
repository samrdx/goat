import { act, renderHook } from '@testing-library/react-native';
import { Alert } from 'react-native';
import type { SessionRepository } from '@/data/repositories/session.repository';
import type { WorkoutSession } from '@/domain/types';
import { useSessionDeletion } from '@/features/today/use-session-deletion';
import { appAlert } from '@/ui/app-alert';

const target: WorkoutSession = {
  id: 'open-1',
  name: null,
  startedAt: '2026-10-24T10:00:00.000Z',
  finishedAt: null,
  notes: null,
  routineId: null,
  targetOverrides: {},
  exercises: [],
};

function repositoryWith(deleteSession: jest.Mock) {
  return { deleteSession } as unknown as SessionRepository;
}

describe('useSessionDeletion', () => {
  beforeEach(() => {
    jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('alerts with the exact copy when the delete is rejected, and still reloads', async () => {
    const appAlertSpy = jest.spyOn(appAlert, 'alert');
    const deleteSession = jest.fn().mockRejectedValue(new Error('db'));
    const onDeleted = jest.fn();
    const { result } = await renderHook(() =>
      useSessionDeletion(repositoryWith(deleteSession), onDeleted),
    );

    await act(async () => result.current.request(target));
    await act(async () => result.current.confirm());

    expect(deleteSession).toHaveBeenCalledWith('open-1');
    expect(appAlertSpy).toHaveBeenCalledTimes(1);
    expect(appAlertSpy).toHaveBeenCalledWith(
      'No se pudo eliminar el entrenamiento',
      'Volvé a intentarlo.',
    );
    expect(onDeleted).toHaveBeenCalledTimes(1);
    expect(result.current.pending).toBeNull();
  });

  it('does not alert when the delete succeeds', async () => {
    const deleteSession = jest.fn().mockResolvedValue({ deleted: true });
    const onDeleted = jest.fn();
    const { result } = await renderHook(() =>
      useSessionDeletion(repositoryWith(deleteSession), onDeleted),
    );

    await act(async () => result.current.request(target));
    await act(async () => result.current.confirm());

    expect(Alert.alert).not.toHaveBeenCalled();
    expect(onDeleted).toHaveBeenCalledTimes(1);
  });
});
