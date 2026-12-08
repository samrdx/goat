import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Alert, Modal, Pressable, Text, View } from 'react-native';
import { appAlert as nativeAppAlert, showAppAlert as showNativeAlert } from '@/ui/app-alert';
import {
  resetAppAlerts,
  showAppAlert as showWebAlert,
  AppAlertHost as WebAlertHost,
} from '@/ui/app-alert.web';

// React Native exposes core components as lazy CommonJS getters, and Babel compiles
// named imports to property reads at call sites. Resolving them at module load keeps
// Modal's heavy dependency graph (ScrollView, VirtualizedLists, AppContainer) out of
// individual test timeouts under parallel Jest load.
void [Alert, Modal, Pressable, Text, View];

describe('app-alert (native)', () => {
  beforeEach(() => {
    jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('delegates ephemeral notices and destructive confirms to Alert.alert without altering copy', () => {
    showNativeAlert('No se pudo guardar la serie', 'Volvé a intentarlo.');
    expect(Alert.alert).toHaveBeenCalledWith('No se pudo guardar la serie', 'Volvé a intentarlo.');

    const onConfirm = jest.fn();
    const buttons = [
      { text: 'Cancelar', style: 'cancel' as const },
      { text: 'Quitar', style: 'destructive' as const, onPress: onConfirm },
    ];
    nativeAppAlert.alert(
      'Quitar ejercicio',
      'Se borran las series registradas de Press de banca. Las series ya guardadas en sesiones anteriores no se tocan.',
      buttons,
    );

    expect(Alert.alert).toHaveBeenCalledWith(
      'Quitar ejercicio',
      'Se borran las series registradas de Press de banca. Las series ya guardadas en sesiones anteriores no se tocan.',
      buttons,
    );
  });
});

describe('app-alert (web)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    resetAppAlerts();
  });

  afterEach(() => {
    resetAppAlerts();
    jest.useRealTimers();
  });

  it('renders an accessible ephemeral error notice and auto-dismisses after timeout', async () => {
    await render(<WebAlertHost />);

    expect(screen.queryByTestId('app-alert-toast')).not.toBeOnTheScreen();

    await act(async () => {
      showWebAlert('No se pudo guardar la serie', 'Volvé a intentarlo.');
    });

    expect(screen.getByTestId('app-alert-toast')).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'No se pudo guardar la serie' })).toBeOnTheScreen();
    expect(screen.getByText('Volvé a intentarlo.')).toBeOnTheScreen();

    await act(async () => {
      jest.advanceTimersByTime(4000);
    });

    expect(screen.queryByTestId('app-alert-toast')).not.toBeOnTheScreen();
  });

  it('requires explicit confirmation on a destructive dialog and does not fire on cancel', async () => {
    const onRemove = jest.fn();
    await render(<WebAlertHost />);

    await act(async () => {
      showWebAlert(
        'Quitar ejercicio',
        'Se borran las series registradas de Press de banca. Las series ya guardadas en sesiones anteriores no se tocan.',
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Quitar', style: 'destructive', onPress: onRemove },
        ],
      );
    });

    expect(screen.getByRole('header', { name: 'Quitar ejercicio' })).toBeOnTheScreen();
    expect(
      screen.getByText(
        'Se borran las series registradas de Press de banca. Las series ya guardadas en sesiones anteriores no se tocan.',
      ),
    ).toBeOnTheScreen();

    // Cancel closes the dialog without invoking the destructive callback
    await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));
    expect(onRemove).not.toHaveBeenCalled();
    expect(screen.queryByRole('header', { name: 'Quitar ejercicio' })).not.toBeOnTheScreen();

    // Re-open and confirm
    await act(async () => {
      showWebAlert(
        'Quitar ejercicio',
        'Se borran las series registradas de Press de banca. Las series ya guardadas en sesiones anteriores no se tocan.',
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Quitar', style: 'destructive', onPress: onRemove },
        ],
      );
    });

    await fireEvent.press(screen.getByRole('button', { name: 'Quitar' }));
    expect(onRemove).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('header', { name: 'Quitar ejercicio' })).not.toBeOnTheScreen();
  });

  it('preserves a follow-up notice triggered from inside a confirm callback', async () => {
    await render(<WebAlertHost />);

    await act(async () => {
      showWebAlert(
        'Reemplazar todo el historial',
        'El respaldo borra las sesiones y ejercicios actuales y pone los del archivo. No se puede deshacer.',
        [
          { text: 'Cancelar', style: 'cancel' },
          {
            text: 'Importar',
            style: 'destructive',
            onPress: () => {
              showWebAlert('Respaldo importado', 'Reabrí la app para ver el historial restaurado.');
            },
          },
        ],
      );
    });

    await fireEvent.press(screen.getByRole('button', { name: 'Importar' }));

    expect(screen.getByRole('header', { name: 'Respaldo importado' })).toBeOnTheScreen();
    expect(screen.getByText('Reabrí la app para ver el historial restaurado.')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Cerrar aviso' }));
    expect(screen.queryByTestId('app-alert-toast')).not.toBeOnTheScreen();
  });
});
