import { fireEvent, render, screen } from '@testing-library/react-native';
import { RestTimer } from '@/ui/components';
import { color, font, fontSize, size } from '@/ui/theme';

describe('RestTimer', () => {
  it('renders minimum required props with formatted countdown, tabular-nums, >=56px buttons, and S8 testIDs', async () => {
    const onSkip = jest.fn();
    await render(<RestTimer remainingSeconds={90} totalSeconds={90} onSkip={onSkip} />);

    const countdown = screen.getByRole('timer', {
      name: 'Tiempo restante de descanso: 01:30',
    });
    const add15Button = screen.getByRole('button', { name: 'Sumar 15 segundos' });
    const skipButton = screen.getByRole('button', { name: 'Omitir descanso' });

    expect(countdown).toBeOnTheScreen();
    expect(countdown).toHaveTextContent('01:30');
    expect(countdown).toHaveProp('testID', 'rest-timer-countdown');
    expect(countdown).toHaveStyle({
      color: color.ink,
      fontFamily: font.bodySemibold,
      fontSize: fontSize.title,
      fontVariant: ['tabular-nums'],
    });

    expect(add15Button).toHaveProp('testID', 'rest-timer-add-15');
    expect(skipButton).toHaveProp('testID', 'rest-timer-skip');

    expect(add15Button).toHaveStyle({
      minWidth: size.touchMin,
      minHeight: size.touchMin,
      height: size.touchMin,
    });
    expect(skipButton).toHaveStyle({
      minWidth: size.touchMin,
      minHeight: size.touchMin,
      height: size.touchMin,
    });

    expect(screen.getByText('+15s')).toHaveStyle({
      color: color.ink,
      fontVariant: ['tabular-nums'],
    });
  });

  it('invokes +15s and skip callbacks when pressed and updates across timer values', async () => {
    const onSkip = jest.fn();
    const onAddSeconds = jest.fn();
    const onAdd15 = jest.fn();

    await render(
      <RestTimer
        remainingSeconds={45}
        totalSeconds={90}
        onSkip={onSkip}
        onAddSeconds={onAddSeconds}
        onAdd15={onAdd15}
      />,
    );

    expect(
      screen.getByRole('timer', { name: 'Tiempo restante de descanso: 00:45' }),
    ).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Sumar 15 segundos' }));
    expect(onAddSeconds).toHaveBeenCalledWith(15);
    expect(onAdd15).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByRole('button', { name: 'Omitir descanso' }));
    expect(onSkip).toHaveBeenCalledTimes(1);

    await screen.rerender(<RestTimer remainingSeconds={0} totalSeconds={90} onSkip={onSkip} />);
    expect(
      screen.getByRole('timer', { name: 'Tiempo restante de descanso: 00:00' }),
    ).toBeOnTheScreen();
  });
});
