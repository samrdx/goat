import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { Card } from '@/ui/components';
import { color, font, fontSize, radius, size, space } from '@/ui/theme';

describe('Card', () => {
  it('renders minimum required props with surface tokens and card testID', async () => {
    await render(
      <Card>
        <Text>Press de banca</Text>
      </Card>,
    );

    const card = screen.getByLabelText('Tarjeta');
    expect(card).toBeOnTheScreen();
    expect(card).toHaveProp('testID', 'card');
    expect(card).toHaveStyle({
      backgroundColor: color.surface,
      borderRadius: radius.lg,
      padding: space.md,
      borderColor: color.border,
    });
    expect(screen.getByText('Press de banca')).toBeOnTheScreen();
  });

  it('renders title and subtitle with ink and inkSecondary tokens (never accent)', async () => {
    await render(<Card title="Sentadilla" subtitle="Última sesión: 100 kg × 5" />);

    const card = screen.getByLabelText('Sentadilla');
    const title = screen.getByText('Sentadilla');
    const subtitle = screen.getByText('Última sesión: 100 kg × 5');

    expect(card).toBeOnTheScreen();
    expect(title).toHaveStyle({
      color: color.ink,
      fontFamily: font.bodySemibold,
      fontSize: fontSize.headline,
    });
    expect(subtitle).toHaveStyle({
      color: color.inkSecondary,
      fontFamily: font.body,
      fontSize: fontSize.caption,
    });
  });

  it('acts as an accessible button with >=56px touch target when onPress is provided', async () => {
    const onPress = jest.fn();
    await render(<Card title="Peso muerto" onPress={onPress} />);

    const pressableCard = screen.getByRole('button', { name: 'Peso muerto' });
    expect(pressableCard).toHaveProp('testID', 'card');
    expect(pressableCard).toHaveStyle({
      minHeight: size.touchMin,
      minWidth: size.touchMin,
    });

    await fireEvent.press(pressableCard);
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
