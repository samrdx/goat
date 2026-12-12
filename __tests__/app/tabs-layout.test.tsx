import { render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { color } from '@/ui/theme';
import TabsLayout from '../../app/(tabs)/_layout';

const mockScreens: { name: string; options?: Record<string, unknown> }[] = [];
let mockTabsProps: {
  tabBar?: (props: unknown) => ReactNode;
  screenOptions?: Record<string, unknown>;
} = {};

jest.mock('expo-router', () => {
  const Tabs = (props: typeof mockTabsProps & { children?: ReactNode }) => {
    mockTabsProps = props;
    return props.children;
  };
  Tabs.Screen = (props: { name: string; options?: Record<string, unknown> }) => {
    mockScreens.push(props);
    return null;
  };
  return { Tabs };
});

describe('tabs layout', () => {
  beforeEach(() => {
    mockScreens.length = 0;
  });

  it('registers the five tabs plus the hidden legacy settings route', async () => {
    await render(<TabsLayout />);

    expect(mockScreens.map((entry) => entry.name)).toEqual([
      'index',
      'explore',
      'history',
      'measures',
      'more',
      'settings',
    ]);
    expect(mockScreens.find((entry) => entry.name === 'settings')?.options).toEqual({
      href: null,
    });
  });

  it('renders the floating bar instead of the default bar, on the dark ground', async () => {
    await render(<TabsLayout />);

    expect(mockTabsProps.screenOptions).toMatchObject({
      headerShown: false,
      sceneStyle: { backgroundColor: color.bg },
    });
    const bar = mockTabsProps.tabBar?.({
      state: { index: 0, routes: [{ key: 'index-key', name: 'index' }] },
      emitter: { emit: () => ({ defaultPrevented: false }) },
      navigateToTab: jest.fn(),
      insets: { bottom: 0 },
    });
    await render(<View>{bar}</View>);
    expect(screen.getByTestId('floating-tab-bar')).toBeOnTheScreen();
  });
});
