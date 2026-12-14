import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { SetRow } from '@/ui/components';
import { color, font, fontSize, size } from '@/ui/theme';

describe('SetRow disabled (a target row that is not next)', () => {
  it('shows a pending row that cannot be pressed and says so', async () => {
    const onToggleComplete = jest.fn();
    const onPressWeight = jest.fn();
    await render(
      <SetRow
        setNumber={3}
        weightKg={20}
        reps={8}
        status="pending"
        disabled
        onToggleComplete={onToggleComplete}
        onPressWeight={onPressWeight}
      />,
    );

    const check = screen.getByRole('checkbox', { name: 'Serie 3 pendiente' });
    expect(check).toBeDisabled();
    expect(screen.queryByRole('checkbox', { name: 'Completar serie 3' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Peso serie 3: 20 kg' })).toBeDisabled();

    await fireEvent.press(check);
    await fireEvent.press(screen.getByRole('button', { name: 'Peso serie 3: 20 kg' }));
    expect(onToggleComplete).not.toHaveBeenCalled();
    expect(onPressWeight).not.toHaveBeenCalled();
  });

  it('keeps the row full: 64 px high with 56 px controls, as AGENTS.md §7 asks', async () => {
    await render(<SetRow setNumber={3} weightKg={20} reps={8} status="pending" disabled />);

    expect(screen.getByTestId('set-row')).toHaveStyle({ height: size.setRow });
    expect(screen.getByRole('checkbox', { name: 'Serie 3 pendiente' })).toHaveStyle({
      minWidth: size.touchMin,
      minHeight: size.touchMin,
    });
  });
});

describe('SetRow', () => {
  it('renders minimum required props with 64px height, >=56px controls, tabular-nums, and S8 testIDs', async () => {
    const onToggleComplete = jest.fn();
    await render(
      <SetRow setNumber={1} weightKg={100} reps={8} onToggleComplete={onToggleComplete} />,
    );

    const weightButton = screen.getByRole('button', { name: 'Peso serie 1: 100 kg' });
    const repsButton = screen.getByRole('button', { name: 'Repeticiones serie 1: 8 reps' });
    const checkButton = screen.getByRole('checkbox', { name: 'Completar serie 1' });
    const setNumberText = screen.getByText('1');
    const weightText = screen.getByText('100 kg');
    const repsText = screen.getByText('8 reps');

    expect(weightButton).toBeOnTheScreen();
    expect(repsButton).toBeOnTheScreen();
    expect(checkButton).toBeOnTheScreen();

    expect(weightButton).toHaveProp('testID', 'set-row-weight-1');
    expect(repsButton).toHaveProp('testID', 'set-row-reps-1');
    expect(checkButton).toHaveProp('testID', 'set-row-check-1');

    expect(weightButton).toHaveStyle({
      minWidth: size.touchMin,
      minHeight: size.touchMin,
    });
    expect(repsButton).toHaveStyle({
      minWidth: size.touchMin,
      minHeight: size.touchMin,
    });
    expect(checkButton).toHaveStyle({
      width: size.touchMin,
      height: size.touchMin,
      minWidth: size.touchMin,
      minHeight: size.touchMin,
    });

    expect(setNumberText).toHaveStyle({
      color: color.inkSecondary,
      fontSize: fontSize.callout,
      fontVariant: ['tabular-nums'],
    });
    expect(weightText).toHaveStyle({
      color: color.ink,
      fontFamily: font.bodySemibold,
      fontSize: fontSize.body,
      fontVariant: ['tabular-nums'],
    });
    expect(repsText).toHaveStyle({
      color: color.ink,
      fontFamily: font.bodySemibold,
      fontSize: fontSize.body,
      fontVariant: ['tabular-nums'],
    });

    const row = screen.getByTestId('set-row');
    expect(row).toHaveStyle({
      height: size.setRow,
      minHeight: size.setRow,
      backgroundColor: color.surface,
    });
  });

  it('delegates value presses to the parent instead of mutating them', async () => {
    const onPressWeight = jest.fn();
    const onPressReps = jest.fn();
    const onToggleComplete = jest.fn();

    await render(
      <SetRow
        setNumber={1}
        weightKg={80}
        reps={5}
        onPressWeight={onPressWeight}
        onPressReps={onPressReps}
        onToggleComplete={onToggleComplete}
      />,
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Peso serie 1: 80 kg' }));
    expect(onPressWeight).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByRole('button', { name: 'Repeticiones serie 1: 5 reps' }));
    expect(onPressReps).toHaveBeenCalledTimes(1);

    // Pressing a value must never change it on its own: correction lives in ValueSheet.
    expect(screen.getByText('80 kg')).toBeOnTheScreen();
    expect(screen.getByText('5 reps')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('checkbox', { name: 'Completar serie 1' }));
    expect(onToggleComplete).toHaveBeenCalledTimes(1);
  });

  it('applies active and completed state visual tokens properly', async () => {
    await render(<SetRow setNumber={2} weightKg={120} reps={5} status="active" />);

    expect(screen.getByTestId('set-row')).toHaveStyle({
      backgroundColor: color.surfaceRaised,
    });

    await screen.rerender(<SetRow setNumber={2} weightKg={120} reps={5} status="completed" />);

    const completedCheck = screen.getByRole('checkbox', {
      name: 'Serie 2 completada',
      checked: true,
    });
    expect(completedCheck).toHaveStyle({
      backgroundColor: color.accentSubtle,
      borderColor: color.accent,
    });
    expect(screen.getByText('120 kg')).toHaveStyle({
      color: color.inkSecondary,
      fontVariant: ['tabular-nums'],
    });
  });

  it('keeps an unlogged row visibly pending: no check glyph, no accent, until it is confirmed', async () => {
    const { rerender } = await render(
      <SetRow setNumber={4} weightKg={20} reps={8} status="active" />,
    );

    for (const status of ['active', 'pending'] as const) {
      await rerender(<SetRow setNumber={4} weightKg={20} reps={8} status={status} />);
      const pending = screen.getByRole('checkbox', { name: 'Completar serie 4', checked: false });
      expect(pending).toHaveStyle({
        width: size.touchMin,
        height: size.touchMin,
        backgroundColor: 'transparent',
      });
      expect(pending).not.toHaveStyle({ borderColor: color.accent });
      expect(within(pending).queryByText('✓')).toBeNull();
    }

    await rerender(<SetRow setNumber={4} weightKg={20} reps={8} status="completed" />);
    const logged = screen.getByRole('checkbox', { name: 'Serie 4 completada', checked: true });
    expect(logged).toHaveStyle({
      width: size.touchMin,
      height: size.touchMin,
      backgroundColor: color.accentSubtle,
      borderColor: color.accent,
    });
    expect(within(logged).getByText('✓')).toHaveStyle({ color: color.accent });
  });
});
