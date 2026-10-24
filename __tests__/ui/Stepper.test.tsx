import { fireEvent, render, screen } from '@testing-library/react-native';
import { Stepper } from '@/ui/components/Stepper';
import { color, font, fontSize, size } from '@/ui/theme';

describe('Stepper', () => {
  it('renders minimum required props with tabular-nums and ink color on numeric value', async () => {
    const onValueChange = jest.fn();
    await render(<Stepper value={80} onValueChange={onValueChange} />);

    const decrementButton = screen.getByRole('button', { name: 'Disminuir peso' });
    const incrementButton = screen.getByRole('button', { name: 'Aumentar peso' });
    const valueText = screen.getByText('80');
    const unitText = screen.getByText('kg');

    expect(decrementButton).toBeOnTheScreen();
    expect(incrementButton).toBeOnTheScreen();
    expect(valueText).toBeOnTheScreen();
    expect(unitText).toBeOnTheScreen();

    expect(valueText).toHaveStyle({
      color: color.ink,
      fontFamily: font.bodySemibold,
      fontSize: fontSize.headline,
      fontVariant: ['tabular-nums'],
    });

    expect(decrementButton).toHaveStyle({
      minWidth: size.touchMin,
      minHeight: size.touchMin,
    });
    expect(incrementButton).toHaveStyle({
      minWidth: size.touchMin,
      minHeight: size.touchMin,
    });

    expect(decrementButton).toHaveProp('testID', 'stepper-decrement');
    expect(incrementButton).toHaveProp('testID', 'stepper-increment');
  });

  it('steps weight by 2.5 kg by default and clamps at min/max', async () => {
    const onValueChange = jest.fn();
    await render(<Stepper value={60} onValueChange={onValueChange} min={0} max={61} />);

    const decrementButton = screen.getByRole('button', { name: 'Disminuir peso' });
    const incrementButton = screen.getByRole('button', { name: 'Aumentar peso' });

    await fireEvent.press(incrementButton);
    expect(onValueChange).toHaveBeenLastCalledWith(61);

    await fireEvent.press(decrementButton);
    expect(onValueChange).toHaveBeenLastCalledWith(57.5);
  });

  it('steps repetitions by 1 when unit is reps and clamps at 0', async () => {
    const onValueChange = jest.fn();
    await render(<Stepper value={0} unit="reps" onValueChange={onValueChange} />);

    const decrementButton = screen.getByRole('button', { name: 'Disminuir repeticiones' });
    const incrementButton = screen.getByRole('button', { name: 'Aumentar repeticiones' });

    await fireEvent.press(decrementButton);
    expect(onValueChange).toHaveBeenLastCalledWith(0);

    await fireEvent.press(incrementButton);
    expect(onValueChange).toHaveBeenLastCalledWith(1);
  });
});
