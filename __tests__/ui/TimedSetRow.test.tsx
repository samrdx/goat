import { fireEvent, render, screen } from '@testing-library/react-native';
import { TimedSetRow } from '@/ui/components';
import { color, fontSize, size } from '@/ui/theme';

describe('TimedSetRow', () => {
  it('shows the target and a start button of at least 56 px in a 64 px row', async () => {
    const onStart = jest.fn();
    await render(
      <TimedSetRow setNumber={2} label="45 s" status="active" onStart={onStart} testID="row" />,
    );

    expect(screen.getByTestId('row')).toHaveStyle({ height: size.setRow });
    expect(screen.getByText('45 s')).toHaveStyle({
      color: color.ink,
      fontSize: fontSize.body,
      fontVariant: ['tabular-nums'],
    });
    const start = screen.getByRole('button', { name: 'Iniciar cronómetro de la serie 2' });
    expect(start).toHaveStyle({ minHeight: size.touchMin, minWidth: size.touchMin });
    expect(start).toHaveProp('testID', 'timed-set-row-start-2');

    await fireEvent.press(start);
    expect(onStart).toHaveBeenCalledTimes(1);
  });

  it('shows a completed set with a checked box that asks to remove it', async () => {
    const onToggleComplete = jest.fn();
    await render(
      <TimedSetRow
        setNumber={1}
        label="0:45"
        status="completed"
        onToggleComplete={onToggleComplete}
      />,
    );

    const check = screen.getByRole('checkbox', { name: 'Serie 1 completada' });
    expect(check).toBeChecked();
    expect(screen.queryByRole('button', { name: /Iniciar cronómetro/ })).toBeNull();
    expect(screen.getByText('0:45')).toHaveStyle({ color: color.inkSecondary });

    await fireEvent.press(check);
    expect(onToggleComplete).toHaveBeenCalledTimes(1);
  });

  it('keeps a pending row visible but not pressable', async () => {
    const onStart = jest.fn();
    await render(<TimedSetRow setNumber={3} label="45 s" status="pending" onStart={onStart} />);

    expect(screen.getByText('45 s')).toBeOnTheScreen();
    expect(screen.getByRole('checkbox', { name: 'Serie 3 pendiente' })).toBeDisabled();
    expect(screen.queryByRole('button', { name: /Iniciar cronómetro/ })).toBeNull();
  });
});
