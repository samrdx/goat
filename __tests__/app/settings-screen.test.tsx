import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import SettingsScreen from '../../app/(tabs)/settings';

jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
}));

jest.mock('@/data/client', () => ({
  getDatabase: () => ({ db: {} }),
  initializeDatabase: jest.fn(),
}));

const mockGetDefaultRestSeconds = jest.fn<Promise<number>, []>();
const mockSetDefaultRestSeconds = jest.fn<Promise<void>, [number]>();

const mockRepositories = {
  exercise: { listAll: jest.fn(() => Promise.resolve([])) },
  session: {},
  pr: {},
  settings: {
    getDefaultRestSeconds: mockGetDefaultRestSeconds,
    setDefaultRestSeconds: mockSetDefaultRestSeconds,
  },
};

jest.mock('@/data/provider', () => ({
  useDatabase: () => ({
    status: 'ready' as const,
    error: null,
    repositories: mockRepositories,
  }),
}));

describe('SettingsScreen rest duration', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetDefaultRestSeconds.mockResolvedValue(90);
    mockSetDefaultRestSeconds.mockResolvedValue();
  });

  it('shows the stored value and persists the next step', async () => {
    await render(<SettingsScreen />);

    await waitFor(() => {
      expect(screen.getByTestId('settings-rest-duration-value')).toHaveTextContent('90');
    });

    await fireEvent.press(screen.getByRole('button', { name: 'Aumentar descanso' }));

    await waitFor(() => {
      expect(mockSetDefaultRestSeconds).toHaveBeenCalledWith(105);
    });
    expect(screen.getByTestId('settings-rest-duration-value')).toHaveTextContent('105');
  });

  it('keeps the previous value and warns when the write fails', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    mockSetDefaultRestSeconds.mockRejectedValueOnce(new Error('disk full'));

    await render(<SettingsScreen />);

    await waitFor(() => {
      expect(screen.getByTestId('settings-rest-duration-value')).toHaveTextContent('90');
    });

    await fireEvent.press(screen.getByRole('button', { name: 'Aumentar descanso' }));

    await waitFor(() => {
      expect(alertSpy).toHaveBeenCalledWith('No se pudo guardar el descanso', 'disk full');
    });
    expect(screen.getByTestId('settings-rest-duration-value')).toHaveTextContent('90');

    alertSpy.mockRestore();
  });
});
