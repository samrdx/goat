import { fireEvent, render, screen } from '@testing-library/react-native';
import { Button } from '@/ui/components';
import { color, font, fontSize, radius, size } from '@/ui/theme';

describe('Button', () => {
  it('renders minimum required props as primary variant with >=56px touch target and button-primary testID', async () => {
    const onPress = jest.fn();
    await render(<Button label="Iniciar sesión" onPress={onPress} />);

    const button = screen.getByRole('button', { name: 'Iniciar sesión' });
    const labelText = screen.getByText('Iniciar sesión');

    expect(button).toBeOnTheScreen();
    expect(button).toHaveAccessibleName('Iniciar sesión');
    expect(button).toBeEnabled();
    expect(button).toHaveProp('testID', 'button-primary');

    expect(button).toHaveStyle({
      backgroundColor: color.accent,
      minHeight: size.touchMin,
      minWidth: size.touchMin,
      borderRadius: radius.md,
    });

    expect(labelText).toHaveStyle({
      color: color.bg,
      fontFamily: font.bodySemibold,
      fontSize: fontSize.body,
    });
  });

  it('triggers onPress when pressed and ignores presses when disabled', async () => {
    const onPress = jest.fn();
    await render(<Button label="Guardar serie" onPress={onPress} />);

    const button = screen.getByRole('button', { name: 'Guardar serie' });
    await fireEvent.press(button);
    expect(onPress).toHaveBeenCalledTimes(1);

    await screen.rerender(<Button label="Guardar serie" onPress={onPress} disabled />);
    const disabledButton = screen.getByRole('button', { name: 'Guardar serie', disabled: true });
    expect(disabledButton).toBeDisabled();
    expect(disabledButton).toHaveStyle({ backgroundColor: color.surface });

    await fireEvent.press(disabledButton);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('renders secondary and destructive variants without red fill on destructive', async () => {
    const onPress = jest.fn();
    await render(<Button label="Cancelar" variant="secondary" onPress={onPress} />);

    const secondaryButton = screen.getByRole('button', { name: 'Cancelar' });
    expect(secondaryButton).toHaveProp('testID', 'button-secondary');
    expect(secondaryButton).toHaveStyle({
      backgroundColor: 'transparent',
      borderColor: color.border,
      minHeight: size.touchMin,
    });
    expect(screen.getByText('Cancelar')).toHaveStyle({
      color: color.ink,
      fontFamily: font.bodyMedium,
    });

    await screen.rerender(
      <Button label="Eliminar sesión" variant="destructive" onPress={onPress} />,
    );

    const destructiveButton = screen.getByRole('button', { name: 'Eliminar sesión' });
    expect(destructiveButton).toHaveProp('testID', 'button-destructive');
    expect(destructiveButton).toHaveStyle({
      backgroundColor: 'transparent',
      minHeight: size.touchMin,
    });
    expect(screen.getByText('Eliminar sesión')).toHaveStyle({
      color: color.danger,
      fontFamily: font.bodySemibold,
    });
  });
});
