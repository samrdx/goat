import { fireEvent, render, screen } from '@testing-library/react-native';
import { RestDurationRow } from '@/features/settings/rest-duration-row';
import { color } from '@/ui/theme';

describe('RestDurationRow', () => {
  it('shows the stored value in tabular-nums digits', async () => {
    await render(<RestDurationRow seconds={90} onChange={jest.fn()} />);

    const value = screen.getByTestId('settings-rest-duration-value');
    expect(value).toHaveTextContent('90');
    expect(value).toHaveStyle({
      color: color.ink,
      fontVariant: ['tabular-nums'],
    });
  });

  it('reports the next and previous step on tap', async () => {
    const onChange = jest.fn();
    await render(<RestDurationRow seconds={90} onChange={onChange} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Aumentar descanso' }));
    expect(onChange).toHaveBeenCalledWith(105);

    await fireEvent.press(screen.getByRole('button', { name: 'Reducir descanso' }));
    expect(onChange).toHaveBeenCalledWith(75);
  });

  it('stays inside 15 and 300 seconds', async () => {
    const onChange = jest.fn();
    const { unmount } = await render(<RestDurationRow seconds={15} onChange={onChange} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Reducir descanso' }));
    expect(onChange).toHaveBeenCalledWith(15);

    unmount();

    await render(<RestDurationRow seconds={300} onChange={onChange} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Aumentar descanso' }));
    expect(onChange).toHaveBeenLastCalledWith(300);
  });
});
