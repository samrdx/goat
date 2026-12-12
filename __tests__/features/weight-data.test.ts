import {
  buildWeightChart,
  formatKg,
  localDay,
  parseWeightInput,
  weightDeltaLabel,
  windowStartDay,
} from '@/features/measures/weight-data';

const entry = (day: string, weightKg: number) => ({
  id: `bw-${day}`,
  day,
  weightKg,
  recordedAt: `${day}T08:00:00.000Z`,
});

describe('weight data helpers', () => {
  it('formats the local calendar day, not the UTC one', () => {
    expect(localDay(new Date(2026, 11, 11, 23, 30))).toBe('2026-12-11');
    expect(localDay(new Date(2026, 0, 5, 0, 5))).toBe('2026-01-05');
  });

  it('starts the 30-day window 29 days before today, across a month boundary', () => {
    expect(windowStartDay('2026-12-11', 30)).toBe('2026-11-12');
    expect(windowStartDay('2026-03-01', 30)).toBe('2026-01-31');
  });

  it('formats kilograms with one decimal and a comma', () => {
    expect(formatKg(82.4)).toBe('82,4');
    expect(formatKg(82)).toBe('82,0');
    expect(formatKg(100.25)).toBe('100,3');
  });

  it('parses a typed weight with a comma or a dot and rejects anything else', () => {
    expect(parseWeightInput('82,4')).toBe(82.4);
    expect(parseWeightInput(' 82.4 ')).toBe(82.4);
    expect(parseWeightInput('82')).toBe(82);
    expect(parseWeightInput('82,45')).toBe(82.5);
    for (const bad of ['', 'abc', '82,4,1', '-5', '1e3', '82 kg']) {
      expect(parseWeightInput(bad)).toBeNull();
    }
  });

  it('describes the change over the window with a real minus sign', () => {
    expect(weightDeltaLabel([entry('2026-11-13', 83.3), entry('2026-12-11', 82.4)], 30)).toBe(
      '−0,9 kg en 30 días',
    );
    expect(weightDeltaLabel([entry('2026-11-13', 82.4), entry('2026-12-11', 83.3)], 30)).toBe(
      '+0,9 kg en 30 días',
    );
    expect(weightDeltaLabel([entry('2026-11-13', 82.4), entry('2026-12-11', 82.4)], 30)).toBe(
      'Sin cambios en 30 días',
    );
  });

  it('has no delta with fewer than two values', () => {
    expect(weightDeltaLabel([], 30)).toBeNull();
    expect(weightDeltaLabel([entry('2026-12-11', 82.4)], 30)).toBeNull();
  });
});

describe('buildWeightChart', () => {
  const frame = { fromDay: '2026-11-12', toDay: '2026-12-11', width: 300, height: 100, pad: 10 };

  it('plots one point per entry, oldest left to newest right', () => {
    const chart = buildWeightChart(
      [entry('2026-11-12', 84), entry('2026-11-27', 83), entry('2026-12-11', 82)],
      frame,
    );

    expect(chart.points.map((point) => point.day)).toEqual([
      '2026-11-12',
      '2026-11-27',
      '2026-12-11',
    ]);
    expect(chart.points[0]?.x).toBe(10);
    expect(chart.points[2]?.x).toBe(290);
    const xs = chart.points.map((point) => point.x);
    expect([...xs].sort((a, b) => a - b)).toEqual(xs);
  });

  it('puts heavier values higher on the chart (smaller y) inside the padded frame', () => {
    const chart = buildWeightChart([entry('2026-11-12', 84), entry('2026-12-11', 82)], frame);
    const [first, last] = chart.points;

    expect(first?.y).toBeLessThan(last?.y ?? 0);
    for (const point of chart.points) {
      expect(point.y).toBeGreaterThanOrEqual(10);
      expect(point.y).toBeLessThanOrEqual(90);
    }
  });

  it('draws the line through every point and labels three gridlines with whole kilograms', () => {
    const chart = buildWeightChart(
      [entry('2026-11-13', 83.3), entry('2026-12-01', 82.9), entry('2026-12-11', 82.4)],
      frame,
    );

    expect(chart.linePath.startsWith('M')).toBe(true);
    expect(chart.linePath.match(/[ML]/g)).toHaveLength(3);
    expect(chart.ticks.map((tick) => tick.label)).toEqual(['84', '83', '82']);
    expect(chart.ticks[0]?.y).toBeLessThan(chart.ticks[2]?.y ?? 0);
  });

  it('keeps a single value in view instead of dividing by zero', () => {
    const chart = buildWeightChart([entry('2026-12-11', 82.4)], frame);

    expect(chart.points).toHaveLength(1);
    expect(Number.isFinite(chart.points[0]?.y)).toBe(true);
    expect(chart.linePath).toBe('');
  });

  it('is empty without entries and ignores values outside the window', () => {
    expect(buildWeightChart([], frame).points).toEqual([]);
    expect(buildWeightChart([entry('2026-10-01', 90)], frame).points).toEqual([]);
  });
});
