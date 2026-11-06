import { render } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import RootLayout from '../../app/_layout';

const mockScreens: Array<{ name: string; options?: Record<string, unknown> }> = [];

jest.mock('expo-router', () => {
  const Stack = ({ children }: { children?: ReactNode }) => children ?? null;
  Stack.Screen = (props: { name: string; options?: Record<string, unknown> }) => {
    mockScreens.push(props);
    return null;
  };
  return { Stack };
});
jest.mock('expo-font', () => ({ useFonts: () => [true] }));
jest.mock('expo-status-bar', () => ({ StatusBar: () => null }));
jest.mock('@/data/provider', () => ({
  DatabaseProvider: ({ children }: { children?: ReactNode }) => children ?? null,
}));

describe('root layout', () => {
  it('registers the session detail with a title and keeps the stack header (back control)', async () => {
    mockScreens.length = 0;
    await render(<RootLayout />);

    const detail = mockScreens.find((screen) => screen.name === 'session/[id]');
    expect(detail?.options?.title).toBe('Entrenamiento terminado');
    // Hiding the header would remove the back control: a dead end.
    expect(detail?.options?.headerShown).not.toBe(false);
  });
});
