import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Alert, StyleSheet } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { MoreScreen } from '@/features/settings/more-screen';
import { floatingBarMetrics } from '@/ui/floating-bar';
import { size } from '@/ui/theme';
import MoreRoute from '../../app/(tabs)/more';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  router: { push: (...args: unknown[]) => mockPush(...args) },
}));

const mockExportBackup = jest.fn<Promise<void>, []>();
jest.mock('@/features/settings/export-backup', () => ({
  exportBackupFile: () => mockExportBackup(),
  readPickedBackup: jest.fn(),
}));

jest.mock('@/data/client', () => ({
  getDatabase: () => ({ db: {} }),
  initializeDatabase: jest.fn(),
}));

const mockGetDefaultRestSeconds = jest.fn<Promise<number>, []>();
const mockSetDefaultRestSeconds = jest.fn<Promise<void>, [number]>();

const mockRepositories = {
  exercise: { listAll: jest.fn(() => Promise.resolve([{ id: 'a' }, { id: 'b' }, { id: 'c' }])) },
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

describe('MoreScreen (Más, where Ajustes moved)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetDefaultRestSeconds.mockResolvedValue(90);
    mockSetDefaultRestSeconds.mockResolvedValue();
    mockExportBackup.mockResolvedValue();
  });

  it('is the Más tab route', async () => {
    await render(<MoreRoute />);
    expect(await screen.findByRole('header', { name: 'Más' })).toBeOnTheScreen();
  });

  it('keeps every setting that lived in Ajustes: unit, rest, local base and exercise count', async () => {
    await render(<MoreScreen />);

    expect(screen.getByRole('header', { name: 'Ajustes' })).toBeOnTheScreen();
    expect(screen.getByTestId('settings-unit')).toHaveTextContent(/kg/);
    expect(screen.getByTestId('settings-database-status')).toHaveTextContent(/lista/);
    await waitFor(() => {
      expect(screen.getByTestId('settings-catalogue-count')).toHaveTextContent(/3/);
    });
    await waitFor(() => {
      expect(screen.getByTestId('settings-rest-duration-value')).toHaveTextContent('90');
    });
  });

  it('keeps the backup actions and the component gallery', async () => {
    await render(<MoreScreen />);

    expect(screen.getByRole('button', { name: 'Importar respaldo' })).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Exportar respaldo' }));
    expect(mockExportBackup).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByRole('button', { name: 'Abrir galería de componentes' }));
    expect(mockPush).toHaveBeenCalledWith('/gallery');
  });

  it('keeps every action at 56dp or more', async () => {
    await render(<MoreScreen />);

    for (const name of ['Exportar respaldo', 'Importar respaldo', 'Abrir galería de componentes']) {
      const style = StyleSheet.flatten(screen.getByRole('button', { name }).props.style);
      expect(style.minHeight).toBeGreaterThanOrEqual(size.touchMin);
    }
  });

  it('pads the content above the floating tab bar', async () => {
    await render(
      <SafeAreaInsetsContext.Provider value={{ top: 0, left: 0, right: 0, bottom: 34 }}>
        <MoreScreen />
      </SafeAreaInsetsContext.Provider>,
    );

    const content = StyleSheet.flatten(
      screen.getByTestId('more-scroll').props.contentContainerStyle,
    );
    expect(content.paddingBottom).toBeGreaterThanOrEqual(floatingBarMetrics(34).contentInset);
  });

  it('shows the stored rest value and persists the next step', async () => {
    await render(<MoreScreen />);

    await waitFor(() => {
      expect(screen.getByTestId('settings-rest-duration-value')).toHaveTextContent('90');
    });

    await fireEvent.press(screen.getByRole('button', { name: 'Aumentar descanso' }));

    await waitFor(() => {
      expect(mockSetDefaultRestSeconds).toHaveBeenCalledWith(105);
    });
    expect(screen.getByTestId('settings-rest-duration-value')).toHaveTextContent('105');
  });

  it('keeps the previous rest value and warns when the write fails', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    mockSetDefaultRestSeconds.mockRejectedValueOnce(new Error('disk full'));

    await render(<MoreScreen />);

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
