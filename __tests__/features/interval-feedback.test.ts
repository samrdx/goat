import * as Haptics from 'expo-haptics';
import {
  intervalFinishedFeedback,
  intervalTransitionFeedback,
} from '@/features/workout/interval-feedback';

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(),
  notificationAsync: jest.fn(),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
  NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
}));

describe('interval feedback', () => {
  beforeEach(() => jest.clearAllMocks());

  it('gives a heavy tap when work starts and a light one when rest starts', async () => {
    await intervalTransitionFeedback('work');
    await intervalTransitionFeedback('rest');

    expect(Haptics.impactAsync).toHaveBeenNthCalledWith(1, 'heavy');
    expect(Haptics.impactAsync).toHaveBeenNthCalledWith(2, 'light');
  });

  it('signals the end with a success notification', async () => {
    await intervalFinishedFeedback();

    expect(Haptics.notificationAsync).toHaveBeenCalledWith('success');
  });

  it('swallows haptic failures: a device without a motor never breaks the timer', async () => {
    (Haptics.impactAsync as jest.Mock).mockRejectedValueOnce(new Error('no motor'));
    (Haptics.notificationAsync as jest.Mock).mockRejectedValueOnce(new Error('no motor'));

    await expect(intervalTransitionFeedback('work')).resolves.toBeUndefined();
    await expect(intervalFinishedFeedback()).resolves.toBeUndefined();
  });
});
