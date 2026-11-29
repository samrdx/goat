import { fireEvent, render, screen } from '@testing-library/react-native';
import { ValueSheet } from '@/ui/components';
import { color, size } from '@/ui/theme';

describe('ValueSheet', () => {
  it('renders the current value, steps it, closes once, and omits the warmup switch by default', async () => {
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
    expect(screen.queryByRole('switch', { name: 'Serie de calentamiento' })).not.toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Aumentar peso' }));
    expect(onValueChange).toHaveBeenCalledWith(102.5);

    await fireEvent.press(screen.getByRole('button', { name: 'Disminuir peso' }));
    expect(onValueChange).toHaveBeenCalledWith(97.5);

    await fireEvent.press(screen.getByRole('button', { name: 'Listo' }));
    expect(onClose).toHaveBeenCalledTimes(1);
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
    expect(screen.getByText('No cuenta para récords ni volumen')).toBeOnTheScreen();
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

describe('ValueSheet microloading', () => {
  it('offers 2,5 / 1 / 0,5 steps for weights and none for reps', async () => {
    await render(
      <ValueSheet
        visible
        title="Peso"
        value={100}
        unit="kg"
        onValueChange={jest.fn()}
        onClose={jest.fn()}
      />,
    );

    const defaultOption = screen.getByRole('radio', { name: 'Paso 2,5 kg' });
    expect(defaultOption).toBeOnTheScreen();
    expect(defaultOption.props.accessibilityState?.selected).toBe(true);
    expect(screen.getByRole('radio', { name: 'Paso 1 kg' })).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: 'Paso 0,5 kg' })).toBeOnTheScreen();

    await render(
      <ValueSheet
        visible
        title="Repeticiones"
        value={8}
        unit="reps"
        onValueChange={jest.fn()}
        onClose={jest.fn()}
      />,
    );

    expect(screen.queryByRole('radio', { name: /Paso / })).not.toBeOnTheScreen();
  });

  it('steps the weight by the selected microloading increment', async () => {
    const onValueChange = jest.fn();
    await render(
      <ValueSheet
        visible
        title="Peso"
        value={100}
        unit="kg"
        onValueChange={onValueChange}
        onClose={jest.fn()}
      />,
    );

    await fireEvent.press(screen.getByRole('radio', { name: 'Paso 0,5 kg' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Aumentar peso' }));
    expect(onValueChange).toHaveBeenCalledWith(100.5);

    await fireEvent.press(screen.getByRole('radio', { name: 'Paso 1 kg' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Aumentar peso' }));
    expect(onValueChange).toHaveBeenCalledWith(101);
  });
});
