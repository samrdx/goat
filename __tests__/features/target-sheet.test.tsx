import { fireEvent, render, screen } from '@testing-library/react-native';
import type { RoutineExerciseTarget } from '@/domain/routine';
import { TargetSheet } from '@/features/workout/target-sheet';

const repsTarget: RoutineExerciseTarget = {
  exerciseName: 'Press banca',
  sets: 4,
  reps: { min: 6, max: 8 },
  seconds: null,
  perLeg: true,
  supersetGroup: 'superserie-1',
  alternatives: ['Press con mancuernas'],
};

const timedTarget: RoutineExerciseTarget = {
  exerciseName: 'Plancha con peso',
  sets: 3,
  reps: null,
  seconds: 45,
  perLeg: false,
  supersetGroup: null,
  alternatives: [],
};

const value = (id: string) => screen.getByTestId(`target-sheet-${id}-value`);
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

describe('TargetSheet', () => {
  it('shows the exercise and its current series and reps range', async () => {
    await render(<TargetSheet target={repsTarget} onSave={jest.fn()} onClose={jest.fn()} />);

    expect(screen.getByRole('header', { name: 'Objetivo de Press banca' })).toBeOnTheScreen();
    expect(value('sets')).toHaveTextContent('4');
    expect(value('min')).toHaveTextContent('6');
    expect(value('max')).toHaveTextContent('8');
    expect(screen.queryByTestId('target-sheet-seconds')).toBeNull();
  });

  it('keeps series between 1 and 8', async () => {
    await render(<TargetSheet target={repsTarget} onSave={jest.fn()} onClose={jest.fn()} />);

    for (let tap = 0; tap < 10; tap += 1) await press('Aumentar series');
    expect(value('sets')).toHaveTextContent('8');
    for (let tap = 0; tap < 10; tap += 1) await press('Disminuir series');
    expect(value('sets')).toHaveTextContent('1');
  });

  it('never lets the minimum pass the maximum, in either direction', async () => {
    await render(<TargetSheet target={repsTarget} onSave={jest.fn()} onClose={jest.fn()} />);

    for (let tap = 0; tap < 3; tap += 1) await press('Aumentar repeticiones mínimas');
    expect(value('min')).toHaveTextContent('9');
    expect(value('max')).toHaveTextContent('9');

    for (let tap = 0; tap < 4; tap += 1) await press('Disminuir repeticiones máximas');
    expect(value('max')).toHaveTextContent('5');
    expect(value('min')).toHaveTextContent('5');
  });

  it('saves the edited sets and range and keeps the rest of the target', async () => {
    const onSave = jest.fn();
    await render(<TargetSheet target={repsTarget} onSave={onSave} onClose={jest.fn()} />);

    await press('Disminuir series');
    for (let tap = 0; tap < 4; tap += 1) await press('Aumentar repeticiones máximas');
    await press('Guardar objetivo');

    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave).toHaveBeenCalledWith({
      ...repsTarget,
      sets: 3,
      reps: { min: 6, max: 12 },
    });
  });

  it('edits seconds, not reps, for a timed target', async () => {
    const onSave = jest.fn();
    await render(<TargetSheet target={timedTarget} onSave={onSave} onClose={jest.fn()} />);

    expect(value('seconds')).toHaveTextContent('45');
    expect(screen.queryByTestId('target-sheet-min')).toBeNull();
    await press('Aumentar segundos');
    await press('Guardar objetivo');

    expect(onSave).toHaveBeenCalledWith({ ...timedTarget, seconds: 50 });
  });

  it('closes without saving', async () => {
    const onSave = jest.fn();
    const onClose = jest.fn();
    await render(<TargetSheet target={repsTarget} onSave={onSave} onClose={onClose} />);

    await press('Disminuir series');
    await press('Cancelar');

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onSave).not.toHaveBeenCalled();
  });
});
