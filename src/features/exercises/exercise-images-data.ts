export const FREE_EXERCISE_DB_BASE_URL =
  'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises';

export interface ExerciseImageUrls {
  start: string;
  end: string;
  dbId: string;
}

function normalizeKey(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/**
 * Verified mappings from Goat's 60 core exercises to free-exercise-db IDs.
 * Each ID in free-exercise-db contains 0.jpg (start position) and 1.jpg (end/contraction position).
 */
const EXERCISE_ID_MAP: Record<string, string> = {
  // === Pecho (Chest) ===
  'press banca': 'Barbell_Bench_Press_-_Medium_Grip',
  'press de banca': 'Barbell_Bench_Press_-_Medium_Grip',
  'press banca inclinado': 'Barbell_Incline_Bench_Press_-_Medium_Grip',
  'press plano con mancuernas': 'Dumbbell_Bench_Press',
  'press inclinado con mancuernas': 'Incline_Dumbbell_Press',
  'aperturas con mancuernas': 'Dumbbell_Flyes',
  'peck deck': 'Butterfly',
  'fondos en paralelas': 'Dips_-_Chest_Version',

  // === Espalda (Back) ===
  dominadas: 'Pullups',
  'dominadas supinas': 'Chin-Up',
  'remo con barra': 'Bent_Over_Barbell_Row',
  'remo pendlay': 'Bent_Over_Barbell_Row',
  'peso muerto convencional': 'Barbell_Deadlift',
  'peso muerto': 'Barbell_Deadlift',
  'peso muerto rumano': 'Romanian_Deadlift',
  'remo con mancuerna': 'One-Arm_Dumbbell_Row',
  'remo en polea baja': 'Seated_Cable_Rows',
  'jalon al pecho': 'Wide-Grip_Lat_Pulldown',
  'face pull': 'Face_Pull',
  'pull over en polea': 'Straight-Arm_Pulldown',

  // === Hombros (Shoulders) ===
  'press militar de pie': 'Standing_Military_Press',
  'press militar': 'Standing_Military_Press',
  'press militar sentado': 'Seated_Dumbbell_Press',
  'press arnold': 'Arnold_Dumbbell_Press',
  'elevaciones laterales': 'Side_Lateral_Raise',
  'elevaciones frontales': 'Front_Dumbbell_Raise',
  pajaros: 'Seated_Bent-Over_Rear_Delt_Raise',
  'elevacion lateral en polea': 'Cable_Seated_Lateral_Raise',

  // === Brazos (Biceps & Triceps) ===
  'curl con barra': 'Barbell_Curl',
  'curl con barra ez': 'EZ-Bar_Curl',
  'curl alterno': 'Dumbbell_Bicep_Curl',
  'curl martillo': 'Hammer_Curls',
  'curl inclinado': 'Incline_Dumbbell_Curl',
  'curl en polea': 'Standing_Biceps_Cable_Curl',
  'press frances': 'Lying_Triceps_Press',
  'extension de triceps en polea': 'Triceps_Pushdown',
  'extension sobre la cabeza': 'Standing_Overhead_Barbell_Triceps_Extension',
  'patada de triceps': 'Tricep_Dumbbell_Kickback',
  'fondos en banco': 'Bench_Dips',
  'press cerrado': 'Close-Grip_Barbell_Bench_Press',

  // === Piernas (Quads, Hamstrings, Glutes, Calves) ===
  'sentadilla trasera': 'Barbell_Full_Squat',
  sentadilla: 'Barbell_Full_Squat',
  'sentadilla frontal': 'Front_Barbell_Squat',
  'sentadilla bulgara': 'Split_Squat_with_Dumbbells',
  'sentadilla goblet': 'Goblet_Squat',
  'prensa 45': 'Leg_Press',
  'extension de cuadriceps': 'Leg_Extensions',
  'zancadas caminando': 'Dumbbell_Lunges',
  'step up al cajon': 'Step-up_with_Knee_Raise',
  'curl femoral acostado': 'Lying_Leg_Curls',
  'curl femoral sentado': 'Seated_Leg_Curl',
  'hip thrust': 'Barbell_Hip_Thrust',
  'puente de gluteo': 'Butt_Lift_Bridge',
  'patada de gluteo en polea': 'One-Legged_Cable_Kickback',
  'abduccion en maquina': 'Thigh_Abductor',
  'elevacion de gemelos de pie': 'Standing_Calf_Raises',
  'elevacion de gemelos sentado': 'Seated_Calf_Raise',
  'elevacion de gemelos en prensa': 'Calf_Press_On_The_Leg_Press_Machine',

  // === Core & Antebrazos ===
  plancha: 'Plank',
  'plancha lateral': 'Side_Bridge',
  'crunch en polea': 'Cable_Crunch',
  'elevacion de piernas colgado': 'Hanging_Leg_Raise',
  'rueda abdominal': 'Ab_Roller',
  'paseo del granjero': 'Farmers_Walk',
};

/**
 * Returns the two image URLs (0.jpg = start, 1.jpg = end) for an exercise,
 * or null if no open-source studio photo is mapped.
 */
export function getExerciseImageUrls(exerciseName: string): ExerciseImageUrls | null {
  const key = normalizeKey(exerciseName);
  const dbId = EXERCISE_ID_MAP[key];
  if (!dbId) {
    return null;
  }

  return {
    start: `${FREE_EXERCISE_DB_BASE_URL}/${dbId}/0.jpg`,
    end: `${FREE_EXERCISE_DB_BASE_URL}/${dbId}/1.jpg`,
    dbId,
  };
}

/**
 * Returns the single thumbnail URL for picker avatars, or null if not mapped.
 */
export function getExerciseThumbnailUrl(exerciseName: string): string | null {
  const urls = getExerciseImageUrls(exerciseName);
  return urls ? urls.start : null;
}
