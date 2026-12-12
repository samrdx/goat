import { render, screen } from '@testing-library/react-native';
import type { WeekStreak } from '@/domain/streak';
import { localWeekBounds, StreakBar } from '@/features/today/streak-bar';
import { color } from '@/ui/theme';

function makeStreak(statuses: WeekStreak['days'][number]['status'][]): WeekStreak {
  const dates = [
    '2026-12-07',
    '2026-12-08',
    '2026-12-09',
    '2026-12-10',
    '2026-12-11',
    '2026-12-12',
    '2026-12-13',
  ];
  const days = dates.map((date, index) => ({
    date,
    status: statuses[index] ?? 'upcoming',
  }));
  const attendedCount = days.filter(
    (day) => day.status === 'completed' || day.status === 'attended',
  ).length;
  return { days, attendedCount };
}

type Json = { type: string; props: Record<string, unknown>; children?: Json[] | null };

/** react-native-svg hands native a processed colour: {type: 0, payload: 0xAARRGGBB}. */
function argb(hex: string): { type: number; payload: number } {
  return { type: 0, payload: (0xff000000 | Number.parseInt(hex.slice(1), 16)) >>> 0 };
}

/** Paint of the single flame path drawn under the element with this testID. */
function flame(testID: string): { fill: unknown; stroke: unknown } {
  const find = (node: Json | null, id: string): Json | null => {
    if (!node || typeof node !== 'object') return null;
    if (node.props?.testID === id) return node;
    for (const child of node.children ?? []) {
      const hit = find(child as Json, id);
      if (hit) return hit;
    }
    return null;
  };
  const path = (node: Json): Json | null => {
    if (node.type === 'RNSVGPath') return node;
    for (const child of node.children ?? []) {
      const hit = path(child as Json);
      if (hit) return hit;
    }
    return null;
  };
  const root = find(screen.toJSON() as unknown as Json, testID);
  const shape = root ? path(root) : null;
  if (!shape) throw new Error(`no flame path under ${testID}`);
  return { fill: shape.props.fill ?? 'none', stroke: shape.props.stroke };
}

describe('StreakBar', () => {
  it('renders the seven Monday-to-Sunday letters, all four token states, and per-day accessibility labels', async () => {
    const streak = makeStreak([
      'completed',
      'missed',
      'attended',
      'upcoming',
      'upcoming',
      'upcoming',
      'upcoming',
    ]);

    await render(<StreakBar streak={streak} />);

    for (const letter of ['L', 'M', 'X', 'J', 'V', 'S', 'D']) {
      expect(screen.getByText(letter)).toBeOnTheScreen();
    }

    expect(screen.getByLabelText('Lunes, fuiste y completaste la rutina')).toBeOnTheScreen();
    expect(screen.getByLabelText('Martes, no fuiste')).toBeOnTheScreen();
    expect(screen.getByLabelText('Miércoles, fuiste')).toBeOnTheScreen();
    expect(screen.getByLabelText('Jueves, todavía no')).toBeOnTheScreen();
    expect(screen.getByLabelText('Viernes, todavía no')).toBeOnTheScreen();
    expect(screen.getByLabelText('Sábado, todavía no')).toBeOnTheScreen();
    expect(screen.getByLabelText('Domingo, todavía no')).toBeOnTheScreen();

    expect(screen.getByTestId('streak-bar-dot-3-upcoming')).toHaveStyle({
      backgroundColor: color.inkMuted,
    });
  });

  it('draws a flame per day state in tokens: filled accent, outlined accent, muted outline, and the dot for upcoming', async () => {
    await render(
      <StreakBar
        streak={makeStreak([
          'completed',
          'attended',
          'missed',
          'upcoming',
          'upcoming',
          'upcoming',
          'upcoming',
        ])}
      />,
    );

    expect(flame('streak-bar-flame-0-completed')).toEqual({
      fill: argb(color.accent),
      stroke: argb(color.accent),
    });
    expect(flame('streak-bar-flame-1-attended')).toEqual({
      fill: 'none',
      stroke: argb(color.accent),
    });
    expect(flame('streak-bar-flame-2-missed')).toEqual({
      fill: 'none',
      stroke: argb(color.inkMuted),
    });
    // Upcoming days keep the small dot and never get a flame.
    expect(screen.getByTestId('streak-bar-dot-3-upcoming')).toBeOnTheScreen();
    expect(screen.queryByTestId('streak-bar-flame-3-upcoming')).toBeNull();
    // The old circles are gone for the three played states.
    expect(screen.queryByTestId('streak-bar-dot-0-completed')).toBeNull();
    expect(screen.queryByTestId('streak-bar-dot-1-attended')).toBeNull();
    expect(screen.queryByTestId('streak-bar-dot-2-missed')).toBeNull();
  });

  it('shows the same three flames in the legend with their Spanish labels', async () => {
    await render(<StreakBar streak={makeStreak([])} />);

    expect(flame('streak-bar-legend-completed')).toEqual({
      fill: argb(color.accent),
      stroke: argb(color.accent),
    });
    expect(flame('streak-bar-legend-attended')).toEqual({
      fill: 'none',
      stroke: argb(color.accent),
    });
    expect(flame('streak-bar-legend-missed')).toEqual({
      fill: 'none',
      stroke: argb(color.inkMuted),
    });
    expect(screen.getByText('Completa', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(screen.getByText('Fui', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(screen.getByText('No fui', { includeHiddenElements: true })).toBeOnTheScreen();
  });

  it('formats the sober weekly counter with tabular-nums for 0, 1 and 3 days', async () => {
    const { rerender } = await render(
      <StreakBar
        streak={makeStreak([
          'missed',
          'missed',
          'upcoming',
          'upcoming',
          'upcoming',
          'upcoming',
          'upcoming',
        ])}
      />,
    );

    const counter = screen.getByTestId('streak-bar-count');
    expect(counter).toHaveTextContent('0 días esta semana');
    expect(counter).toHaveStyle({ fontVariant: ['tabular-nums'] });

    await rerender(
      <StreakBar
        streak={makeStreak([
          'attended',
          'missed',
          'upcoming',
          'upcoming',
          'upcoming',
          'upcoming',
          'upcoming',
        ])}
      />,
    );
    expect(screen.getByTestId('streak-bar-count')).toHaveTextContent('1 día esta semana');

    await rerender(
      <StreakBar
        streak={makeStreak([
          'completed',
          'attended',
          'completed',
          'upcoming',
          'upcoming',
          'upcoming',
          'upcoming',
        ])}
      />,
    );
    expect(screen.getByTestId('streak-bar-count')).toHaveTextContent('3 días esta semana');
  });
});

describe('localWeekBounds', () => {
  it('spans from local Monday 00:00 to the next local Monday 00:00 for any day of the week', () => {
    const expectedFrom = new Date(2026, 11, 7, 0, 0, 0, 0).toISOString();
    const expectedTo = new Date(2026, 11, 14, 0, 0, 0, 0).toISOString();

    // Monday
    expect(localWeekBounds(new Date(2026, 11, 7, 8, 15, 0))).toEqual({
      fromIso: expectedFrom,
      toIso: expectedTo,
    });
    // Wednesday
    expect(localWeekBounds(new Date(2026, 11, 9, 18, 30, 0))).toEqual({
      fromIso: expectedFrom,
      toIso: expectedTo,
    });
    // Sunday
    expect(localWeekBounds(new Date(2026, 11, 13, 23, 59, 0))).toEqual({
      fromIso: expectedFrom,
      toIso: expectedTo,
    });
  });
});
