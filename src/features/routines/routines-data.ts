export type ProgramLevel = 'beginner' | 'intermediate' | 'advanced';
export type ProgramGoal = 'hypertrophy' | 'strength' | 'general';
export type ProgramEquipment = 'gym' | 'dumbbell' | 'bodyweight';

export interface RoutineTemplate {
  id: string;
  name: string;
  subtitle: string;
  exerciseNames: string[];
  level: ProgramLevel;
  goal: ProgramGoal;
  equipment: ProgramEquipment;
}

export interface TrainingProgram {
  id: string;
  badgeTop: string;
  badgeBottom: string;
  title: string;
  level: ProgramLevel;
  goal: ProgramGoal;
  equipment: ProgramEquipment;
  routines: RoutineTemplate[];
}

export const LEVEL_FILTER_LABELS: Record<ProgramLevel | 'all', string> = {
  all: 'Nivel',
  beginner: 'Principiante',
  intermediate: 'Intermedio',
  advanced: 'Avanzado',
};

export const GOAL_FILTER_LABELS: Record<ProgramGoal | 'all', string> = {
  all: 'Objetivo',
  hypertrophy: 'Hipertrofia',
  strength: 'Fuerza',
  general: 'General',
};

export const EQUIPMENT_PROGRAM_LABELS: Record<ProgramEquipment | 'all', string> = {
  all: 'Equipamiento',
  gym: 'Gimnasio',
  dumbbell: 'Mancuerna',
  bodyweight: 'Peso corporal',
};

export const TRAINING_PROGRAMS: readonly TrainingProgram[] = [
  {
    id: 'ppl-beginner-gym',
    badgeTop: 'PUSH PULL',
    badgeBottom: 'LEGS',
    title: 'Empuje / Tirón / Pierna Principiante (Gimnasio)',
    level: 'beginner',
    goal: 'hypertrophy',
    equipment: 'gym',
    routines: [
      {
        id: 'ppl-beg-push',
        name: 'Día 1: Empuje',
        subtitle: 'Pecho, Hombros y Tríceps',
        exerciseNames: [
          'Press banca',
          'Press inclinado con mancuernas',
          'Elevaciones laterales',
          'Extensión de tríceps en polea',
        ],
        level: 'beginner',
        goal: 'hypertrophy',
        equipment: 'gym',
      },
      {
        id: 'ppl-beg-pull',
        name: 'Día 2: Tirón',
        subtitle: 'Espalda y Bíceps',
        exerciseNames: ['Jalón al pecho', 'Remo en polea baja', 'Face pull', 'Curl con barra EZ'],
        level: 'beginner',
        goal: 'hypertrophy',
        equipment: 'gym',
      },
      {
        id: 'ppl-beg-legs',
        name: 'Día 3: Pierna',
        subtitle: 'Cuádriceps, Isquiotibiales y Gemelos',
        exerciseNames: [
          'Sentadilla trasera',
          'Peso muerto rumano',
          'Prensa 45',
          'Curl femoral acostado',
          'Elevación de gemelos de pie',
        ],
        level: 'beginner',
        goal: 'hypertrophy',
        equipment: 'gym',
      },
    ],
  },
  {
    id: 'full-body-intermediate-gym',
    badgeTop: 'FULL',
    badgeBottom: 'BODY',
    title: 'Cuerpo Completo Intermedio (Gimnasio)',
    level: 'intermediate',
    goal: 'general',
    equipment: 'gym',
    routines: [
      {
        id: 'fb-int-a',
        name: 'Full Body A',
        subtitle: 'Foco Sentadilla y Empuje Horizontal',
        exerciseNames: ['Sentadilla trasera', 'Press banca', 'Remo con barra', 'Plancha'],
        level: 'intermediate',
        goal: 'general',
        equipment: 'gym',
      },
      {
        id: 'fb-int-b',
        name: 'Full Body B',
        subtitle: 'Foco Bisagra de Cadera y Empuje Vertical',
        exerciseNames: ['Peso muerto rumano', 'Press militar de pie', 'Dominadas', 'Curl alterno'],
        level: 'intermediate',
        goal: 'general',
        equipment: 'gym',
      },
      {
        id: 'fb-int-c',
        name: 'Full Body C',
        subtitle: 'Foco Unilateral e Hipertrofia',
        exerciseNames: [
          'Prensa 45',
          'Press inclinado con mancuernas',
          'Remo en polea baja',
          'Hip thrust',
        ],
        level: 'intermediate',
        goal: 'general',
        equipment: 'gym',
      },
    ],
  },
  {
    id: 'ppl-intermediate-gym',
    badgeTop: 'PUSH PULL',
    badgeBottom: 'LEGS',
    title: 'Empuje / Tirón / Pierna Intermedio (Gimnasio)',
    level: 'intermediate',
    goal: 'hypertrophy',
    equipment: 'gym',
    routines: [
      {
        id: 'ppl-int-push',
        name: 'Empuje Pesado',
        subtitle: 'Pectoral, Deltoides y Tríceps',
        exerciseNames: [
          'Press banca',
          'Press militar sentado',
          'Fondos en paralelas',
          'Elevaciones laterales',
          'Press francés',
        ],
        level: 'intermediate',
        goal: 'hypertrophy',
        equipment: 'gym',
      },
      {
        id: 'ppl-int-pull',
        name: 'Tirón Hipertrofia',
        subtitle: 'Dorsales, Espalda Alta y Bíceps',
        exerciseNames: [
          'Dominadas',
          'Remo Pendlay',
          'Pull over en polea',
          'Pájaros',
          'Curl inclinado',
        ],
        level: 'intermediate',
        goal: 'hypertrophy',
        equipment: 'gym',
      },
      {
        id: 'ppl-int-legs',
        name: 'Pierna Completa',
        subtitle: 'Cadena Anterior y Posterior',
        exerciseNames: [
          'Sentadilla trasera',
          'Peso muerto rumano',
          'Sentadilla búlgara',
          'Curl femoral sentado',
          'Elevación de gemelos sentado',
        ],
        level: 'intermediate',
        goal: 'hypertrophy',
        equipment: 'gym',
      },
    ],
  },
  {
    id: 'upper-lower-strength-gym',
    badgeTop: 'UPPER',
    badgeBottom: 'LOWER',
    title: 'Torso / Pierna Fuerza (Gimnasio)',
    level: 'advanced',
    goal: 'strength',
    equipment: 'gym',
    routines: [
      {
        id: 'ul-torso-a',
        name: 'Torso A',
        subtitle: 'Fuerza de Banca y Remo',
        exerciseNames: [
          'Press banca',
          'Remo con barra',
          'Press militar de pie',
          'Dominadas supinas',
        ],
        level: 'advanced',
        goal: 'strength',
        equipment: 'gym',
      },
      {
        id: 'ul-pierna-a',
        name: 'Pierna A',
        subtitle: 'Fuerza de Sentadilla',
        exerciseNames: [
          'Sentadilla trasera',
          'Peso muerto rumano',
          'Prensa 45',
          'Elevación de gemelos de pie',
        ],
        level: 'advanced',
        goal: 'strength',
        equipment: 'gym',
      },
      {
        id: 'ul-torso-b',
        name: 'Torso B',
        subtitle: 'Fuerza Militar y Dominadas',
        exerciseNames: [
          'Press militar de pie',
          'Dominadas',
          'Press banca inclinado',
          'Press cerrado',
        ],
        level: 'advanced',
        goal: 'strength',
        equipment: 'gym',
      },
      {
        id: 'ul-pierna-b',
        name: 'Pierna B',
        subtitle: 'Fuerza de Peso Muerto',
        exerciseNames: [
          'Peso muerto convencional',
          'Sentadilla frontal',
          'Hip thrust',
          'Rueda abdominal',
        ],
        level: 'advanced',
        goal: 'strength',
        equipment: 'gym',
      },
    ],
  },
  {
    id: 'home-dumbbell-program',
    badgeTop: 'HOME',
    badgeBottom: 'DUMBBELL',
    title: 'Mancuernas en Casa (Mancuerna)',
    level: 'beginner',
    goal: 'hypertrophy',
    equipment: 'dumbbell',
    routines: [
      {
        id: 'db-push',
        name: 'Empuje Mancuernas',
        subtitle: 'Pecho, Hombros y Tríceps con Mancuernas',
        exerciseNames: [
          'Press plano con mancuernas',
          'Press Arnold',
          'Elevaciones laterales',
          'Extensión sobre la cabeza',
        ],
        level: 'beginner',
        goal: 'hypertrophy',
        equipment: 'dumbbell',
      },
      {
        id: 'db-pull',
        name: 'Tirón Mancuernas',
        subtitle: 'Espalda, Deltoides Posterior y Bíceps',
        exerciseNames: ['Remo con mancuerna', 'Pájaros', 'Curl alterno', 'Curl martillo'],
        level: 'beginner',
        goal: 'hypertrophy',
        equipment: 'dumbbell',
      },
      {
        id: 'db-legs',
        name: 'Pierna Mancuernas',
        subtitle: 'Pierna y Agarre en Casa',
        exerciseNames: [
          'Sentadilla goblet',
          'Sentadilla búlgara',
          'Zancadas caminando',
          'Paseo del granjero',
        ],
        level: 'beginner',
        goal: 'hypertrophy',
        equipment: 'dumbbell',
      },
    ],
  },
  {
    id: 'bodyweight-calisthenics',
    badgeTop: 'BODY',
    badgeBottom: 'WEIGHT',
    title: 'Calistenia Base (Peso corporal)',
    level: 'beginner',
    goal: 'general',
    equipment: 'bodyweight',
    routines: [
      {
        id: 'bw-upper',
        name: 'Tren Superior',
        subtitle: 'Dominadas y Fondos',
        exerciseNames: ['Dominadas', 'Fondos en paralelas', 'Dominadas supinas', 'Fondos en banco'],
        level: 'beginner',
        goal: 'general',
        equipment: 'bodyweight',
      },
      {
        id: 'bw-lower-core',
        name: 'Tren Inferior y Core',
        subtitle: 'Glúteos y Estabilidad Abdominal',
        exerciseNames: [
          'Puente de glúteo',
          'Plancha',
          'Plancha lateral',
          'Elevación de piernas colgado',
        ],
        level: 'beginner',
        goal: 'general',
        equipment: 'bodyweight',
      },
      {
        id: 'bw-full',
        name: 'Circuito Completo',
        subtitle: 'Control Corporal Total',
        exerciseNames: ['Dominadas', 'Fondos en paralelas', 'Puente de glúteo', 'Plancha'],
        level: 'beginner',
        goal: 'general',
        equipment: 'bodyweight',
      },
    ],
  },
];

let savedRoutinesStore: RoutineTemplate[] = [];

export function getSavedRoutines(): RoutineTemplate[] {
  return [...savedRoutinesStore];
}

export function saveRoutineTemplate(routine: RoutineTemplate): RoutineTemplate[] {
  const exists = savedRoutinesStore.some((item) => item.id === routine.id);
  if (!exists) {
    savedRoutinesStore = [...savedRoutinesStore, routine];
  }
  return getSavedRoutines();
}

export function createCustomRoutine(input: {
  name: string;
  exerciseNames: string[];
}): RoutineTemplate {
  const trimmedName = input.name.trim() || 'Rutina personalizada';
  const routine: RoutineTemplate = {
    id: `custom-routine-${Date.now()}`,
    name: trimmedName,
    subtitle: `${input.exerciseNames.length} ejercicios`,
    exerciseNames: input.exerciseNames,
    level: 'intermediate',
    goal: 'hypertrophy',
    equipment: 'gym',
  };
  savedRoutinesStore = [routine, ...savedRoutinesStore];
  return routine;
}

export function resetSavedRoutinesForTesting(): void {
  savedRoutinesStore = [];
}

function normalizeExerciseKey(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/\bde\b/g, '')
    .replace(/\s+/g, ' ');
}

/** Only the capabilities this function needs, so callers and tests can pass a narrow port. */
interface RoutineExercisePort {
  listAll(): Promise<{ id: string; name: string }[]>;
}

interface RoutineSessionPort {
  getActiveSession(): Promise<{ id: string } | null>;
  addExerciseToSession(sessionId: string, exerciseId: string): Promise<unknown>;
}

export interface RoutinePorts {
  exercise: RoutineExercisePort;
  session: RoutineSessionPort;
}

export type ApplyRoutineStatus = 'applied' | 'no-active-session';

export interface ApplyRoutineResult {
  status: ApplyRoutineStatus;
  added: number;
  skipped: string[];
}

/**
 * Fills the active session with the routine's exercises, in order.
 *
 * It never starts a session and never substitutes a name it could not match:
 * the caller decides what to do with `skipped`, so a catalogue that drifts
 * degrades visibly instead of silently logging the wrong exercise.
 */
export async function applyRoutineToActiveSession(
  repositories: RoutinePorts,
  routine: RoutineTemplate,
): Promise<ApplyRoutineResult> {
  const activeSession = await repositories.session.getActiveSession();
  if (!activeSession) {
    return { status: 'no-active-session', added: 0, skipped: [] };
  }

  const catalogue = await repositories.exercise.listAll();
  const byKey = new Map<string, string>();
  for (const item of catalogue) {
    const key = normalizeExerciseKey(item.name);
    if (!byKey.has(key)) {
      byKey.set(key, item.id);
    }
  }

  let added = 0;
  const skipped: string[] = [];

  for (const targetName of routine.exerciseNames) {
    const matchedId = byKey.get(normalizeExerciseKey(targetName));

    if (matchedId) {
      await repositories.session.addExerciseToSession(activeSession.id, matchedId);
      added += 1;
    } else {
      skipped.push(targetName);
    }
  }

  return { status: 'applied', added, skipped };
}
