import { Image } from 'react-native';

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
 * Bundled studio photos downloaded once by scripts/fetch-exercise-images.mjs
 * into assets/exercises/<dbId>/0.jpg (start) and 1.jpg (end). Metro resolves
 * asset requires statically, so every entry is a literal require; the ids
 * mirror the values of EXERCISE_ID_MAP.
 */
type AssetModule = number;

const LOCAL_EXERCISE_IMAGES: Record<string, { start: AssetModule; end: AssetModule }> = {
  Ab_Roller: {
    start: require('../../../assets/exercises/Ab_Roller/0.jpg'),
    end: require('../../../assets/exercises/Ab_Roller/1.jpg'),
  },
  Arnold_Dumbbell_Press: {
    start: require('../../../assets/exercises/Arnold_Dumbbell_Press/0.jpg'),
    end: require('../../../assets/exercises/Arnold_Dumbbell_Press/1.jpg'),
  },
  'Barbell_Bench_Press_-_Medium_Grip': {
    start: require('../../../assets/exercises/Barbell_Bench_Press_-_Medium_Grip/0.jpg'),
    end: require('../../../assets/exercises/Barbell_Bench_Press_-_Medium_Grip/1.jpg'),
  },
  Barbell_Curl: {
    start: require('../../../assets/exercises/Barbell_Curl/0.jpg'),
    end: require('../../../assets/exercises/Barbell_Curl/1.jpg'),
  },
  Barbell_Deadlift: {
    start: require('../../../assets/exercises/Barbell_Deadlift/0.jpg'),
    end: require('../../../assets/exercises/Barbell_Deadlift/1.jpg'),
  },
  Barbell_Full_Squat: {
    start: require('../../../assets/exercises/Barbell_Full_Squat/0.jpg'),
    end: require('../../../assets/exercises/Barbell_Full_Squat/1.jpg'),
  },
  Barbell_Hip_Thrust: {
    start: require('../../../assets/exercises/Barbell_Hip_Thrust/0.jpg'),
    end: require('../../../assets/exercises/Barbell_Hip_Thrust/1.jpg'),
  },
  'Barbell_Incline_Bench_Press_-_Medium_Grip': {
    start: require('../../../assets/exercises/Barbell_Incline_Bench_Press_-_Medium_Grip/0.jpg'),
    end: require('../../../assets/exercises/Barbell_Incline_Bench_Press_-_Medium_Grip/1.jpg'),
  },
  Bench_Dips: {
    start: require('../../../assets/exercises/Bench_Dips/0.jpg'),
    end: require('../../../assets/exercises/Bench_Dips/1.jpg'),
  },
  Bent_Over_Barbell_Row: {
    start: require('../../../assets/exercises/Bent_Over_Barbell_Row/0.jpg'),
    end: require('../../../assets/exercises/Bent_Over_Barbell_Row/1.jpg'),
  },
  Butt_Lift_Bridge: {
    start: require('../../../assets/exercises/Butt_Lift_Bridge/0.jpg'),
    end: require('../../../assets/exercises/Butt_Lift_Bridge/1.jpg'),
  },
  Butterfly: {
    start: require('../../../assets/exercises/Butterfly/0.jpg'),
    end: require('../../../assets/exercises/Butterfly/1.jpg'),
  },
  Cable_Crunch: {
    start: require('../../../assets/exercises/Cable_Crunch/0.jpg'),
    end: require('../../../assets/exercises/Cable_Crunch/1.jpg'),
  },
  Cable_Seated_Lateral_Raise: {
    start: require('../../../assets/exercises/Cable_Seated_Lateral_Raise/0.jpg'),
    end: require('../../../assets/exercises/Cable_Seated_Lateral_Raise/1.jpg'),
  },
  Calf_Press_On_The_Leg_Press_Machine: {
    start: require('../../../assets/exercises/Calf_Press_On_The_Leg_Press_Machine/0.jpg'),
    end: require('../../../assets/exercises/Calf_Press_On_The_Leg_Press_Machine/1.jpg'),
  },
  'Chin-Up': {
    start: require('../../../assets/exercises/Chin-Up/0.jpg'),
    end: require('../../../assets/exercises/Chin-Up/1.jpg'),
  },
  'Close-Grip_Barbell_Bench_Press': {
    start: require('../../../assets/exercises/Close-Grip_Barbell_Bench_Press/0.jpg'),
    end: require('../../../assets/exercises/Close-Grip_Barbell_Bench_Press/1.jpg'),
  },
  'Dips_-_Chest_Version': {
    start: require('../../../assets/exercises/Dips_-_Chest_Version/0.jpg'),
    end: require('../../../assets/exercises/Dips_-_Chest_Version/1.jpg'),
  },
  Dumbbell_Bench_Press: {
    start: require('../../../assets/exercises/Dumbbell_Bench_Press/0.jpg'),
    end: require('../../../assets/exercises/Dumbbell_Bench_Press/1.jpg'),
  },
  Dumbbell_Bicep_Curl: {
    start: require('../../../assets/exercises/Dumbbell_Bicep_Curl/0.jpg'),
    end: require('../../../assets/exercises/Dumbbell_Bicep_Curl/1.jpg'),
  },
  Dumbbell_Flyes: {
    start: require('../../../assets/exercises/Dumbbell_Flyes/0.jpg'),
    end: require('../../../assets/exercises/Dumbbell_Flyes/1.jpg'),
  },
  Dumbbell_Lunges: {
    start: require('../../../assets/exercises/Dumbbell_Lunges/0.jpg'),
    end: require('../../../assets/exercises/Dumbbell_Lunges/1.jpg'),
  },
  'EZ-Bar_Curl': {
    start: require('../../../assets/exercises/EZ-Bar_Curl/0.jpg'),
    end: require('../../../assets/exercises/EZ-Bar_Curl/1.jpg'),
  },
  Face_Pull: {
    start: require('../../../assets/exercises/Face_Pull/0.jpg'),
    end: require('../../../assets/exercises/Face_Pull/1.jpg'),
  },
  Farmers_Walk: {
    start: require('../../../assets/exercises/Farmers_Walk/0.jpg'),
    end: require('../../../assets/exercises/Farmers_Walk/1.jpg'),
  },
  Front_Barbell_Squat: {
    start: require('../../../assets/exercises/Front_Barbell_Squat/0.jpg'),
    end: require('../../../assets/exercises/Front_Barbell_Squat/1.jpg'),
  },
  Front_Dumbbell_Raise: {
    start: require('../../../assets/exercises/Front_Dumbbell_Raise/0.jpg'),
    end: require('../../../assets/exercises/Front_Dumbbell_Raise/1.jpg'),
  },
  Goblet_Squat: {
    start: require('../../../assets/exercises/Goblet_Squat/0.jpg'),
    end: require('../../../assets/exercises/Goblet_Squat/1.jpg'),
  },
  Hammer_Curls: {
    start: require('../../../assets/exercises/Hammer_Curls/0.jpg'),
    end: require('../../../assets/exercises/Hammer_Curls/1.jpg'),
  },
  Hanging_Leg_Raise: {
    start: require('../../../assets/exercises/Hanging_Leg_Raise/0.jpg'),
    end: require('../../../assets/exercises/Hanging_Leg_Raise/1.jpg'),
  },
  Incline_Dumbbell_Curl: {
    start: require('../../../assets/exercises/Incline_Dumbbell_Curl/0.jpg'),
    end: require('../../../assets/exercises/Incline_Dumbbell_Curl/1.jpg'),
  },
  Incline_Dumbbell_Press: {
    start: require('../../../assets/exercises/Incline_Dumbbell_Press/0.jpg'),
    end: require('../../../assets/exercises/Incline_Dumbbell_Press/1.jpg'),
  },
  Leg_Extensions: {
    start: require('../../../assets/exercises/Leg_Extensions/0.jpg'),
    end: require('../../../assets/exercises/Leg_Extensions/1.jpg'),
  },
  Leg_Press: {
    start: require('../../../assets/exercises/Leg_Press/0.jpg'),
    end: require('../../../assets/exercises/Leg_Press/1.jpg'),
  },
  Lying_Leg_Curls: {
    start: require('../../../assets/exercises/Lying_Leg_Curls/0.jpg'),
    end: require('../../../assets/exercises/Lying_Leg_Curls/1.jpg'),
  },
  Lying_Triceps_Press: {
    start: require('../../../assets/exercises/Lying_Triceps_Press/0.jpg'),
    end: require('../../../assets/exercises/Lying_Triceps_Press/1.jpg'),
  },
  'One-Arm_Dumbbell_Row': {
    start: require('../../../assets/exercises/One-Arm_Dumbbell_Row/0.jpg'),
    end: require('../../../assets/exercises/One-Arm_Dumbbell_Row/1.jpg'),
  },
  'One-Legged_Cable_Kickback': {
    start: require('../../../assets/exercises/One-Legged_Cable_Kickback/0.jpg'),
    end: require('../../../assets/exercises/One-Legged_Cable_Kickback/1.jpg'),
  },
  Plank: {
    start: require('../../../assets/exercises/Plank/0.jpg'),
    end: require('../../../assets/exercises/Plank/1.jpg'),
  },
  Pullups: {
    start: require('../../../assets/exercises/Pullups/0.jpg'),
    end: require('../../../assets/exercises/Pullups/1.jpg'),
  },
  Romanian_Deadlift: {
    start: require('../../../assets/exercises/Romanian_Deadlift/0.jpg'),
    end: require('../../../assets/exercises/Romanian_Deadlift/1.jpg'),
  },
  'Seated_Bent-Over_Rear_Delt_Raise': {
    start: require('../../../assets/exercises/Seated_Bent-Over_Rear_Delt_Raise/0.jpg'),
    end: require('../../../assets/exercises/Seated_Bent-Over_Rear_Delt_Raise/1.jpg'),
  },
  Seated_Cable_Rows: {
    start: require('../../../assets/exercises/Seated_Cable_Rows/0.jpg'),
    end: require('../../../assets/exercises/Seated_Cable_Rows/1.jpg'),
  },
  Seated_Calf_Raise: {
    start: require('../../../assets/exercises/Seated_Calf_Raise/0.jpg'),
    end: require('../../../assets/exercises/Seated_Calf_Raise/1.jpg'),
  },
  Seated_Dumbbell_Press: {
    start: require('../../../assets/exercises/Seated_Dumbbell_Press/0.jpg'),
    end: require('../../../assets/exercises/Seated_Dumbbell_Press/1.jpg'),
  },
  Seated_Leg_Curl: {
    start: require('../../../assets/exercises/Seated_Leg_Curl/0.jpg'),
    end: require('../../../assets/exercises/Seated_Leg_Curl/1.jpg'),
  },
  Side_Bridge: {
    start: require('../../../assets/exercises/Side_Bridge/0.jpg'),
    end: require('../../../assets/exercises/Side_Bridge/1.jpg'),
  },
  Side_Lateral_Raise: {
    start: require('../../../assets/exercises/Side_Lateral_Raise/0.jpg'),
    end: require('../../../assets/exercises/Side_Lateral_Raise/1.jpg'),
  },
  Split_Squat_with_Dumbbells: {
    start: require('../../../assets/exercises/Split_Squat_with_Dumbbells/0.jpg'),
    end: require('../../../assets/exercises/Split_Squat_with_Dumbbells/1.jpg'),
  },
  Standing_Biceps_Cable_Curl: {
    start: require('../../../assets/exercises/Standing_Biceps_Cable_Curl/0.jpg'),
    end: require('../../../assets/exercises/Standing_Biceps_Cable_Curl/1.jpg'),
  },
  Standing_Calf_Raises: {
    start: require('../../../assets/exercises/Standing_Calf_Raises/0.jpg'),
    end: require('../../../assets/exercises/Standing_Calf_Raises/1.jpg'),
  },
  Standing_Military_Press: {
    start: require('../../../assets/exercises/Standing_Military_Press/0.jpg'),
    end: require('../../../assets/exercises/Standing_Military_Press/1.jpg'),
  },
  Standing_Overhead_Barbell_Triceps_Extension: {
    start: require('../../../assets/exercises/Standing_Overhead_Barbell_Triceps_Extension/0.jpg'),
    end: require('../../../assets/exercises/Standing_Overhead_Barbell_Triceps_Extension/1.jpg'),
  },
  'Step-up_with_Knee_Raise': {
    start: require('../../../assets/exercises/Step-up_with_Knee_Raise/0.jpg'),
    end: require('../../../assets/exercises/Step-up_with_Knee_Raise/1.jpg'),
  },
  'Straight-Arm_Pulldown': {
    start: require('../../../assets/exercises/Straight-Arm_Pulldown/0.jpg'),
    end: require('../../../assets/exercises/Straight-Arm_Pulldown/1.jpg'),
  },
  Thigh_Abductor: {
    start: require('../../../assets/exercises/Thigh_Abductor/0.jpg'),
    end: require('../../../assets/exercises/Thigh_Abductor/1.jpg'),
  },
  Tricep_Dumbbell_Kickback: {
    start: require('../../../assets/exercises/Tricep_Dumbbell_Kickback/0.jpg'),
    end: require('../../../assets/exercises/Tricep_Dumbbell_Kickback/1.jpg'),
  },
  Triceps_Pushdown: {
    start: require('../../../assets/exercises/Triceps_Pushdown/0.jpg'),
    end: require('../../../assets/exercises/Triceps_Pushdown/1.jpg'),
  },
  'Wide-Grip_Lat_Pulldown': {
    start: require('../../../assets/exercises/Wide-Grip_Lat_Pulldown/0.jpg'),
    end: require('../../../assets/exercises/Wide-Grip_Lat_Pulldown/1.jpg'),
  },
};
/**
 * Returns the two image URIs (0.jpg = start, 1.jpg = end) for an exercise,
 * or null if no open-source studio photo is mapped.
 *
 * The bundled photos in assets/exercises/ are used first so the app works
 * without a network connection; the free-exercise-db URL is only a fallback
 * for ids that have no local asset (or when asset resolution fails).
 */
export function getExerciseImageUrls(exerciseName: string): ExerciseImageUrls | null {
  const key = normalizeKey(exerciseName);
  const dbId = EXERCISE_ID_MAP[key];
  if (!dbId) {
    return null;
  }

  const remoteStart = `${FREE_EXERCISE_DB_BASE_URL}/${dbId}/0.jpg`;
  const remoteEnd = `${FREE_EXERCISE_DB_BASE_URL}/${dbId}/1.jpg`;
  const local = LOCAL_EXERCISE_IMAGES[dbId];
  if (local) {
    return {
      start: resolveAssetUri(local.start) ?? remoteStart,
      end: resolveAssetUri(local.end) ?? remoteEnd,
      dbId,
    };
  }

  return {
    start: remoteStart,
    end: remoteEnd,
    dbId,
  };
}

function resolveAssetUri(asset: AssetModule): string | null {
  try {
    return Image.resolveAssetSource(asset)?.uri ?? null;
  } catch {
    // Asset resolution is not available on every platform/test environment;
    // the remote URL keeps the image reachable when it fails.
    return null;
  }
}

/**
 * Returns the single thumbnail URL for picker avatars, or null if not mapped.
 */
export function getExerciseThumbnailUrl(exerciseName: string): string | null {
  const urls = getExerciseImageUrls(exerciseName);
  return urls ? urls.start : null;
}
