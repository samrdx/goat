import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import type { BodyWeight } from '@/domain/body-weight';
import { MeasuresScreen } from '@/features/measures/measures-screen';
import { size } from '@/ui/theme';
import MeasuresRoute from '../../app/(tabs)/measures';

const mockListBetween = jest.fn<Promise<BodyWeight[]>, [string, string]>();
const mockLatest = jest.fn<Promise<BodyWeight | null>, []>();
const mockRecord = jest.fn<Promise<BodyWeight>, [string, number]>();

// One stable object, like the real provider: a new one per render would reload forever.
const mockRepositories = {
  bodyWeight: {
    listBetween: (...args: [string, string]) => mockListBetween(...args),
    latest: () => mockLatest(),
    record: (...args: [string, number]) => mockRecord(...args),
    remove: jest.fn(),
  },
};

jest.mock('@/data/provider', () => ({
  useDatabase: () => ({ status: 'ready', error: null, repositories: mockRepositories }),
}));

const NOW = new Date(2026, 11, 11, 9, 0);

function entry(day: string, weightKg: number): BodyWeight {
  return { id: `bw-${day}`, day, weightKg, recordedAt: `${day}T08:00:00.000Z` };
}

const HISTORY = [
  entry('2026-11-13', 83.3),
  entry('2026-12-01', 82.9),
  entry('2026-12-10', 82.6),
  entry('2026-12-11', 82.4),
];

const RANGE_MESSAGE = 'Ingresá un peso entre 20 y 400 kg (por ejemplo 82,4).';

async function renderScreen() {
  await render(<MeasuresScreen now={() => NOW} />);
  await screen.findByTestId('measures-latest-value');
}

describe('MeasuresScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockListBetween.mockResolvedValue(HISTORY);
    mockLatest.mockResolvedValue(HISTORY[3] ?? null);
    mockRecord.mockImplementation(async (day, weightKg) => entry(day, weightKg));
  });

  it('is the Medidas tab route', async () => {
    await render(<MeasuresRoute />);
    expect(await screen.findByRole('header', { name: 'Medidas' })).toBeOnTheScreen();
  });

  it('reads the last 30 days ending today, in the local calendar', async () => {
    await renderScreen();
    expect(mockListBetween).toHaveBeenCalledWith('2026-11-12', '2026-12-11');
  });

  it('shows the latest value and the change over 30 days', async () => {
    await renderScreen();

    expect(screen.getByTestId('measures-latest-value')).toHaveTextContent('82,4');
    expect(screen.getByTestId('measures-delta')).toHaveTextContent('−0,9 kg en 30 días');
    expect(screen.getByTestId('measures-latest-value')).toHaveStyle({
      fontVariant: ['tabular-nums'],
    });
  });

  it('lists the entries newest first with tabular numbers', async () => {
    await renderScreen();

    const rows = screen.getAllByTestId(/^measures-entry-\d{4}-\d{2}-\d{2}$/);
    expect(rows.map((row) => row.props.testID)).toEqual([
      'measures-entry-2026-12-11',
      'measures-entry-2026-12-10',
      'measures-entry-2026-12-01',
      'measures-entry-2026-11-13',
    ]);
    expect(screen.getByTestId('measures-entry-value-2026-12-10')).toHaveTextContent('82,6 kg');
    expect(screen.getByTestId('measures-entry-value-2026-12-10')).toHaveStyle({
      fontVariant: ['tabular-nums'],
    });
    expect(screen.getByTestId('measures-entry-day-2026-12-11')).toHaveTextContent('Hoy');
  });

  it('draws the evolution chart from the stored values', async () => {
    await renderScreen();

    const chart = screen.getByTestId('measures-chart');
    expect(chart).toHaveAccessibleName(
      'Gráfico de peso corporal de los últimos 30 días: de 83,3 kg a 82,4 kg',
    );
  });

  it("records today's value through the repository and reloads", async () => {
    await renderScreen();

    await fireEvent.changeText(screen.getByLabelText('Peso de hoy en kilogramos'), '82,1');
    await fireEvent.press(screen.getByRole('button', { name: 'Registrar hoy' }));

    await waitFor(() => expect(mockRecord).toHaveBeenCalledWith('2026-12-11', 82.1));
    await waitFor(() => expect(mockListBetween).toHaveBeenCalledTimes(2));
    expect(screen.getByLabelText('Peso de hoy en kilogramos')).toHaveDisplayValue('');
    expect(screen.queryByText(RANGE_MESSAGE)).toBeNull();
  });

  it.each([
    ['empty', ''],
    ['not a number', 'abc'],
    ['below 20 kg', '19,9'],
    ['above 400 kg', '401'],
  ])('rejects a value that is %s with a message and stores nothing', async (_name, typed) => {
    await renderScreen();

    await fireEvent.changeText(screen.getByLabelText('Peso de hoy en kilogramos'), typed);
    await fireEvent.press(screen.getByRole('button', { name: 'Registrar hoy' }));

    expect(await screen.findByText(RANGE_MESSAGE)).toBeOnTheScreen();
    expect(mockRecord).not.toHaveBeenCalled();
    expect(mockListBetween).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText('Peso de hoy en kilogramos')).toHaveDisplayValue(typed);
  });

  it('clears the message once a valid value is recorded', async () => {
    await renderScreen();
    const input = screen.getByLabelText('Peso de hoy en kilogramos');

    await fireEvent.changeText(input, 'abc');
    await fireEvent.press(screen.getByRole('button', { name: 'Registrar hoy' }));
    await screen.findByText(RANGE_MESSAGE);

    await fireEvent.changeText(input, '82.0');
    await fireEvent.press(screen.getByRole('button', { name: 'Registrar hoy' }));

    await waitFor(() => expect(mockRecord).toHaveBeenCalledWith('2026-12-11', 82));
    await waitFor(() => expect(screen.queryByText(RANGE_MESSAGE)).toBeNull());
  });

  it('shows the repository error and keeps what was typed when saving fails', async () => {
    mockRecord.mockRejectedValueOnce(new Error('No se pudo guardar el peso'));
    await renderScreen();

    await fireEvent.changeText(screen.getByLabelText('Peso de hoy en kilogramos'), '82,1');
    await fireEvent.press(screen.getByRole('button', { name: 'Registrar hoy' }));

    expect(await screen.findByText('No se pudo guardar el peso')).toBeOnTheScreen();
    expect(screen.getByLabelText('Peso de hoy en kilogramos')).toHaveDisplayValue('82,1');
  });

  it('keeps every control at 56dp or more', async () => {
    await renderScreen();

    expect(screen.getByRole('button', { name: 'Registrar hoy' })).toHaveStyle({
      minHeight: size.touchMin,
    });
    expect(screen.getByLabelText('Peso de hoy en kilogramos')).toHaveStyle({
      minHeight: size.touchMin,
    });
  });

  it('says what is missing, without a fake chart, when nothing was recorded', async () => {
    mockListBetween.mockResolvedValue([]);
    mockLatest.mockResolvedValue(null);
    await render(<MeasuresScreen now={() => NOW} />);

    expect(await screen.findByText('Todavía no registraste tu peso.')).toBeOnTheScreen();
    expect(screen.queryByTestId('measures-chart')).toBeNull();
    expect(screen.queryByTestId('measures-latest-value')).toBeNull();
    expect(screen.getByRole('button', { name: 'Registrar hoy' })).toBeOnTheScreen();
  });

  it('announces progress photos as coming later instead of faking a grid', async () => {
    await renderScreen();

    expect(screen.getByRole('header', { name: 'Fotos de progreso' })).toBeOnTheScreen();
    expect(screen.getByTestId('measures-photos-soon')).toHaveTextContent(/Próximamente/);
  });

  it('keeps the weight input and the full-label button inside the card (S4)', async () => {
    await renderScreen();

    const input = StyleSheet.flatten(screen.getByTestId('measures-input').props.style);
    // A web <input> has an intrinsic minimum width; without minWidth 0 it pushes the button out.
    expect(input.flex).toBe(1);
    expect(input.minWidth).toBe(0);
    expect(input.minHeight).toBe(size.touchMin);
    // Short enough to stay readable in the narrowest input (320 dp).
    expect(screen.getByTestId('measures-input')).toHaveProp('placeholder', '82,4');

    const slot = StyleSheet.flatten(screen.getByTestId('measures-record-slot').props.style);
    expect(slot.flexShrink).toBe(0);

    const row = StyleSheet.flatten(screen.getByTestId('measures-record-row').props.style);
    expect(row.flexDirection).toBe('row');

    const button = StyleSheet.flatten(screen.getByTestId('measures-record').props.style);
    expect(button.minHeight).toBe(size.touchMin);
    expect(screen.getByTestId('measures-record')).toHaveAccessibleName('Registrar hoy');
    expect(screen.getByText('Registrar hoy')).not.toHaveProp('numberOfLines');
  });
});
