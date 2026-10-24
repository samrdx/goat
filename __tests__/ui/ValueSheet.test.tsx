import { fireEvent, render, screen } from '@testing-library/react-native';
import { ValueSheet } from '@/ui/components';

describe('ValueSheet', () => {
  it('renders the current value, steps it, and closes once', async () => {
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
});
