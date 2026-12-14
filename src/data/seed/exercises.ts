import type { Database } from '@/data/db';
import { exercises } from '@/data/schema';
import type { Equipment, ExerciseKind, MuscleGroup } from '@/domain/types';

interface SeedExercise {
  name: string;
  primaryMuscle: MuscleGroup;
  equipment: Equipment;
  /** Omitted means `strength`; `timed` exercises are logged as durations. */
  kind?: ExerciseKind;
}

/**
 * The starting catalogue.
 *
 * A gym app fails when the picker is a maze, so this is the movements a normal
 * training week uses, not three hundred. Custom exercises are added by the
 * lifter through `ExerciseRepository.createCustom`.
 *
 * Ids are `seed_NNN` by index and rows already on a device are never touched, so
 * new movements are only ever appended at the END: never insert or reorder.
 */
export const SEED_EXERCISES: readonly SeedExercise[] = [
  { name: 'Press banca', primaryMuscle: 'chest', equipment: 'barbell' },
  { name: 'Press banca inclinado', primaryMuscle: 'chest', equipment: 'barbell' },
  { name: 'Press plano con mancuernas', primaryMuscle: 'chest', equipment: 'dumbbell' },
  { name: 'Press inclinado con mancuernas', primaryMuscle: 'chest', equipment: 'dumbbell' },
  { name: 'Aperturas con mancuernas', primaryMuscle: 'chest', equipment: 'dumbbell' },
  { name: 'Peck deck', primaryMuscle: 'chest', equipment: 'machine' },
  { name: 'Fondos en paralelas', primaryMuscle: 'chest', equipment: 'bodyweight' },
  { name: 'Dominadas', primaryMuscle: 'back', equipment: 'bodyweight' },
  { name: 'Dominadas supinas', primaryMuscle: 'back', equipment: 'bodyweight' },
  { name: 'Remo con barra', primaryMuscle: 'back', equipment: 'barbell' },
  { name: 'Remo Pendlay', primaryMuscle: 'back', equipment: 'barbell' },
  { name: 'Peso muerto convencional', primaryMuscle: 'back', equipment: 'barbell' },
  { name: 'Peso muerto rumano', primaryMuscle: 'hamstrings', equipment: 'barbell' },
  { name: 'Remo con mancuerna', primaryMuscle: 'back', equipment: 'dumbbell' },
  { name: 'Remo en polea baja', primaryMuscle: 'back', equipment: 'cable' },
  { name: 'Jalón al pecho', primaryMuscle: 'back', equipment: 'cable' },
  { name: 'Face pull', primaryMuscle: 'back', equipment: 'cable' },
  { name: 'Pull over en polea', primaryMuscle: 'back', equipment: 'cable' },
  { name: 'Press militar de pie', primaryMuscle: 'shoulders', equipment: 'barbell' },
  { name: 'Press militar sentado', primaryMuscle: 'shoulders', equipment: 'dumbbell' },
  { name: 'Press Arnold', primaryMuscle: 'shoulders', equipment: 'dumbbell' },
  { name: 'Elevaciones laterales', primaryMuscle: 'shoulders', equipment: 'dumbbell' },
  { name: 'Elevaciones frontales', primaryMuscle: 'shoulders', equipment: 'dumbbell' },
  { name: 'Pájaros', primaryMuscle: 'shoulders', equipment: 'dumbbell' },
  { name: 'Elevación lateral en polea', primaryMuscle: 'shoulders', equipment: 'cable' },
  { name: 'Curl con barra', primaryMuscle: 'biceps', equipment: 'barbell' },
  { name: 'Curl con barra EZ', primaryMuscle: 'biceps', equipment: 'barbell' },
  { name: 'Curl alterno', primaryMuscle: 'biceps', equipment: 'dumbbell' },
  { name: 'Curl martillo', primaryMuscle: 'biceps', equipment: 'dumbbell' },
  { name: 'Curl inclinado', primaryMuscle: 'biceps', equipment: 'dumbbell' },
  { name: 'Curl en polea', primaryMuscle: 'biceps', equipment: 'cable' },
  { name: 'Press francés', primaryMuscle: 'triceps', equipment: 'barbell' },
  { name: 'Extensión de tríceps en polea', primaryMuscle: 'triceps', equipment: 'cable' },
  { name: 'Extensión sobre la cabeza', primaryMuscle: 'triceps', equipment: 'dumbbell' },
  { name: 'Patada de tríceps', primaryMuscle: 'triceps', equipment: 'dumbbell' },
  { name: 'Fondos en banco', primaryMuscle: 'triceps', equipment: 'bodyweight' },
  { name: 'Press cerrado', primaryMuscle: 'triceps', equipment: 'barbell' },
  { name: 'Sentadilla trasera', primaryMuscle: 'quads', equipment: 'barbell' },
  { name: 'Sentadilla frontal', primaryMuscle: 'quads', equipment: 'barbell' },
  { name: 'Sentadilla búlgara', primaryMuscle: 'quads', equipment: 'dumbbell' },
  { name: 'Sentadilla goblet', primaryMuscle: 'quads', equipment: 'dumbbell' },
  { name: 'Prensa 45', primaryMuscle: 'quads', equipment: 'machine' },
  { name: 'Extensión de cuádriceps', primaryMuscle: 'quads', equipment: 'machine' },
  { name: 'Zancadas caminando', primaryMuscle: 'quads', equipment: 'dumbbell' },
  { name: 'Step up al cajón', primaryMuscle: 'quads', equipment: 'dumbbell' },
  { name: 'Curl femoral acostado', primaryMuscle: 'hamstrings', equipment: 'machine' },
  { name: 'Curl femoral sentado', primaryMuscle: 'hamstrings', equipment: 'machine' },
  { name: 'Hip thrust', primaryMuscle: 'glutes', equipment: 'barbell' },
  { name: 'Puente de glúteo', primaryMuscle: 'glutes', equipment: 'bodyweight' },
  { name: 'Patada de glúteo en polea', primaryMuscle: 'glutes', equipment: 'cable' },
  { name: 'Abducción en máquina', primaryMuscle: 'glutes', equipment: 'machine' },
  { name: 'Elevación de gemelos de pie', primaryMuscle: 'calves', equipment: 'machine' },
  { name: 'Elevación de gemelos sentado', primaryMuscle: 'calves', equipment: 'machine' },
  { name: 'Elevación de gemelos en prensa', primaryMuscle: 'calves', equipment: 'machine' },
  { name: 'Plancha', primaryMuscle: 'core', equipment: 'bodyweight' },
  { name: 'Plancha lateral', primaryMuscle: 'core', equipment: 'bodyweight' },
  { name: 'Crunch en polea', primaryMuscle: 'core', equipment: 'cable' },
  { name: 'Elevación de piernas colgado', primaryMuscle: 'core', equipment: 'bodyweight' },
  { name: 'Rueda abdominal', primaryMuscle: 'core', equipment: 'other' },
  { name: 'Paseo del granjero', primaryMuscle: 'forearms', equipment: 'dumbbell' },
  // Added for the weekly plan (odd/tasks/weekly-plan.md S2). There is no kettlebell or
  // rope equipment value, so those use 'other'; cardio has no muscle group, so the
  // closest working muscle is used.
  { name: 'Press militar con mancuernas', primaryMuscle: 'shoulders', equipment: 'dumbbell' },
  { name: 'Kettlebell swing', primaryMuscle: 'glutes', equipment: 'other', kind: 'timed' },
  { name: 'Mountain climbers', primaryMuscle: 'core', equipment: 'bodyweight', kind: 'timed' },
  { name: 'Burpees', primaryMuscle: 'quads', equipment: 'bodyweight', kind: 'timed' },
  { name: 'Battle ropes', primaryMuscle: 'shoulders', equipment: 'other', kind: 'timed' },
  { name: 'Jumping jacks', primaryMuscle: 'calves', equipment: 'bodyweight', kind: 'timed' },
  { name: 'Flexiones', primaryMuscle: 'chest', equipment: 'bodyweight' },
  { name: 'Caminadora', primaryMuscle: 'quads', equipment: 'machine', kind: 'timed' },
  { name: 'Plancha con peso', primaryMuscle: 'core', equipment: 'bodyweight', kind: 'timed' },
  { name: 'Plancha RKC', primaryMuscle: 'core', equipment: 'bodyweight', kind: 'timed' },
  { name: 'Remo en T', primaryMuscle: 'back', equipment: 'barbell' },
  { name: 'Aperturas en polea', primaryMuscle: 'chest', equipment: 'cable' },
  { name: 'Patada de tríceps en polea', primaryMuscle: 'triceps', equipment: 'cable' },
  { name: 'Rollout con barra', primaryMuscle: 'core', equipment: 'barbell' },
  { name: 'Crunch en polea alta', primaryMuscle: 'core', equipment: 'cable' },
  { name: 'Peso muerto con barra hexagonal', primaryMuscle: 'back', equipment: 'other' },
  { name: 'Jalón al pecho agarre neutro', primaryMuscle: 'back', equipment: 'cable' },
];

/**
 * The plan's own wording (S2) for movements the catalogue already has under
 * another name, mapped to the catalogue name routines must use. Every wording
 * not listed here and not in this table is an exact catalogue name.
 */
export const PLAN_EXERCISE_ALIASES: Readonly<Record<string, string>> = {
  'Press de banca plano': 'Press banca',
  'Press de banca con mancuernas': 'Press plano con mancuernas',
  'Curl de bíceps con barra': 'Curl con barra',
  'Extensión en polea': 'Extensión de tríceps en polea',
  'Kettlebell swings': 'Kettlebell swing',
  Escaladores: 'Mountain climbers',
  'Mountain climbers (escaladores)': 'Mountain climbers',
  'Sentadilla libre': 'Sentadilla trasera',
  'Prensa de piernas': 'Prensa 45',
  'Zancadas (Lunges) caminando': 'Zancadas caminando',
  'Extensión de cuádriceps en máquina': 'Extensión de cuádriceps',
  'Elevación de talones (gemelos) de pie': 'Elevación de gemelos de pie',
  'Plancha abdominal con peso': 'Plancha con peso',
  'RKC Plank': 'Plancha RKC',
  'Elevación de piernas en silla romana': 'Elevación de piernas colgado',
  'Elevaciones laterales con mancuernas': 'Elevaciones laterales',
  'Face pulls en polea': 'Face pull',
  'Face pulls': 'Face pull',
  'Curl martillo con mancuernas': 'Curl martillo',
  'Kettlebell Goblet Squats': 'Sentadilla goblet',
  'Push-ups': 'Flexiones',
  'Remo con mancuerna a una mano': 'Remo con mancuerna',
  'Remo T': 'Remo en T',
  'Aperturas en máquina': 'Peck deck',
  'Curl inclinado con mancuernas': 'Curl inclinado',
  'Rollouts con barra': 'Rollout con barra',
  'Peso muerto (barra hexagonal)': 'Peso muerto con barra hexagonal',
  'Curl femoral tumbado': 'Curl femoral acostado',
  'Hip Thrust': 'Hip thrust',
  'Gemelos sentado': 'Elevación de gemelos sentado',
};

/**
 * Inserts the catalogue, skipping names that already exist.
 *
 * Idempotent by construction through the unique index on `name`, so running it
 * on every launch is safe and never duplicates a movement.
 */
export async function seedExercises(db: Database): Promise<number> {
  const createdAt = new Date().toISOString();
  let inserted = 0;

  for (const [index, exercise] of SEED_EXERCISES.entries()) {
    const result = await db
      .insert(exercises)
      .values({
        id: `seed_${String(index + 1).padStart(3, '0')}`,
        name: exercise.name,
        primaryMuscle: exercise.primaryMuscle,
        equipment: exercise.equipment,
        kind: exercise.kind ?? 'strength',
        isCustom: false,
        createdAt,
      })
      .onConflictDoNothing({ target: exercises.name });
    inserted += Number(
      (result as unknown as { changes?: number; rowsAffected?: number }).changes ??
        (result as unknown as { rowsAffected?: number }).rowsAffected ??
        0,
    );
  }

  return inserted;
}
