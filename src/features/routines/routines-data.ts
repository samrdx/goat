import type { RoutineEquipment, RoutineGoal, RoutineLevel } from '@/domain/routine';

export type ProgramLevel = RoutineLevel;
export type ProgramGoal = RoutineGoal;
export type ProgramEquipment = RoutineEquipment;

export interface RoutineTemplate {
  id: string;
  name: string;
  subtitle: string;
  exerciseNames: string[];
  level: ProgramLevel;
  goal: ProgramGoal;
  equipment: ProgramEquipment;
}

export interface ProgramSource {
  /** Who the split or program comes from. Required: no anonymous programs. */
  label: string;
  /** Verified canonical link, when the source lives on the web. */
  url?: string;
}

export interface TrainingProgram {
  id: string;
  badgeTop: string;
  badgeBottom: string;
  title: string;
  level: ProgramLevel;
  goal: ProgramGoal;
  equipment: ProgramEquipment;
  source: ProgramSource;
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
    source: { label: 'Reparto propio (Goat)' },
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
    source: { label: 'Reparto propio (Goat)' },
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
    source: { label: 'Reparto propio (Goat)' },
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
    source: { label: 'Reparto propio (Goat)' },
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
    source: { label: 'Reparto propio (Goat)' },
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
    source: { label: 'Reparto propio (Goat)' },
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
  {
    id: 'starting-strength-novice',
    badgeTop: 'STARTING',
    badgeBottom: 'STRENGTH',
    title: 'Starting Strength Novato (Gimnasio)',
    level: 'beginner',
    goal: 'strength',
    equipment: 'gym',
    source: {
      label:
        'Mark Rippetoe y Andy Baker — Starting Strength: Basic Barbell Training, 3ª ed. (2011)',
    },
    routines: [
      {
        id: 'ss-day-a',
        name: 'Día A',
        subtitle: 'Sentadilla, press y peso muerto',
        exerciseNames: ['Sentadilla trasera', 'Press banca', 'Peso muerto convencional'],
        level: 'beginner',
        goal: 'strength',
        equipment: 'gym',
      },
      {
        id: 'ss-day-b',
        name: 'Día B',
        subtitle: 'Sentadilla, press militar y remo',
        exerciseNames: ['Sentadilla trasera', 'Press militar de pie', 'Remo con barra'],
        level: 'beginner',
        goal: 'strength',
        equipment: 'gym',
      },
    ],
  },
  {
    id: 'wendler-531',
    badgeTop: '5/3/1',
    badgeBottom: 'WENDLER',
    title: '5/3/1 de Wendler (Gimnasio)',
    level: 'intermediate',
    goal: 'strength',
    equipment: 'gym',
    source: {
      label: 'Jim Wendler — 5/3/1: The Simplest and Most Effective Training System (2009)',
      url: 'https://www.jimwendler.com/',
    },
    routines: [
      {
        id: 'w531-press',
        name: 'Día 1: Press militar',
        subtitle: 'Press de pie y asistencia de empuje',
        exerciseNames: ['Press militar de pie', 'Fondos en paralelas', 'Jalón al pecho', 'Plancha'],
        level: 'intermediate',
        goal: 'strength',
        equipment: 'gym',
      },
      {
        id: 'w531-deadlift',
        name: 'Día 2: Peso muerto',
        subtitle: 'Bisagra de cadera y core',
        exerciseNames: ['Peso muerto convencional', 'Curl femoral acostado', 'Plancha lateral'],
        level: 'intermediate',
        goal: 'strength',
        equipment: 'gym',
      },
      {
        id: 'w531-bench',
        name: 'Día 3: Press banca',
        subtitle: 'Empuje horizontal y tracción',
        exerciseNames: ['Press banca', 'Remo con barra', 'Extensión de tríceps en polea'],
        level: 'intermediate',
        goal: 'strength',
        equipment: 'gym',
      },
      {
        id: 'w531-squat',
        name: 'Día 4: Sentadilla',
        subtitle: 'Pierna y bíceps',
        exerciseNames: ['Sentadilla trasera', 'Prensa 45', 'Curl con barra'],
        level: 'intermediate',
        goal: 'strength',
        equipment: 'gym',
      },
    ],
  },
  {
    id: 'phat-norton',
    badgeTop: 'PHAT',
    badgeBottom: 'NORTON',
    title: 'PHAT de Layne Norton (Gimnasio)',
    level: 'intermediate',
    goal: 'hypertrophy',
    equipment: 'gym',
    source: {
      label: 'Layne Norton, PhD — PHAT: Power Hypertrophy Adaptive Training (2011)',
      url: 'https://www.biolayne.com/',
    },
    routines: [
      {
        id: 'phat-upper-power',
        name: 'Día 1: Tren superior potencia',
        subtitle: 'Fuerza de empuje y tracción',
        exerciseNames: [
          'Press banca',
          'Remo con barra',
          'Press militar de pie',
          'Dominadas',
          'Fondos en paralelas',
          'Curl con barra',
          'Extensión de tríceps en polea',
        ],
        level: 'intermediate',
        goal: 'hypertrophy',
        equipment: 'gym',
      },
      {
        id: 'phat-lower-power',
        name: 'Día 2: Tren inferior potencia',
        subtitle: 'Fuerza de pierna',
        exerciseNames: [
          'Sentadilla trasera',
          'Peso muerto rumano',
          'Prensa 45',
          'Curl femoral acostado',
          'Elevación de gemelos de pie',
        ],
        level: 'intermediate',
        goal: 'hypertrophy',
        equipment: 'gym',
      },
      {
        id: 'phat-back-shoulders',
        name: 'Día 3: Espalda y hombros',
        subtitle: 'Volumen de tracción',
        exerciseNames: [
          'Remo en polea baja',
          'Jalón al pecho',
          'Remo con mancuerna',
          'Face pull',
          'Elevaciones laterales',
          'Curl con barra EZ',
        ],
        level: 'intermediate',
        goal: 'hypertrophy',
        equipment: 'gym',
      },
      {
        id: 'phat-lower-hyper',
        name: 'Día 4: Pierna hipertrofia',
        subtitle: 'Volumen unilateral y femoral',
        exerciseNames: [
          'Sentadilla búlgara',
          'Extensión de cuádriceps',
          'Curl femoral sentado',
          'Elevación de gemelos sentado',
        ],
        level: 'intermediate',
        goal: 'hypertrophy',
        equipment: 'gym',
      },
      {
        id: 'phat-chest-arms',
        name: 'Día 5: Pecho y brazos',
        subtitle: 'Volumen de empuje y bíceps',
        exerciseNames: [
          'Press banca inclinado',
          'Peck deck',
          'Press Arnold',
          'Curl martillo',
          'Press francés',
        ],
        level: 'intermediate',
        goal: 'hypertrophy',
        equipment: 'gym',
      },
    ],
  },
  {
    id: 'upper-lower-helms',
    badgeTop: 'UPPER',
    badgeBottom: 'LOWER',
    title: 'Tren Superior / Inferior 4 Días (Gimnasio)',
    level: 'intermediate',
    goal: 'hypertrophy',
    equipment: 'gym',
    source: {
      label:
        'Eric Helms, Andrea Valdez y Andy Morgan — The Muscle and Strength Pyramid: Training (2018)',
    },
    routines: [
      {
        id: 'ul-upper-a',
        name: 'Día 1: Tren superior A',
        subtitle: 'Empuje y tracción pesados',
        exerciseNames: [
          'Press banca',
          'Remo con barra',
          'Press militar de pie',
          'Dominadas',
          'Elevaciones laterales',
          'Curl con barra',
        ],
        level: 'intermediate',
        goal: 'hypertrophy',
        equipment: 'gym',
      },
      {
        id: 'ul-lower-a',
        name: 'Día 2: Tren inferior A',
        subtitle: 'Cuádriceps dominante',
        exerciseNames: [
          'Sentadilla trasera',
          'Peso muerto rumano',
          'Zancadas caminando',
          'Elevación de gemelos de pie',
          'Plancha',
        ],
        level: 'intermediate',
        goal: 'hypertrophy',
        equipment: 'gym',
      },
      {
        id: 'ul-upper-b',
        name: 'Día 3: Tren superior B',
        subtitle: 'Volumen de pecho y espalda',
        exerciseNames: [
          'Press banca inclinado',
          'Remo en polea baja',
          'Press plano con mancuernas',
          'Fondos en paralelas',
          'Pájaros',
          'Extensión de tríceps en polea',
        ],
        level: 'intermediate',
        goal: 'hypertrophy',
        equipment: 'gym',
      },
      {
        id: 'ul-lower-b',
        name: 'Día 4: Tren inferior B',
        subtitle: 'Cadena posterior y glúteo',
        exerciseNames: [
          'Peso muerto convencional',
          'Prensa 45',
          'Curl femoral acostado',
          'Hip thrust',
          'Rueda abdominal',
        ],
        level: 'intermediate',
        goal: 'hypertrophy',
        equipment: 'gym',
      },
    ],
  },
  {
    id: 'arnold-split',
    badgeTop: 'ARNOLD',
    badgeBottom: 'SPLIT',
    title: 'División de Arnold 6 Días (Gimnasio)',
    level: 'advanced',
    goal: 'hypertrophy',
    equipment: 'gym',
    source: {
      label: 'Arnold Schwarzenegger — The New Encyclopedia of Modern Bodybuilding (1998)',
    },
    routines: [
      {
        id: 'arn-chest-back-a',
        name: 'Día 1: Pecho y espalda A',
        subtitle: 'Pectoral y tracción horizontal',
        exerciseNames: ['Press banca', 'Aperturas con mancuernas', 'Dominadas', 'Remo con barra'],
        level: 'advanced',
        goal: 'hypertrophy',
        equipment: 'gym',
      },
      {
        id: 'arn-shoulders-arms-a',
        name: 'Día 2: Hombros y brazos A',
        subtitle: 'Deltoides, bíceps y tríceps',
        exerciseNames: [
          'Press militar sentado',
          'Elevaciones laterales',
          'Curl con barra',
          'Press francés',
        ],
        level: 'advanced',
        goal: 'hypertrophy',
        equipment: 'gym',
      },
      {
        id: 'arn-legs-a',
        name: 'Día 3: Piernas A',
        subtitle: 'Cuádriceps y femoral',
        exerciseNames: [
          'Sentadilla trasera',
          'Prensa 45',
          'Curl femoral acostado',
          'Elevación de gemelos de pie',
        ],
        level: 'advanced',
        goal: 'hypertrophy',
        equipment: 'gym',
      },
      {
        id: 'arn-chest-back-b',
        name: 'Día 4: Pecho y espalda B',
        subtitle: 'Pectoral superior y tracción vertical',
        exerciseNames: [
          'Press banca inclinado',
          'Peck deck',
          'Jalón al pecho',
          'Remo con mancuerna',
        ],
        level: 'advanced',
        goal: 'hypertrophy',
        equipment: 'gym',
      },
      {
        id: 'arn-shoulders-arms-b',
        name: 'Día 5: Hombros y brazos B',
        subtitle: 'Deltoides posterior y braquial',
        exerciseNames: ['Press Arnold', 'Pájaros', 'Curl inclinado', 'Extensión sobre la cabeza'],
        level: 'advanced',
        goal: 'hypertrophy',
        equipment: 'gym',
      },
      {
        id: 'arn-legs-b',
        name: 'Día 6: Piernas B',
        subtitle: 'Unilateral y glúteo',
        exerciseNames: [
          'Sentadilla frontal',
          'Zancadas caminando',
          'Curl femoral sentado',
          'Elevación de gemelos sentado',
        ],
        level: 'advanced',
        goal: 'hypertrophy',
        equipment: 'gym',
      },
    ],
  },
  {
    id: 'candito-linear',
    badgeTop: 'CANDITO',
    badgeBottom: 'LINEAR',
    title: 'Candito Linear (Gimnasio)',
    level: 'intermediate',
    goal: 'strength',
    equipment: 'gym',
    source: {
      label: 'Jonnie Candito — Candito Linear Program',
      url: 'https://www.canditotraininghq.com/',
    },
    routines: [
      {
        id: 'cl-lower-strength',
        name: 'Día 1: Tren inferior fuerza',
        subtitle: 'Sentadilla y peso muerto',
        exerciseNames: ['Sentadilla trasera', 'Peso muerto convencional', 'Curl femoral acostado'],
        level: 'intermediate',
        goal: 'strength',
        equipment: 'gym',
      },
      {
        id: 'cl-upper-strength',
        name: 'Día 2: Tren superior fuerza',
        subtitle: 'Press banca y remo',
        exerciseNames: ['Press banca', 'Remo con barra', 'Press militar de pie'],
        level: 'intermediate',
        goal: 'strength',
        equipment: 'gym',
      },
      {
        id: 'cl-lower-hyper',
        name: 'Día 3: Tren inferior hipertrofia',
        subtitle: 'Cuádriceps y glúteo',
        exerciseNames: [
          'Sentadilla frontal',
          'Extensión de cuádriceps',
          'Hip thrust',
          'Elevación de gemelos sentado',
        ],
        level: 'intermediate',
        goal: 'strength',
        equipment: 'gym',
      },
      {
        id: 'cl-upper-hyper',
        name: 'Día 4: Tren superior hipertrofia',
        subtitle: 'Volumen de empuje y tracción',
        exerciseNames: [
          'Press inclinado con mancuernas',
          'Remo con mancuerna',
          'Elevaciones laterales',
          'Curl alterno',
          'Extensión de tríceps en polea',
        ],
        level: 'intermediate',
        goal: 'strength',
        equipment: 'gym',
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
