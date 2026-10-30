import { render, screen } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';
import { PRBadge } from '@/ui/components';
import { color, font, fontSize, radius } from '@/ui/theme';

jest.mock('expo-haptics', () => ({
  NotificationFeedbackType: {
    Success: 'success',
  },
  notificationAsync: jest.fn(() => Promise.resolve()),
}));

describe('PRBadge', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders minimum required props with tabular-nums, ink color, pr-badge-value testID, and single haptic on mount', async () => {
    await render(<PRBadge value={120} unit="kg" />);

    const valueNode = screen.getByRole('text', { name: 'Récord personal: 120 kg' });

    expect(valueNode).toBeOnTheScreen();
    expect(valueNode).toHaveTextContent('Récord: 120 kg');
    expect(valueNode).toHaveProp('testID', 'pr-badge-value');
    expect(valueNode).toHaveStyle({
      color: color.ink,
      fontFamily: font.bodySemibold,
      fontSize: fontSize.caption,
      fontVariant: ['tabular-nums'],
    });

    const badge = screen.getByTestId('pr-badge');
    expect(badge).toHaveStyle({
      backgroundColor: color.accentSubtle,
      borderColor: color.accent,
      borderRadius: radius.pill,
      opacity: 1,
      transform: [{ scale: 1 }],
    });

    expect(Haptics.notificationAsync).toHaveBeenCalledTimes(1);
    expect(Haptics.notificationAsync).toHaveBeenCalledWith(
      Haptics.NotificationFeedbackType.Success,
    );
  });

  it('skips haptic feedback when hapticOnMount is false', async () => {
    await render(<PRBadge value="140 kg" hapticOnMount={false} />);

    expect(screen.getByRole('text', { name: 'Récord personal: 140 kg' })).toBeOnTheScreen();
    expect(Haptics.notificationAsync).not.toHaveBeenCalled();
  });
});
