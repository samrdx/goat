import { SEED_EXERCISES } from '@/data/seed/exercises';
import { TRAINING_PROGRAMS } from '@/features/routines/routines-data';

describe('shipped program catalogue', () => {
  it('gives every program an explicit source', () => {
    for (const program of TRAINING_PROGRAMS) {
      expect(program.source.label.trim().length).toBeGreaterThan(0);
      if (program.source.url) {
        expect(program.source.url).toMatch(/^https:\/\//);
      }
    }
  });

  it('uses unique program and routine ids', () => {
    const programIds = TRAINING_PROGRAMS.map((program) => program.id);
    expect(new Set(programIds).size).toBe(programIds.length);

    const routineIds = TRAINING_PROGRAMS.flatMap((program) =>
      program.routines.map((routine) => routine.id),
    );
    expect(new Set(routineIds).size).toBe(routineIds.length);
  });

  it('ships only routines that have days and exercises', () => {
    for (const program of TRAINING_PROGRAMS) {
      expect(program.routines.length).toBeGreaterThan(0);
      for (const routine of program.routines) {
        expect(routine.exerciseNames.length).toBeGreaterThan(0);
      }
    }
  });

  it('names every routine exercise exactly as the seeded catalogue does', () => {
    const seeded = new Set(SEED_EXERCISES.map((exercise) => exercise.name));
    const unknown = TRAINING_PROGRAMS.flatMap((program) =>
      program.routines.flatMap((routine) =>
        routine.exerciseNames
          .filter((name) => !seeded.has(name))
          .map((name) => `${program.id}/${routine.id}: ${name}`),
      ),
    );

    expect(unknown).toEqual([]);
  });
});
