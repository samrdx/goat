import { fireEvent, render, screen } from '@testing-library/react-native';
import { ValueSheet } from '@/ui/components';
import { color, size } from '@/ui/theme';

describe('ValueSheet', () => {
  it('renders the current value, steps it, closes once, and shows the warmup switch unchecked by default', async () => {
    const onValueChange = jest.fn();
    const onClose = jest.fn();

    await render(
      <ValueSheet
        visible
        title="Peso"
        value={100}
        unit="kg"
        onValueChange={onValueChange}
        onClose={onClose}
      />,
    );

    expect(screen.getByRole('header', { name: 'Peso' })).toBeOnTheScreen();
    expect(screen.getByText('100')).toHaveStyle({ fontVariant: ['tabular-nums'] });
    expect(
      screen.getByRole('switch', { name: 'Serie de calentamiento', checked: false }),
    ).toBeOnTheScreen();
    expect(screen.getByText('No cuenta para récords ni volumen')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Aumentar peso' }));
    expect(onValueChange).toHaveBeenCalledWith(102.5);

    await fireEvent.press(screen.getByRole('button', { name: 'Disminuir peso' }));
    expect(onValueChange).toHaveBeenCalledWith(97.5);

    await fireEvent.press(screen.getByRole('button', { name: 'Listo' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('omits the warmup switch when showWarmup is false', async () => {
    await render(
      <ValueSheet
        visible
        title="Peso"
        value={100}
        unit="kg"
        showWarmup={false}
        onValueChange={jest.fn()}
        onClose={jest.fn()}
      />,
    );

    expect(screen.queryByRole('switch', { name: 'Serie de calentamiento' })).not.toBeOnTheScreen();
  });

  it('closes from the backdrop', async () => {
    const onClose = jest.fn();

    await render(
      <ValueSheet
        visible
        title="Repeticiones"
        value={8}
        unit="reps"
        onValueChange={jest.fn()}
        onClose={onClose}
      />,
    );

    await fireEvent.press(screen.getByLabelText('Cerrar'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('renders the warmup switch when showWarmup is true and calls onWarmupChange', async () => {
    const onWarmupChange = jest.fn();

    await render(
      <ValueSheet
        visible
        title="Peso"
        value={60}
        unit="kg"
        showWarmup
        warmup={false}
        onWarmupChange={onWarmupChange}
        onValueChange={jest.fn()}
        onClose={jest.fn()}
      />,
    );

    const warmupSwitch = screen.getByRole('switch', {
      name: 'Serie de calentamiento',
      checked: false,
    });
    expect(warmupSwitch).toBeOnTheScreen();
    expect(warmupSwitch).toHaveStyle({
      minHeight: size.touchMin,
      backgroundColor: color.surface,
    });

    await fireEvent.press(warmupSwitch);
    expect(onWarmupChange).toHaveBeenCalledWith(true);

    await screen.rerender(
      <ValueSheet
        visible
        title="Peso"
        value={60}
        unit="kg"
        showWarmup
        warmup
        onWarmupChange={onWarmupChange}
        onValueChange={jest.fn()}
        onClose={jest.fn()}
      />,
    );

    const checkedSwitch = screen.getByRole('switch', {
      name: 'Serie de calentamiento',
      checked: true,
    });
    expect(checkedSwitch).toBeOnTheScreen();
    expect(checkedSwitch).toHaveStyle({
      borderColor: color.accent,
      backgroundColor: color.accentSubtle,
    });
    await fireEvent.press(checkedSwitch);
    expect(onWarmupChange).toHaveBeenCalledWith(false);
  });
});
