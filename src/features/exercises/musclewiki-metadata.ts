import type { Equipment, Exercise, MuscleGroup } from '@/domain/types';

export type ForceLabel = 'Empuje' | 'Tirón' | 'Isométrico';
export type MechanicLabel = 'Compuesto' | 'Aislamiento';
export type DifficultyLabel = 'Principiante' | 'Intermedio' | 'Avanzado';
export type GripLabel = 'Prono' | 'Supino' | 'Neutro' | 'Estándar';

export interface ExerciseMetadata {
  forceLabel: ForceLabel;
  mechanicLabel: MechanicLabel;
  difficultyLabel: DifficultyLabel;
  gripLabel: GripLabel;
  secondaryMuscles: MuscleGroup[];
  steps: string[];
}

function normalizeName(name: string): string {
  return name.trim().toLowerCase();
}

const CATALOGUE_METADATA: Record<string, ExerciseMetadata> = {
  // === CHEST ===
  'press banca': {
    forceLabel: 'Empuje',
    mechanicLabel: 'Compuesto',
    difficultyLabel: 'Intermedio',
    gripLabel: 'Prono',
    secondaryMuscles: ['triceps', 'shoulders'],
    steps: [
      'Recostate sobre el banco plano con los pies firmes en el suelo y las escápulas retraídas.',
      'Tomá la barra con un agarre prono ligeramente más ancho que los hombros y sacala del rack.',
      'Bajá la barra de forma controlada hasta tocar la línea media del pecho con los codos a 45°.',
      'Empujá la barra hacia arriba hasta extender los brazos manteniendo los glúteos apoyados.',
    ],
  },
  'press de banca': {
    forceLabel: 'Empuje',
    mechanicLabel: 'Compuesto',
    difficultyLabel: 'Intermedio',
    gripLabel: 'Prono',
    secondaryMuscles: ['triceps', 'shoulders'],
    steps: [
      'Recostate sobre el banco plano con los pies firmes en el suelo y las escápulas retraídas.',
      'Tomá la barra con un agarre prono ligeramente más ancho que los hombros y sacala del rack.',
      'Bajá la barra de forma controlada hasta tocar la línea media del pecho con los codos a 45°.',
      'Empujá la barra hacia arriba hasta extender los brazos manteniendo los glúteos apoyados.',
    ],
  },
  'press banca inclinado': {
    forceLabel: 'Empuje',
    mechanicLabel: 'Compuesto',
    difficultyLabel: 'Intermedio',
    gripLabel: 'Prono',
    secondaryMuscles: ['shoulders', 'triceps'],
    steps: [
      'Ajustá el banco a 30°–45° y apoyá la espalda alta con las escápulas retraídas.',
      'Desmontá la barra con agarre prono y posicionala sobre la parte superior del pecho.',
      'Descendé la barra de forma controlada hacia la clavícula manteniendo las muñecas firmes.',
      'Empujá en línea recta hacia arriba enfatizando la porción clavicular del pectoral.',
    ],
  },
  'press plano con mancuernas': {
    forceLabel: 'Empuje',
    mechanicLabel: 'Compuesto',
    difficultyLabel: 'Principiante',
    gripLabel: 'Prono',
    secondaryMuscles: ['triceps', 'shoulders'],
    steps: [
      'Acostate en el banco plano sosteniendo una mancuerna en cada mano a la altura del pecho.',
      'Mantené los omóplatos juntos y los pies apoyados con firmeza en el piso.',
      'Empujá las mancuernas hacia el techo convergiendo suavemente sin chocarlas.',
      'Bajá con control hasta sentir un estiramiento profundo en el pectoral.',
    ],
  },
  'press inclinado con mancuernas': {
    forceLabel: 'Empuje',
    mechanicLabel: 'Compuesto',
    difficultyLabel: 'Principiante',
    gripLabel: 'Prono',
    secondaryMuscles: ['shoulders', 'triceps'],
    steps: [
      'Colocá el respaldo del banco a 30° y llevá las mancuernas a la altura de los hombros.',
      'Empujá ambas mancuernas de manera simultánea manteniendo los codos levemente adelantados.',
      'Pausá un instante arriba contrayendo el haz clavicular del pecho.',
      'Descendé en 2 segundos manteniendo la tensión constante.',
    ],
  },
  'aperturas con mancuernas': {
    forceLabel: 'Empuje',
    mechanicLabel: 'Aislamiento',
    difficultyLabel: 'Principiante',
    gripLabel: 'Neutro',
    secondaryMuscles: ['shoulders'],
    steps: [
      'Recostate en el banco plano con las mancuernas enfrentadas en agarre neutro sobre el pecho.',
      'Flexioná levemente los codos y mantené ese ángulo fijo durante todo el recorrido.',
      'Abrí los brazos en un arco amplio hasta que los codos lleguen a la línea del torso.',
      'Cerrá el arco apretando los pectorales como si abrazaras un árbol.',
    ],
  },
  'peck deck': {
    forceLabel: 'Empuje',
    mechanicLabel: 'Aislamiento',
    difficultyLabel: 'Principiante',
    gripLabel: 'Neutro',
    secondaryMuscles: ['shoulders'],
    steps: [
      'Ajustá el asiento para que los agarres queden a la altura media del pecho.',
      'Apoyá toda la espalda contra el respaldo y tomá los manerales con los codos semiflexionados.',
      'Juntá los brazos al frente apretando el pectoral durante 1 segundo.',
      'Retorná despacio sin dejar que las placas choquen entre sí.',
    ],
  },
  'fondos en paralelas': {
    forceLabel: 'Empuje',
    mechanicLabel: 'Compuesto',
    difficultyLabel: 'Intermedio',
    gripLabel: 'Neutro',
    secondaryMuscles: ['triceps', 'shoulders'],
    steps: [
      'Sujetate de las barras paralelas con agarre neutro y suspendé el cuerpo con brazos extendidos.',
      'Incliná levemente el torso hacia adelante para enfatizar el reclutamiento del pecho.',
      'Bajá flexionando los codos hasta que los hombros queden a la altura de los codos.',
      'Empujá con fuerza hasta volver a la extensión completa sin bloquear bruscamente.',
    ],
  },

  // === BACK ===
  dominadas: {
    forceLabel: 'Tirón',
    mechanicLabel: 'Compuesto',
    difficultyLabel: 'Intermedio',
    gripLabel: 'Prono',
    secondaryMuscles: ['biceps', 'forearms', 'core'],
    steps: [
      'Colgate de la barra fija con agarre prono más ancho que el ancho de hombros.',
      'Deprimí las escápulas antes de iniciar la flexión de los codos.',
      'Traccioná llevando el pecho hacia la barra hasta superar la barbilla.',
      'Bajá de forma controlada hasta extender los brazos por completo.',
    ],
  },
  'dominadas supinas': {
    forceLabel: 'Tirón',
    mechanicLabel: 'Compuesto',
    difficultyLabel: 'Intermedio',
    gripLabel: 'Supino',
    secondaryMuscles: ['biceps', 'forearms'],
    steps: [
      'Tomá la barra con las palmas mirando hacia vos al ancho de los hombros.',
      'Activá el abdomen y tirá llevando los codos hacia abajo y atrás.',
      'Subí hasta que el mentón pase la barra contrayendo dorsales y bíceps.',
      'Descendé lentamente evitando el balanceo de las piernas.',
    ],
  },
  'remo con barra': {
    forceLabel: 'Tirón',
    mechanicLabel: 'Compuesto',
    difficultyLabel: 'Intermedio',
    gripLabel: 'Prono',
    secondaryMuscles: ['biceps', 'hamstrings', 'core'],
    steps: [
      'Parate con los pies al ancho de caderas e incliná el torso a 45° con la espalda neutra.',
      'Sujetá la barra con agarre prono y dejala colgar a la altura de las rodillas.',
      'Traccioná la barra hacia la parte baja del abdomen juntando las escápulas.',
      'Bajá la barra bajo control manteniendo la cadera estable.',
    ],
  },
  'remo pendlay': {
    forceLabel: 'Tirón',
    mechanicLabel: 'Compuesto',
    difficultyLabel: 'Avanzado',
    gripLabel: 'Prono',
    secondaryMuscles: ['biceps', 'hamstrings', 'core'],
    steps: [
      'Posicioná el torso paralelo al suelo con la barra descansando completamente en el piso.',
      'Activá el core y tirá de forma explosiva hacia la boca del estómago.',
      'Apretá la espalda alta en el punto máximo sin levantar el torso.',
      'Apoyá la barra totalmente en el suelo antes de iniciar la siguiente repetición.',
    ],
  },
  'peso muerto convencional': {
    forceLabel: 'Tirón',
    mechanicLabel: 'Compuesto',
    difficultyLabel: 'Avanzado',
    gripLabel: 'Prono',
    secondaryMuscles: ['glutes', 'hamstrings', 'quads', 'forearms'],
    steps: [
      'Ubicá los pies debajo de la barra con las tibias a pocos centímetros del acero.',
      'Tomá la barra por fuera de las piernas, tensá los dorsales y mantené la columna neutra.',
      'Empujá el suelo con las piernas mientras extendés rodillas y cadera al mismo tiempo.',
      'Bloqueá erguido apretando glúteos y descendé rozando los muslos con la barra.',
    ],
  },
  'peso muerto rumano': {
    forceLabel: 'Tirón',
    mechanicLabel: 'Compuesto',
    difficultyLabel: 'Intermedio',
    gripLabel: 'Prono',
    secondaryMuscles: ['glutes', 'back', 'forearms'],
    steps: [
      'Sostené la barra de pie con las rodillas destrabadas y los hombros hacia atrás.',
      'Llevá la cadera hacia atrás en bisagra deslizando la barra pegada a los muslos.',
      'Bajá hasta sentir máxima tensión en los isquiotibiales sin redondear la zona lumbar.',
      'Extendé la cadera contrayendo los glúteos para regresar a la posición inicial.',
    ],
  },
  'remo con mancuerna': {
    forceLabel: 'Tirón',
    mechanicLabel: 'Compuesto',
    difficultyLabel: 'Principiante',
    gripLabel: 'Neutro',
    secondaryMuscles: ['biceps', 'forearms'],
    steps: [
      'Apoyá una mano y una rodilla en el banco manteniendo la espalda plana.',
      'Tomá la mancuerna con el brazo libre completamente extendido hacia el piso.',
      'Llevá la mancuerna en arco hacia la cadera manteniendo el codo pegado al cuerpo.',
      'Descendé estirando el dorsal sin rotar excesivamente el tronco.',
    ],
  },
  'remo en polea baja': {
    forceLabel: 'Tirón',
    mechanicLabel: 'Compuesto',
    difficultyLabel: 'Principiante',
    gripLabel: 'Neutro',
    secondaryMuscles: ['biceps', 'forearms'],
    steps: [
      'Sentate frente a la polea con los pies en las plataformas y las rodillas semiflexionadas.',
      'Tomá el agarre estrecho con el pecho erguido y los hombros bajos.',
      'Traccioná el maneral hacia el abdomen juntando los omóplatos al final.',
      'Extendé los brazos con control sin perder la postura lumbar.',
    ],
  },
  'jalón al pecho': {
    forceLabel: 'Tirón',
    mechanicLabel: 'Compuesto',
    difficultyLabel: 'Principiante',
    gripLabel: 'Prono',
    secondaryMuscles: ['biceps', 'forearms'],
    steps: [
      'Ajustá las almohadillas sobre los muslos y sujetá la barra con agarre ancho prono.',
      'Incliná el torso levemente hacia atrás sacando pecho.',
      'Tirá de la barra hacia la parte superior del pecho dirigiendo los codos al suelo.',
      'Subí la barra lentamente hasta estirar por completo los dorsales.',
    ],
  },
  'face pull': {
    forceLabel: 'Tirón',
    mechanicLabel: 'Aislamiento',
    difficultyLabel: 'Principiante',
    gripLabel: 'Neutro',
    secondaryMuscles: ['shoulders'],
    steps: [
      'Colocá la polea a la altura del rostro con una soga doble.',
      'Tomá los extremos de la soga y da un paso atrás para tensar el cable.',
      'Tirá de la soga hacia la frente separando las manos y rotando los hombros hacia afuera.',
      'Sostené 1 segundo la contracción escapular y volvé despacio.',
    ],
  },
  'pull over en polea': {
    forceLabel: 'Tirón',
    mechanicLabel: 'Aislamiento',
    difficultyLabel: 'Principiante',
    gripLabel: 'Prono',
    secondaryMuscles: ['core', 'triceps'],
    steps: [
      'Parate frente a una polea alta con barra recta e incliná el torso 30°.',
      'Con los codos apenas flexionados, bajá la barra en arco hasta los muslos.',
      'Apretá los dorsales en el punto inferior manteniendo el abdomen firme.',
      'Subí los brazos controladamente hasta la altura de los ojos.',
    ],
  },

  // === SHOULDERS ===
  'press militar de pie': {
    forceLabel: 'Empuje',
    mechanicLabel: 'Compuesto',
    difficultyLabel: 'Intermedio',
    gripLabel: 'Prono',
    secondaryMuscles: ['triceps', 'core'],
    steps: [
      'Apoyá la barra sobre la parte frontal de los hombros con agarre apenas mayor al ancho biacromial.',
      'Contraé glúteos y abdomen para estabilizar toda la columna.',
      'Empujá la barra verticalmente pasando cerca del mentón hasta bloquear sobre la cabeza.',
      'Bajá la barra de forma controlada hasta volver a la clavícula.',
    ],
  },
  'press militar sentado': {
    forceLabel: 'Empuje',
    mechanicLabel: 'Compuesto',
    difficultyLabel: 'Principiante',
    gripLabel: 'Prono',
    secondaryMuscles: ['triceps'],
    steps: [
      'Sentate en un banco con respaldo a 85° y llevá las mancuernas a la altura de las orejas.',
      'Apoyá la espalda firme y mantené los antebrazos perpendiculares al suelo.',
      'Empujá las mancuernas hacia arriba hasta casi tocarlas sobre la cabeza.',
      'Descendé controladamente hasta que los codos formen un ángulo de 90°.',
    ],
  },
  'press arnold': {
    forceLabel: 'Empuje',
    mechanicLabel: 'Compuesto',
    difficultyLabel: 'Intermedio',
    gripLabel: 'Supino',
    secondaryMuscles: ['triceps'],
    steps: [
      'Iniciá sentado con las mancuernas frente al mentón y las palmas mirando hacia vos.',
      'Mientras empujás hacia arriba, abrí los codos y rotá las muñecas hasta agarre prono.',
      'Completá la extensión sobre la cabeza contrayendo los deltoides.',
      'Invertí el giro al bajar hasta volver a la posición inicial.',
    ],
  },
  'elevaciones laterales': {
    forceLabel: 'Empuje',
    mechanicLabel: 'Aislamiento',
    difficultyLabel: 'Principiante',
    gripLabel: 'Neutro',
    secondaryMuscles: ['forearms'],
    steps: [
      'Parate erguido con una mancuerna en cada mano a los lados de los muslos.',
      'Con los codos levemente flexionados, elevá los brazos hacia los costados.',
      'Subí hasta que los codos alcancen la línea de los hombros sin encoger el trapecio.',
      'Bajá lentamente resistiendo la gravedad.',
    ],
  },
  'elevaciones frontales': {
    forceLabel: 'Empuje',
    mechanicLabel: 'Aislamiento',
    difficultyLabel: 'Principiante',
    gripLabel: 'Prono',
    secondaryMuscles: ['chest'],
    steps: [
      'Sostené las mancuernas frente a los muslos con las palmas hacia abajo.',
      'Elevá los brazos rectos hacia adelante hasta la altura de los ojos.',
      'Mantené el torso quieto sin balancear la cadera.',
      'Descendé en 2 segundos controlando el peso.',
    ],
  },
  pájaros: {
    forceLabel: 'Tirón',
    mechanicLabel: 'Aislamiento',
    difficultyLabel: 'Principiante',
    gripLabel: 'Neutro',
    secondaryMuscles: ['back'],
    steps: [
      'Incliná el torso hacia adelante casi paralelo al piso con las rodillas semiflexionadas.',
      'Dejá colgar las mancuernas debajo del pecho con agarre neutro.',
      'Elevá los brazos hacia afuera enfocándote en el deltoides posterior.',
      'Bajá suavemente sin perder la inclinación del tronco.',
    ],
  },
  'elevación lateral en polea': {
    forceLabel: 'Empuje',
    mechanicLabel: 'Aislamiento',
    difficultyLabel: 'Intermedio',
    gripLabel: 'Neutro',
    secondaryMuscles: ['forearms'],
    steps: [
      'Parate de costado a la polea baja tomando el maneral con la mano más alejada.',
      'Elevá el brazo en un arco lateral manteniendo tensión continua desde el inicio.',
      'Frená al llegar a la horizontal del hombro.',
      'Controlá el retorno hasta cruzar levemente por delante de la cadera.',
    ],
  },

  // === BICEPS ===
  'curl con barra': {
    forceLabel: 'Tirón',
    mechanicLabel: 'Aislamiento',
    difficultyLabel: 'Principiante',
    gripLabel: 'Supino',
    secondaryMuscles: ['forearms'],
    steps: [
      'Sujetá la barra recta con agarre supino al ancho de los hombros.',
      'Pegá los codos a las costillas y mantené el pecho erguido.',
      'Flexioná los codos llevando la barra hacia los hombros apretando los bíceps.',
      'Bajá la barra de forma controlada hasta estirar los brazos.',
    ],
  },
  'curl con barra ez': {
    forceLabel: 'Tirón',
    mechanicLabel: 'Aislamiento',
    difficultyLabel: 'Principiante',
    gripLabel: 'Supino',
    secondaryMuscles: ['forearms'],
    steps: [
      'Tomá la barra EZ en los ángulos internos para proteger las muñecas.',
      'Mantené los codos fijos a los lados del torso sin adelantarlos.',
      'Subí la barra contrayendo con fuerza en la parte alta.',
      'Extendé los codos lentamente manteniendo la tensión.',
    ],
  },
  'curl alterno': {
    forceLabel: 'Tirón',
    mechanicLabel: 'Aislamiento',
    difficultyLabel: 'Principiante',
    gripLabel: 'Supino',
    secondaryMuscles: ['forearms'],
    steps: [
      'Sostené dos mancuernas a los costados con agarre neutro.',
      'Al subir un brazo, girá la muñeca en supinación para activar al máximo el bíceps.',
      'Apretá arriba durante 1 segundo y bajá antes de repetir con el otro brazo.',
      'Evitá impulsar el peso con la espalda baja.',
    ],
  },
  'curl martillo': {
    forceLabel: 'Tirón',
    mechanicLabel: 'Aislamiento',
    difficultyLabel: 'Principiante',
    gripLabel: 'Neutro',
    secondaryMuscles: ['forearms'],
    steps: [
      'Sujetá las mancuernas con las palmas enfrentadas durante todo el ejercicio.',
      'Flexioná los codos subiendo las pesas hacia los hombros.',
      'Contraé el braquial y el braquiorradial en el punto superior.',
      'Descendé de manera controlada sin balancear el cuerpo.',
    ],
  },
  'curl inclinado': {
    forceLabel: 'Tirón',
    mechanicLabel: 'Aislamiento',
    difficultyLabel: 'Intermedio',
    gripLabel: 'Supino',
    secondaryMuscles: ['forearms'],
    steps: [
      'Recostate en un banco a 45° dejando caer los brazos perpendicularmente al suelo.',
      'Con los hombros fijos atrás, flexioná los codos con las palmas hacia adelante.',
      'Sentí el estiramiento profundo de la cabeza larga del bíceps al bajar.',
      'Completá cada repetición sin adelantar los codos.',
    ],
  },
  'curl en polea': {
    forceLabel: 'Tirón',
    mechanicLabel: 'Aislamiento',
    difficultyLabel: 'Principiante',
    gripLabel: 'Supino',
    secondaryMuscles: ['forearms'],
    steps: [
      'Conectá una barra corta a la polea baja y tomala con agarre supino.',
      'Fijá los codos a los lados del torso y subí el maneral hacia el pecho.',
      'Mantené una pausa de 1 segundo en máxima contracción.',
      'Bajá resistiendo la tracción constante del cable.',
    ],
  },

  // === TRICEPS ===
  'press francés': {
    forceLabel: 'Empuje',
    mechanicLabel: 'Aislamiento',
    difficultyLabel: 'Intermedio',
    gripLabel: 'Prono',
    secondaryMuscles: ['forearms'],
    steps: [
      'Acostate en el banco plano sosteniendo la barra EZ sobre el pecho con brazos extendidos.',
      'Incliná levemente los brazos hacia atrás para mantener tensión constante.',
      'Flexioná únicamente los codos bajando la barra hacia la frente.',
      'Extendé los codos de vuelta sin abrirlos hacia los costados.',
    ],
  },
  'extensión de tríceps en polea': {
    forceLabel: 'Empuje',
    mechanicLabel: 'Aislamiento',
    difficultyLabel: 'Principiante',
    gripLabel: 'Prono',
    secondaryMuscles: ['forearms'],
    steps: [
      'Tomá la barra o soga de la polea alta y pegá los codos a los costados.',
      'Empujá hacia abajo hasta extender completamente los codos.',
      'Apretá los tríceps durante 1 segundo en el bloqueo inferior.',
      'Dejá subir el maneral hasta que los antebrazos pasen apenas los 90°.',
    ],
  },
  'extensión sobre la cabeza': {
    forceLabel: 'Empuje',
    mechanicLabel: 'Aislamiento',
    difficultyLabel: 'Principiante',
    gripLabel: 'Neutro',
    secondaryMuscles: ['shoulders'],
    steps: [
      'Sostené la mancuerna con ambas manos por encima de la cabeza.',
      'Bajá la carga por detrás de la nuca flexionando los codos y apuntándolos al techo.',
      'Estirá la cabeza larga del tríceps en el fondo del movimiento.',
      'Extendé con fuerza hasta volver a la posición inicial.',
    ],
  },
  'patada de tríceps': {
    forceLabel: 'Empuje',
    mechanicLabel: 'Aislamiento',
    difficultyLabel: 'Principiante',
    gripLabel: 'Neutro',
    secondaryMuscles: ['shoulders'],
    steps: [
      'Incliná el torso hacia adelante y fijá el brazo paralelo al suelo pegado al costado.',
      'Extendé el antebrazo hacia atrás hasta que el brazo quede totalmente recto.',
      'Pausá un instante en la contracción máxima.',
      'Regresá a 90° sin dejar caer el codo.',
    ],
  },
  'fondos en banco': {
    forceLabel: 'Empuje',
    mechanicLabel: 'Compuesto',
    difficultyLabel: 'Principiante',
    gripLabel: 'Prono',
    secondaryMuscles: ['chest', 'shoulders'],
    steps: [
      'Apoyá las manos en el borde del banco detrás de la espalda y extendé las piernas.',
      'Flexioná los codos descendiendo los glúteos cerca del banco.',
      'Detenete cuando los codos formen un ángulo de 90°.',
      'Empujá con las palmas para extender los brazos por completo.',
    ],
  },
  'press cerrado': {
    forceLabel: 'Empuje',
    mechanicLabel: 'Compuesto',
    difficultyLabel: 'Intermedio',
    gripLabel: 'Prono',
    secondaryMuscles: ['chest', 'shoulders'],
    steps: [
      'Recostate en el banco plano y tomá la barra con las manos al ancho de los hombros.',
      'Bajá la barra hacia la parte baja del esternón manteniendo los codos pegados al cuerpo.',
      'Empujá explosivamente concentrando la fuerza en los tríceps.',
      'Bloqueá arriba manteniendo las escápulas retraídas.',
    ],
  },

  // === QUADS ===
  'sentadilla trasera': {
    forceLabel: 'Empuje',
    mechanicLabel: 'Compuesto',
    difficultyLabel: 'Intermedio',
    gripLabel: 'Prono',
    secondaryMuscles: ['glutes', 'hamstrings', 'core'],
    steps: [
      'Apoyá la barra sobre los trapecios, separá los pies al ancho de hombros y activá el core.',
      'Iniciá el descenso flexionando cadera y rodillas en simultáneo con el pecho erguido.',
      'Bajá hasta que los muslos rompan la paralela con las rodillas alineadas a los pies.',
      'Empujá el piso con toda la planta del pie hasta volver a la posición erguida.',
    ],
  },
  'sentadilla frontal': {
    forceLabel: 'Empuje',
    mechanicLabel: 'Compuesto',
    difficultyLabel: 'Avanzado',
    gripLabel: 'Prono',
    secondaryMuscles: ['glutes', 'core', 'back'],
    steps: [
      'Apoyá la barra sobre los deltoides anteriores elevando bien los codos al frente.',
      'Descendé manteniendo el torso lo más vertical posible.',
      'Alcanzá profundidad completa conservando la tensión abdominal.',
      'Subí empujando los codos hacia arriba para no perder la verticalidad.',
    ],
  },
  'sentadilla búlgara': {
    forceLabel: 'Empuje',
    mechanicLabel: 'Compuesto',
    difficultyLabel: 'Intermedio',
    gripLabel: 'Neutro',
    secondaryMuscles: ['glutes', 'hamstrings'],
    steps: [
      'Apoyá el empeine del pie trasero sobre un banco y adelantá la pierna de trabajo.',
      'Sostené las mancuernas a los lados y flexioná la rodilla delantera de forma controlada.',
      'Bajá hasta que la rodilla trasera quede cerca del suelo.',
      'Empujá con el talón delantero para extender la pierna.',
    ],
  },
  'sentadilla goblet': {
    forceLabel: 'Empuje',
    mechanicLabel: 'Compuesto',
    difficultyLabel: 'Principiante',
    gripLabel: 'Neutro',
    secondaryMuscles: ['glutes', 'core'],
    steps: [
      'Sostené una mancuerna verticalmente pegada al pecho con ambas manos.',
      'Separá los pies un poco más que el ancho de caderas con las puntas levemente abiertas.',
      'Bajá profundo manteniendo la espalda recta y los codos por dentro de las rodillas.',
      'Subí extendiendo rodillas y cadera con firmeza.',
    ],
  },
  'prensa 45': {
    forceLabel: 'Empuje',
    mechanicLabel: 'Compuesto',
    difficultyLabel: 'Principiante',
    gripLabel: 'Neutro',
    secondaryMuscles: ['glutes', 'hamstrings'],
    steps: [
      'Apoyá la espalda y los glúteos contra el respaldo y ubicá los pies al ancho de hombros.',
      'Destrabá los seguros laterales y bajá la plataforma flexionando las rodillas.',
      'Detenete a 90° o antes de que la cadera se despegue del asiento.',
      'Empujá la plataforma sin bloquear de golpe las rodillas al final.',
    ],
  },
  'extensión de cuádriceps': {
    forceLabel: 'Empuje',
    mechanicLabel: 'Aislamiento',
    difficultyLabel: 'Principiante',
    gripLabel: 'Neutro',
    secondaryMuscles: [],
    steps: [
      'Ajustá el respaldo para que las rodillas coincidan con el eje de giro de la máquina.',
      'Colocá el rodillo sobre la parte baja de las tibias y sujetá los agarres laterales.',
      'Extendé las piernas por completo y sostené 1 segundo apretando los cuádriceps.',
      'Bajá lentamente sin soltar la tensión de las placas.',
    ],
  },
  'zancadas caminando': {
    forceLabel: 'Empuje',
    mechanicLabel: 'Compuesto',
    difficultyLabel: 'Intermedio',
    gripLabel: 'Neutro',
    secondaryMuscles: ['glutes', 'hamstrings', 'calves'],
    steps: [
      'Sostené las mancuernas a los costados y da un paso largo hacia adelante.',
      'Flexioná ambas rodillas a 90° manteniendo el torso erguido.',
      'Impulsate con el pie delantero para avanzar directamente al siguiente paso.',
      'Alterná las piernas manteniendo una cadencia firme y controlada.',
    ],
  },
  'step up al cajón': {
    forceLabel: 'Empuje',
    mechanicLabel: 'Compuesto',
    difficultyLabel: 'Principiante',
    gripLabel: 'Neutro',
    secondaryMuscles: ['glutes', 'hamstrings'],
    steps: [
      'Apoyá toda la planta de un pie sobre el cajón o banco firme.',
      'Subí el cuerpo empujando exclusivamente con el talón de la pierna elevada.',
      'Alcanzá la extensión completa arriba y descendé con control.',
      'Completá las repeticiones de un lado antes de cambiar de pierna.',
    ],
  },

  // === HAMSTRINGS ===
  'curl femoral acostado': {
    forceLabel: 'Tirón',
    mechanicLabel: 'Aislamiento',
    difficultyLabel: 'Principiante',
    gripLabel: 'Neutro',
    secondaryMuscles: ['calves', 'glutes'],
    steps: [
      'Acostate boca abajo en la camilla apoyando el rodillo justo sobre los talones.',
      'Mantené la pelvis pegada al tapizado durante toda la serie.',
      'Flexioná las rodillas llevando el rodillo hacia los glúteos.',
      'Pausá 1 segundo arriba y extendé las piernas lentamente.',
    ],
  },
  'curl femoral sentado': {
    forceLabel: 'Tirón',
    mechanicLabel: 'Aislamiento',
    difficultyLabel: 'Principiante',
    gripLabel: 'Neutro',
    secondaryMuscles: ['calves'],
    steps: [
      'Sentate alineando las rodillas con el pivote y asegurá la almohadilla sobre los muslos.',
      'Flexioná las piernas hacia abajo y atrás en todo el rango disponible.',
      'Apretá los isquiotibiales en la posición final.',
      'Volvé despacio controlando la fase excéntrica.',
    ],
  },

  // === GLUTES ===
  'hip thrust': {
    forceLabel: 'Empuje',
    mechanicLabel: 'Compuesto',
    difficultyLabel: 'Intermedio',
    gripLabel: 'Prono',
    secondaryMuscles: ['hamstrings', 'quads', 'core'],
    steps: [
      'Apoyá la parte inferior de las escápulas contra el banco y ubicá la barra sobre la cadera.',
      'Colocá los pies de modo que al subir las tibias queden totalmente verticales.',
      'Empujá con los talones extendiendo la cadera hasta quedar paralelo al suelo.',
      'Apretá fuerte los glúteos arriba con el mentón recogido y bajá con control.',
    ],
  },
  'puente de glúteo': {
    forceLabel: 'Empuje',
    mechanicLabel: 'Aislamiento',
    difficultyLabel: 'Principiante',
    gripLabel: 'Estándar',
    secondaryMuscles: ['hamstrings', 'core'],
    steps: [
      'Acostate boca arriba en el suelo con las rodillas flexionadas y los pies apoyados.',
      'Elevá la pelvis empujando desde los talones sin hiperextender la cintura.',
      'Sostené 2 segundos la contracción máxima de glúteos arriba.',
      'Bajá suavemente hasta rozar el suelo y repetí.',
    ],
  },
  'patada de glúteo en polea': {
    forceLabel: 'Empuje',
    mechanicLabel: 'Aislamiento',
    difficultyLabel: 'Principiante',
    gripLabel: 'Estándar',
    secondaryMuscles: ['hamstrings'],
    steps: [
      'Colocá la tobillera en la polea baja e inclinate levemente sujetando la estructura.',
      'Extendé la cadera llevando la pierna hacia atrás sin arquear la espalda baja.',
      'Contraé el glúteo en el punto más alto durante 1 segundo.',
      'Volvé a la posición inicial manteniendo la tensión del cable.',
    ],
  },
  'abducción en máquina': {
    forceLabel: 'Empuje',
    mechanicLabel: 'Aislamiento',
    difficultyLabel: 'Principiante',
    gripLabel: 'Neutro',
    secondaryMuscles: [],
    steps: [
      'Sentate en la máquina con la parte externa de las rodillas apoyada en las almohadillas.',
      'Abrí las piernas empujando hacia afuera de forma controlada.',
      'Mantené 1 segundo la apertura máxima activando el glúteo medio.',
      'Cerrá despacio sin que las placas descansen.',
    ],
  },

  // === CALVES ===
  'elevación de gemelos de pie': {
    forceLabel: 'Empuje',
    mechanicLabel: 'Aislamiento',
    difficultyLabel: 'Principiante',
    gripLabel: 'Estándar',
    secondaryMuscles: [],
    steps: [
      'Apoyá los metatarsos en el escalón de la máquina y los hombros bajo las almohadillas.',
      'Bajá los talones todo lo posible para lograr un estiramiento completo.',
      'Subí en puntas de pie contrayendo al máximo los gemelos.',
      'Sostené 1 segundo arriba antes de volver a bajar lentamente.',
    ],
  },
  'elevación de gemelos sentado': {
    forceLabel: 'Empuje',
    mechanicLabel: 'Aislamiento',
    difficultyLabel: 'Principiante',
    gripLabel: 'Neutro',
    secondaryMuscles: [],
    steps: [
      'Sentate apoyando las puntas de los pies en la plataforma y las almohadillas sobre los muslos.',
      'Descendé los talones sintiendo el estiramiento del sóleo.',
      'Elevá los talones al máximo rango posible.',
      'Pausá arriba y controlá el descenso.',
    ],
  },
  'elevación de gemelos en prensa': {
    forceLabel: 'Empuje',
    mechanicLabel: 'Aislamiento',
    difficultyLabel: 'Principiante',
    gripLabel: 'Neutro',
    secondaryMuscles: [],
    steps: [
      'Ubicá solo la parte delantera de los pies en el borde inferior de la prensa.',
      'Con las rodillas extendidas pero sin hiperextender, empujá la plataforma con los tobillos.',
      'Pausá 1 segundo en máxima flexión plantar.',
      'Regresá lentamente buscando el estiramiento profundo.',
    ],
  },

  // === CORE ===
  plancha: {
    forceLabel: 'Isométrico',
    mechanicLabel: 'Aislamiento',
    difficultyLabel: 'Principiante',
    gripLabel: 'Neutro',
    secondaryMuscles: ['shoulders', 'glutes'],
    steps: [
      'Apoyá los antebrazos y las puntas de los pies en el suelo con los codos bajo los hombros.',
      'Alineá cabeza, espalda y talones formando una línea recta.',
      'Contraé fuerte el abdomen y los glúteos evitando que caiga la cadera.',
      'Mantené la respiración controlada durante todo el tiempo objetivo.',
    ],
  },
  'plancha lateral': {
    forceLabel: 'Isométrico',
    mechanicLabel: 'Aislamiento',
    difficultyLabel: 'Principiante',
    gripLabel: 'Neutro',
    secondaryMuscles: ['shoulders', 'glutes'],
    steps: [
      'Apoyate de costado sobre un antebrazo y el borde externo del pie inferior.',
      'Elevá la cadera hasta formar una diagonal firme desde los hombros a los tobillos.',
      'Mantené los oblicuos contraídos sin rotar el pecho hacia el suelo.',
      'Cambiá de lado al completar la serie.',
    ],
  },
  'crunch en polea': {
    forceLabel: 'Tirón',
    mechanicLabel: 'Aislamiento',
    difficultyLabel: 'Intermedio',
    gripLabel: 'Neutro',
    secondaryMuscles: [],
    steps: [
      'Arrodillate frente a la polea alta sosteniendo la soga a los lados de la cabeza.',
      'Fijá la cadera y flexioná la columna llevando las costillas hacia la pelvis.',
      'Exhalá todo el aire apretando el recto abdominal en el punto bajo.',
      'Subí vértebra por vértebra sin sentarte sobre los talones.',
    ],
  },
  'elevación de piernas colgado': {
    forceLabel: 'Tirón',
    mechanicLabel: 'Compuesto',
    difficultyLabel: 'Avanzado',
    gripLabel: 'Prono',
    secondaryMuscles: ['forearms', 'quads'],
    steps: [
      'Colgate de la barra fija con agarre firme y los hombros activos.',
      'Elevá las piernas juntas flexionando la pelvis hacia el pecho.',
      'Evitá el balanceo controlando el descenso en todo momento.',
      'Frená totalmente abajo antes de iniciar la siguiente repetición.',
    ],
  },
  'rueda abdominal': {
    forceLabel: 'Isométrico',
    mechanicLabel: 'Compuesto',
    difficultyLabel: 'Avanzado',
    gripLabel: 'Prono',
    secondaryMuscles: ['back', 'shoulders', 'triceps'],
    steps: [
      'Arrodillate sobre una colchoneta sujetando la rueda abdominal con brazos extendidos.',
      'Meté la pelvis en retroversión y rodá hacia adelante de forma controlada.',
      'Avanzá hasta donde puedas mantener la zona lumbar firme sin arquearla.',
      'Traccioná desde el abdomen para regresar a la posición inicial.',
    ],
  },

  // === FOREARMS ===
  'paseo del granjero': {
    forceLabel: 'Isométrico',
    mechanicLabel: 'Compuesto',
    difficultyLabel: 'Principiante',
    gripLabel: 'Neutro',
    secondaryMuscles: ['core', 'shoulders', 'calves'],
    steps: [
      'Tomá un par de mancuernas pesadas a los costados con agarre firme.',
      'Mantené el pecho alto, los hombros hacia atrás y el abdomen tenso.',
      'Caminá con pasos cortos y firmes evitando que las pesas se balanceen.',
      'Apoyá la carga flexionando las rodillas al completar la distancia.',
    ],
  },
};

const MUSCLE_SPANISH: Record<MuscleGroup, string> = {
  chest: 'el pecho',
  back: 'la espalda',
  shoulders: 'los hombros',
  biceps: 'los bíceps',
  triceps: 'los tríceps',
  quads: 'los cuádriceps',
  hamstrings: 'los isquiotibiales',
  glutes: 'los glúteos',
  calves: 'los gemelos',
  core: 'el core',
  forearms: 'los antebrazos',
};

const DEFAULT_SECONDARY_BY_MUSCLE: Record<MuscleGroup, MuscleGroup[]> = {
  chest: ['triceps', 'shoulders'],
  back: ['biceps', 'forearms'],
  shoulders: ['triceps', 'core'],
  biceps: ['forearms'],
  triceps: ['shoulders'],
  quads: ['glutes', 'hamstrings'],
  hamstrings: ['glutes', 'calves'],
  glutes: ['hamstrings', 'core'],
  calves: [],
  core: ['shoulders', 'glutes'],
  forearms: ['biceps'],
};

function buildFallbackMetadata(primaryMuscle: MuscleGroup, equipment: Equipment): ExerciseMetadata {
  const isPull =
    primaryMuscle === 'back' ||
    primaryMuscle === 'biceps' ||
    primaryMuscle === 'hamstrings' ||
    primaryMuscle === 'forearms';
  const isHold = primaryMuscle === 'core' && equipment === 'bodyweight';
  const forceLabel: ForceLabel = isHold ? 'Isométrico' : isPull ? 'Tirón' : 'Empuje';

  const isIsolation =
    primaryMuscle === 'biceps' ||
    primaryMuscle === 'triceps' ||
    primaryMuscle === 'calves' ||
    primaryMuscle === 'forearms';
  const mechanicLabel: MechanicLabel = isIsolation ? 'Aislamiento' : 'Compuesto';

  const difficultyLabel: DifficultyLabel = equipment === 'barbell' ? 'Intermedio' : 'Principiante';

  const gripLabel: GripLabel =
    equipment === 'dumbbell' || equipment === 'cable'
      ? 'Neutro'
      : primaryMuscle === 'biceps'
        ? 'Supino'
        : 'Prono';

  const targetName = MUSCLE_SPANISH[primaryMuscle];

  return {
    forceLabel,
    mechanicLabel,
    difficultyLabel,
    gripLabel,
    secondaryMuscles: DEFAULT_SECONDARY_BY_MUSCLE[primaryMuscle],
    steps: [
      `Adoptá una postura estable activando el abdomen antes de movilizar ${targetName}.`,
      'Iniciá la fase concéntrica de forma firme manteniendo las articulaciones alineadas.',
      `Sostené 1 segundo de contracción máxima en ${targetName}.`,
      'Regresá a la posición inicial en 2 segundos controlando todo el recorrido.',
    ],
  };
}

export function getExerciseMetadata(
  exercise: Pick<Exercise, 'name' | 'primaryMuscle' | 'equipment'>,
): ExerciseMetadata {
  const key = normalizeName(exercise.name);
  const exact = CATALOGUE_METADATA[key];
  if (exact) {
    return exact;
  }
  return buildFallbackMetadata(exercise.primaryMuscle, exercise.equipment);
}
