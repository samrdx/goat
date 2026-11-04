import * as Haptics from 'expo-haptics';
import { confirmSetFeedback, restFinishedFeedback } from '@/features/workout/gym-feedback';

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(),
  notificationAsync: jest.fn(),
  ImpactFeedbackStyle: {
    Light: 'light',
    Medium: 'medium',
    Heavy: 'heavy',
  },
  NotificationFeedbackType: {
    Success: 'success',
    Warning: 'warning',
    Error: 'error',
  },
}));

describe('gym-feedback', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('confirmSetFeedback', () => {
    it('triggers medium impact haptic feedback', async () => {
      (Haptics.impactAsync as jest.Mock).mockResolvedValueOnce(undefined);

      await confirmSetFeedback();

      expect(Haptics.impactAsync).toHaveBeenCalledWith(Haptics.ImpactFeedbackStyle.Medium);
    });

    it('swallows rejections without throwing when haptics are unavailable', async () => {
      (Haptics.impactAsync as jest.Mock).mockRejectedValueOnce(
        new Error('Haptics unavailable on this device'),
      );

      await expect(confirmSetFeedback()).resolves.toBeUndefined();
      expect(Haptics.impactAsync).toHaveBeenCalledWith(Haptics.ImpactFeedbackStyle.Medium);
    });
  });

  describe('restFinishedFeedback', () => {
    it('triggers success notification haptic feedback', async () => {
      (Haptics.notificationAsync as jest.Mock).mockResolvedValueOnce(undefined);

      await restFinishedFeedback();

      expect(Haptics.notificationAsync).toHaveBeenCalledWith(
        Haptics.NotificationFeedbackType.Success,
      );
    });

    it('swallows rejections without throwing when haptics are unavailable', async () => {
      (Haptics.notificationAsync as jest.Mock).mockRejectedValueOnce(
        new Error('Haptics motor failed'),
      );

      await expect(restFinishedFeedback()).resolves.toBeUndefined();
      expect(Haptics.notificationAsync).toHaveBeenCalledWith(
        Haptics.NotificationFeedbackType.Success,
      );
    });
  });
});
