import type { Database } from '@/data/db';
import { exercises } from '@/data/schema';
import type { Equipment, MuscleGroup } from '@/domain/types';

interface SeedExercise {
  name: string;
  primaryMuscle: MuscleGroup;
  equipment: Equipment;
}

/**
 * The starting catalogue.
 *
 * Sixty movements, not three hundred: a gym app fails when the picker is a maze,
 * and these cover what a normal training week actually uses. Custom exercises
 * are added by the lifter through `ExerciseRepository.createCustom`.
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
];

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
