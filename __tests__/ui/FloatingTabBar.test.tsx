import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { FloatingTabBar } from '@/ui/components/FloatingTabBar';
import { floatingBarMetrics } from '@/ui/floating-bar';
import { color, size, space } from '@/ui/theme';

// The icons are SVG; render their tint as text so the test can read it.
jest.mock('@/ui/components/tab-icons', () => {
  const { Text } = require('react-native');
  const icon = (name: string) =>
    function Icon({ color }: { color: string }) {
      return <Text testID={`icon-${name}`}>{color}</Text>;
    };
  return {
    HomeTabIcon: icon('home'),
    ExploreTabIcon: icon('explore'),
    HistoryTabIcon: icon('history'),
    MeasuresTabIcon: icon('measures'),
    MoreTabIcon: icon('more'),
  };
});

const ROUTE_NAMES = ['index', 'explore', 'history', 'measures', 'more', 'settings'] as const;

async function setup(activeName: (typeof ROUTE_NAMES)[number] = 'index', defaultPrevented = false) {
  const routes = ROUTE_NAMES.map((name) => ({ key: `${name}-key`, name }));
  const emit = jest.fn(() => ({ defaultPrevented }));
  const navigateToTab = jest.fn();
  const index = routes.findIndex((route) => route.name === activeName);
  const view = await render(
    <FloatingTabBar
      state={{ index, routes }}
      emitter={{ emit }}
      navigateToTab={navigateToTab}
      insets={{ bottom: 34 }}
    />,
  );
  return { emit, navigateToTab, ...view };
}

describe('FloatingTabBar', () => {
  it('shows the five tabs in order, hiding the legacy settings route', async () => {
    await setup();

    const tabs = screen.getAllByRole('tab');
    expect(tabs.map((tab) => tab.props.accessibilityLabel)).toEqual([
      'Hoy',
      'Explorar',
      'Historial',
      'Medidas',
      'Más',
    ]);
    for (const label of ['Hoy', 'Explorar', 'Historial', 'Medidas', 'Más']) {
      expect(screen.getByText(label)).toBeOnTheScreen();
    }
    expect(screen.queryByText('Ajustes')).toBeNull();
    expect(screen.getByTestId('floating-tab-bar')).toHaveProp('accessibilityRole', 'tablist');
  });

  it('keeps the test ids the e2e flows and docs rely on', async () => {
    await setup();
    expect(screen.getByTestId('tab-home')).toBeOnTheScreen();
    expect(screen.getByTestId('tab-explore')).toBeOnTheScreen();
    expect(screen.getByTestId('tab-history')).toBeOnTheScreen();
    expect(screen.getByTestId('tab-measures')).toBeOnTheScreen();
    expect(screen.getByTestId('tab-more')).toBeOnTheScreen();
  });

  it('marks only the focused tab as selected', async () => {
    await setup('measures');
    const selected = screen
      .getAllByRole('tab')
      .filter((tab) => tab.props.accessibilityState?.selected === true);
    expect(selected).toHaveLength(1);
    expect(selected[0]).toBe(screen.getByRole('tab', { name: 'Medidas' }));
  });

  it('paints the active icon in the accent and its label in ink, never lime text', async () => {
    await setup('index');

    expect(screen.getByTestId('icon-home')).toHaveTextContent(color.accent);
    expect(screen.getByTestId('icon-more')).toHaveTextContent(color.inkSecondary);

    const activeLabel = within(screen.getByRole('tab', { name: 'Hoy' })).getByText('Hoy');
    const idleLabel = within(screen.getByRole('tab', { name: 'Más' })).getByText('Más');
    expect(activeLabel).toHaveStyle({ color: color.ink });
    expect(idleLabel).toHaveStyle({ color: color.inkSecondary });
  });

  it('navigates to a tab that is not focused after emitting tabPress', async () => {
    const { emit, navigateToTab } = await setup('index');

    await fireEvent.press(screen.getByRole('tab', { name: 'Explorar' }));

    expect(emit).toHaveBeenCalledWith({
      type: 'tabPress',
      target: 'explore-key',
      canPreventDefault: true,
    });
    expect(navigateToTab).toHaveBeenCalledTimes(1);
    expect(navigateToTab).toHaveBeenCalledWith('explore-key');
  });

  it('does not navigate when the focused tab is pressed again', async () => {
    const { navigateToTab } = await setup('history');
    await fireEvent.press(screen.getByRole('tab', { name: 'Historial' }));
    expect(navigateToTab).not.toHaveBeenCalled();
  });

  it('does not navigate when a listener prevents the tabPress', async () => {
    const { navigateToTab } = await setup('index', true);
    await fireEvent.press(screen.getByRole('tab', { name: 'Más' }));
    expect(navigateToTab).not.toHaveBeenCalled();
  });

  it('floats above the bottom edge as a pill with 56dp+ targets', async () => {
    await setup();

    const bar = screen.getByTestId('floating-tab-bar');
    expect(bar).toHaveStyle({
      position: 'absolute',
      height: size.floatingBar,
      left: space.md,
      right: space.md,
      bottom: floatingBarMetrics(34).bottomOffset,
      backgroundColor: color.glass,
    });
    for (const tab of screen.getAllByRole('tab')) {
      expect(tab).toHaveStyle({ minHeight: size.touchMin });
    }
    expect(size.floatingBar - 2 * space.xxs).toBeGreaterThanOrEqual(size.touchMin);
  });
});

describe('floatingBarMetrics', () => {
  it('clears the home indicator and never sits closer than a gutter to the edge', () => {
    expect(floatingBarMetrics(34).bottomOffset).toBe(34);
    expect(floatingBarMetrics(0).bottomOffset).toBe(space.md);
  });

  it('reserves the bar plus a gutter so content is never hidden behind it', () => {
    const metrics = floatingBarMetrics(34);
    expect(metrics.barTop).toBe(34 + size.floatingBar);
    expect(metrics.contentInset).toBe(metrics.barTop + space.md);
  });
});
