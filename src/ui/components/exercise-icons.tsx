import Svg, { Circle, G, Line, Path, Rect } from 'react-native-svg';
import type { Equipment, MuscleGroup } from '../../domain/types';
import { decorativeSvg } from '../svg-a11y';
import { color } from '../theme';

export interface SearchIconProps {
  size?: number;
  strokeColor?: string;
}

export function SearchIcon({ size = 20, strokeColor = color.inkMuted }: SearchIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" {...decorativeSvg}>
      <Circle cx="11" cy="11" r="7" stroke={strokeColor} strokeWidth="2" />
      <Line
        x1="16.2"
        y1="16.2"
        x2="21"
        y2="21"
        stroke={strokeColor}
        strokeWidth="2"
        strokeLinecap="round"
      />
    </Svg>
  );
}

export interface EquipmentAvatarIconProps {
  equipment: Equipment;
  size?: number;
}

export function EquipmentAvatarIcon({ equipment, size = 28 }: EquipmentAvatarIconProps) {
  switch (equipment) {
    case 'bodyweight':
      return (
        <Svg width={size} height={size} viewBox="0 0 32 32" fill="none" {...decorativeSvg}>
          <Circle cx="16" cy="6" r="2.8" stroke={color.ink} strokeWidth="1.6" />
          <Path
            d="M11 11.5C12.5 10.5 19.5 10.5 21 11.5L19.5 19H12.5L11 11.5Z"
            stroke={color.ink}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <Path
            d="M11 11.5L8.5 17.5M21 11.5L23.5 17.5"
            stroke={color.inkSecondary}
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <Path
            d="M13 19L12 27.5M19 19L20 27.5"
            stroke={color.ink}
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <Rect x="13.8" y="13" width="4.4" height="4.2" rx="1" fill={color.accent} />
        </Svg>
      );

    case 'barbell':
      return (
        <Svg width={size} height={size} viewBox="0 0 32 32" fill="none" {...decorativeSvg}>
          <Line
            x1="3"
            y1="16"
            x2="29"
            y2="16"
            stroke={color.inkSecondary}
            strokeWidth="2"
            strokeLinecap="round"
          />
          <Rect x="5" y="9" width="2.8" height="14" rx="1" fill={color.ink} />
          <Rect x="8.5" y="11" width="2.2" height="10" rx="0.8" fill={color.accent} />
          <Rect x="24.2" y="9" width="2.8" height="14" rx="1" fill={color.ink} />
          <Rect x="21.3" y="11" width="2.2" height="10" rx="0.8" fill={color.accent} />
        </Svg>
      );

    case 'dumbbell':
      return (
        <Svg width={size} height={size} viewBox="0 0 32 32" fill="none" {...decorativeSvg}>
          <Line
            x1="10"
            y1="16"
            x2="22"
            y2="16"
            stroke={color.inkSecondary}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <Rect x="4.5" y="10" width="5.5" height="12" rx="1.5" fill={color.ink} />
          <Rect x="22" y="10" width="5.5" height="12" rx="1.5" fill={color.ink} />
          <Rect x="6" y="12" width="2.5" height="8" rx="0.8" fill={color.accent} />
          <Rect x="23.5" y="12" width="2.5" height="8" rx="0.8" fill={color.accent} />
        </Svg>
      );

    case 'machine':
      return (
        <Svg width={size} height={size} viewBox="0 0 32 32" fill="none" {...decorativeSvg}>
          <Path
            d="M8 26V7H22V26"
            stroke={color.inkSecondary}
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Circle cx="15" cy="7" r="2.2" fill={color.accent} />
          <Line x1="15" y1="9" x2="15" y2="16" stroke={color.ink} strokeWidth="1.6" />
          <Line
            x1="11"
            y1="16"
            x2="19"
            y2="16"
            stroke={color.accent}
            strokeWidth="2"
            strokeLinecap="round"
          />
          <Rect x="19" y="12" width="4" height="11" rx="1" fill={color.ink} />
          <Line
            x1="6"
            y1="26"
            x2="26"
            y2="26"
            stroke={color.ink}
            strokeWidth="2"
            strokeLinecap="round"
          />
        </Svg>
      );

    case 'cable':
      return (
        <Svg width={size} height={size} viewBox="0 0 32 32" fill="none" {...decorativeSvg}>
          <Line
            x1="16"
            y1="4"
            x2="16"
            y2="10"
            stroke={color.inkSecondary}
            strokeWidth="2"
            strokeLinecap="round"
          />
          <Circle cx="16" cy="11.5" r="2" stroke={color.ink} strokeWidth="1.6" />
          <Path
            d="M16 13.5L10 22H22L16 13.5Z"
            stroke={color.ink}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <Rect x="11" y="21" width="10" height="3" rx="1.5" fill={color.accent} />
        </Svg>
      );

    case 'other':
      return (
        <Svg width={size} height={size} viewBox="0 0 32 32" fill="none" {...decorativeSvg}>
          <Circle cx="10" cy="16" r="2.2" fill={color.inkSecondary} />
          <Circle cx="16" cy="16" r="2.2" fill={color.accent} />
          <Circle cx="22" cy="16" r="2.2" fill={color.inkSecondary} />
        </Svg>
      );
  }
}

export interface MuscleAvatarIconProps {
  muscle: MuscleGroup;
  size?: number;
}

const LOWER_BODY_MUSCLES = new Set<MuscleGroup>(['quads', 'hamstrings', 'glutes', 'calves']);

export function MuscleAvatarIcon({ muscle, size = 28 }: MuscleAvatarIconProps) {
  const isLower = LOWER_BODY_MUSCLES.has(muscle);

  if (isLower) {
    return (
      <Svg width={size} height={size} viewBox="0 0 32 32" fill="none" {...decorativeSvg}>
        <Path
          d="M10 6H22L23 13L21.5 28H17.5L16 15L14.5 28H10.5L9 13L10 6Z"
          stroke={color.inkSecondary}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {muscle === 'glutes' ? (
          <G>
            <Rect x="10.5" y="7.5" width="5" height="4.8" rx="2" fill={color.accent} />
            <Rect x="16.5" y="7.5" width="5" height="4.8" rx="2" fill={color.accent} />
          </G>
        ) : null}
        {muscle === 'quads' ? (
          <G>
            <Rect x="10.5" y="12.5" width="4.2" height="7.5" rx="1.8" fill={color.accent} />
            <Rect x="17.3" y="12.5" width="4.2" height="7.5" rx="1.8" fill={color.accent} />
          </G>
        ) : null}
        {muscle === 'hamstrings' ? (
          <G>
            <Rect x="10.8" y="13.5" width="3.8" height="6.8" rx="1.6" fill={color.accent} />
            <Rect x="17.4" y="13.5" width="3.8" height="6.8" rx="1.6" fill={color.accent} />
          </G>
        ) : null}
        {muscle === 'calves' ? (
          <G>
            <Rect x="10.8" y="20.5" width="3.5" height="5.8" rx="1.5" fill={color.accent} />
            <Rect x="17.7" y="20.5" width="3.5" height="5.8" rx="1.5" fill={color.accent} />
          </G>
        ) : null}
      </Svg>
    );
  }

  return (
    <Svg width={size} height={size} viewBox="0 0 32 32" fill="none" {...decorativeSvg}>
      <Circle cx="16" cy="5.5" r="2.5" stroke={color.inkSecondary} strokeWidth="1.4" />
      <Path
        d="M10 9.5C12 8.5 20 8.5 22 9.5L20.5 24H11.5L10 9.5Z"
        stroke={color.inkSecondary}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <Path
        d="M10 10L6.5 21M22 10L25.5 21"
        stroke={color.inkSecondary}
        strokeWidth="2.2"
        strokeLinecap="round"
      />

      {muscle === 'chest' ? (
        <G>
          <Rect x="11" y="10.5" width="4.6" height="4.2" rx="1.2" fill={color.accent} />
          <Rect x="16.4" y="10.5" width="4.6" height="4.2" rx="1.2" fill={color.accent} />
        </G>
      ) : null}

      {muscle === 'core' ? (
        <G>
          <Rect x="13" y="15" width="2.6" height="7.5" rx="1" fill={color.accent} />
          <Rect x="16.4" y="15" width="2.6" height="7.5" rx="1" fill={color.accent} />
        </G>
      ) : null}

      {muscle === 'back' ? <Path d="M11 10.5H21L19 20H13L11 10.5Z" fill={color.accent} /> : null}

      {muscle === 'shoulders' ? (
        <G>
          <Circle cx="9.2" cy="11" r="2.5" fill={color.accent} />
          <Circle cx="22.8" cy="11" r="2.5" fill={color.accent} />
        </G>
      ) : null}

      {muscle === 'biceps' ? (
        <G>
          <Rect x="6.8" y="12.2" width="2.8" height="4.6" rx="1.3" fill={color.accent} />
          <Rect x="22.4" y="12.2" width="2.8" height="4.6" rx="1.3" fill={color.accent} />
        </G>
      ) : null}

      {muscle === 'triceps' ? (
        <G>
          <Rect x="6.5" y="12.5" width="2.8" height="5" rx="1.3" fill={color.accent} />
          <Rect x="22.7" y="12.5" width="2.8" height="5" rx="1.3" fill={color.accent} />
        </G>
      ) : null}

      {muscle === 'forearms' ? (
        <G>
          <Rect x="5.5" y="17" width="2.6" height="4.8" rx="1.2" fill={color.accent} />
          <Rect x="23.9" y="17" width="2.6" height="4.8" rx="1.2" fill={color.accent} />
        </G>
      ) : null}
    </Svg>
  );
}

type MovementArchetype =
  | 'bench_press'
  | 'squat'
  | 'deadlift'
  | 'row'
  | 'pullup_pulldown'
  | 'shoulder_press'
  | 'bicep_curl'
  | 'tricep_extension'
  | 'leg_machine'
  | 'core_plank';

function resolveMovementArchetype(
  muscle: MuscleGroup,
  equipment: Equipment,
  exerciseName?: string,
): MovementArchetype {
  const normalized = (exerciseName ?? '').toLowerCase();

  if (
    normalized.includes('sentadilla') ||
    normalized.includes('zancada') ||
    normalized.includes('step up')
  ) {
    return 'squat';
  }
  if (
    normalized.includes('peso muerto') ||
    normalized.includes('hip thrust') ||
    normalized.includes('puente de glúteo')
  ) {
    return 'deadlift';
  }
  if (
    normalized.includes('dominada') ||
    normalized.includes('jalón') ||
    normalized.includes('pull over') ||
    normalized.includes('face pull')
  ) {
    return 'pullup_pulldown';
  }
  if (normalized.includes('remo')) {
    return 'row';
  }
  if (
    normalized.includes('prensa') ||
    normalized.includes('extensión de cuádriceps') ||
    normalized.includes('curl femoral') ||
    normalized.includes('abducción') ||
    normalized.includes('gemelos') ||
    normalized.includes('patada de glúteo')
  ) {
    return 'leg_machine';
  }
  if (
    normalized.includes('press militar') ||
    normalized.includes('press arnold') ||
    normalized.includes('elevaciones') ||
    normalized.includes('elevación lateral') ||
    normalized.includes('pájaros')
  ) {
    return 'shoulder_press';
  }
  if (normalized.includes('curl') || normalized.includes('granjero')) {
    return 'bicep_curl';
  }
  if (
    normalized.includes('francés') ||
    normalized.includes('tríceps') ||
    normalized.includes('fondos') ||
    normalized.includes('sobre la cabeza')
  ) {
    return 'tricep_extension';
  }
  if (
    normalized.includes('plancha') ||
    normalized.includes('crunch') ||
    normalized.includes('piernas colgado') ||
    normalized.includes('rueda abdominal')
  ) {
    return 'core_plank';
  }
  if (
    normalized.includes('press') ||
    normalized.includes('aperturas') ||
    normalized.includes('peck deck')
  ) {
    return 'bench_press';
  }

  switch (muscle) {
    case 'chest':
      return 'bench_press';
    case 'back':
      return equipment === 'bodyweight' || equipment === 'cable' ? 'pullup_pulldown' : 'row';
    case 'shoulders':
      return 'shoulder_press';
    case 'biceps':
    case 'forearms':
      return 'bicep_curl';
    case 'triceps':
      return 'tricep_extension';
    case 'quads':
      return equipment === 'machine' ? 'leg_machine' : 'squat';
    case 'hamstrings':
    case 'glutes':
      return equipment === 'machine' ? 'leg_machine' : 'deadlift';
    case 'calves':
      return 'leg_machine';
    case 'core':
      return 'core_plank';
  }
}

export interface ExerciseAvatarIconProps {
  muscle: MuscleGroup;
  equipment: Equipment;
  exerciseName?: string;
  size?: number;
}

export function ExerciseAvatarIcon({
  muscle,
  equipment,
  exerciseName,
  size = 28,
}: ExerciseAvatarIconProps) {
  const archetype = resolveMovementArchetype(muscle, equipment, exerciseName);

  switch (archetype) {
    case 'bench_press':
      return (
        <Svg width={size} height={size} viewBox="0 0 32 32" fill="none" {...decorativeSvg}>
          {/* Flat bench & uprights */}
          <Line x1="5" y1="22" x2="25" y2="22" stroke={color.inkSecondary} strokeWidth="2.2" />
          <Line x1="9" y1="22" x2="9" y2="28" stroke={color.inkSecondary} strokeWidth="1.8" />
          <Line x1="22" y1="22" x2="22" y2="28" stroke={color.inkSecondary} strokeWidth="1.8" />
          {/* Lifter supine torso + highlighted chest */}
          <Circle cx="8" cy="18.5" r="2.2" fill={color.ink} />
          <Rect x="11" y="17.2" width="9" height="3.4" rx="1.5" fill={color.accent} />
          {/* Arms pressing barbell upward */}
          <Line x1="14" y1="18" x2="14" y2="10" stroke={color.ink} strokeWidth="1.8" />
          <Line x1="9" y1="10" x2="20" y2="10" stroke={color.inkSecondary} strokeWidth="1.8" />
          <Rect x="12" y="7" width="3.5" height="6" rx="1" fill={color.ink} />
        </Svg>
      );

    case 'squat':
      return (
        <Svg width={size} height={size} viewBox="0 0 32 32" fill="none" {...decorativeSvg}>
          {/* Barbell across upper back */}
          <Line x1="5" y1="10" x2="27" y2="10" stroke={color.inkSecondary} strokeWidth="1.8" />
          <Rect x="6.5" y="7" width="2.4" height="6" rx="0.8" fill={color.ink} />
          <Rect x="23.1" y="7" width="2.4" height="6" rx="0.8" fill={color.ink} />
          {/* Head & torso */}
          <Circle cx="16" cy="6" r="2.2" fill={color.ink} />
          <Path d="M14 9.5L12.5 17.5H19.5L18 9.5H14Z" fill={color.inkSecondary} />
          {/* Squatting quads highlighted in neon lime */}
          <Path
            d="M12.5 17.5L9.5 22L12 27.5M19.5 17.5L22.5 22L20 27.5"
            stroke={color.accent}
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      );

    case 'deadlift':
      return (
        <Svg width={size} height={size} viewBox="0 0 32 32" fill="none" {...decorativeSvg}>
          {/* Hinged torso & posterior chain */}
          <Circle cx="21" cy="8.5" r="2.2" fill={color.ink} />
          <Path
            d="M11 16L19.5 10.5"
            stroke={color.accent}
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <Path
            d="M11 16L10 26M13.5 15.5L15 26"
            stroke={color.ink}
            strokeWidth="2"
            strokeLinecap="round"
          />
          <Line x1="18" y1="11.5" x2="18" y2="23" stroke={color.inkSecondary} strokeWidth="1.6" />
          {/* Floor barbell plates */}
          <Circle cx="18" cy="23.5" r="3.8" stroke={color.accent} strokeWidth="2" fill={color.bg} />
        </Svg>
      );

    case 'pullup_pulldown':
      return (
        <Svg width={size} height={size} viewBox="0 0 32 32" fill="none" {...decorativeSvg}>
          {/* Overhead pull-up / lat bar */}
          <Line x1="4" y1="6" x2="28" y2="6" stroke={color.inkSecondary} strokeWidth="2" />
          <Path
            d="M9 6L12 12M23 6L20 12"
            stroke={color.ink}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <Circle cx="16" cy="9.5" r="2.1" fill={color.ink} />
          {/* V-taper lats highlighted in accent */}
          <Path d="M11.5 12.5H20.5L18.5 21.5H13.5L11.5 12.5Z" fill={color.accent} />
          <Path
            d="M14 21.5V27.5M18 21.5V27.5"
            stroke={color.inkSecondary}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </Svg>
      );

    case 'row':
      return (
        <Svg width={size} height={size} viewBox="0 0 32 32" fill="none" {...decorativeSvg}>
          <Circle cx="22" cy="9.5" r="2.2" fill={color.ink} />
          {/* Bent-over back highlighted */}
          <Path d="M11 15.5L20 11" stroke={color.accent} strokeWidth="3.4" strokeLinecap="round" />
          <Path
            d="M11 15.5L9.5 26.5M14 15L14.5 26.5"
            stroke={color.ink}
            strokeWidth="1.9"
            strokeLinecap="round"
          />
          {/* Rowing arm + weight */}
          <Path
            d="M18 12.5L16.5 19.5"
            stroke={color.inkSecondary}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <Rect x="14" y="19" width="5.5" height="3.2" rx="1" fill={color.ink} />
        </Svg>
      );

    case 'shoulder_press':
      return (
        <Svg width={size} height={size} viewBox="0 0 32 32" fill="none" {...decorativeSvg}>
          {/* Overhead dumbbells/bar */}
          <Rect x="5" y="4.5" width="4.5" height="2.6" rx="0.8" fill={color.ink} />
          <Rect x="22.5" y="4.5" width="4.5" height="2.6" rx="0.8" fill={color.ink} />
          <Path
            d="M7.2 7L10 13.5M24.8 7L22 13.5"
            stroke={color.ink}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <Circle cx="16" cy="9.5" r="2.3" fill={color.ink} />
          {/* Deltoid caps highlighted in accent */}
          <Circle cx="10.5" cy="14" r="2.6" fill={color.accent} />
          <Circle cx="21.5" cy="14" r="2.6" fill={color.accent} />
          <Rect x="12" y="13.5" width="8" height="11" rx="1.8" fill={color.inkSecondary} />
        </Svg>
      );

    case 'bicep_curl':
      return (
        <Svg width={size} height={size} viewBox="0 0 32 32" fill="none" {...decorativeSvg}>
          <Circle cx="14" cy="6.5" r="2.3" fill={color.ink} />
          <Rect x="11" y="10" width="6.5" height="12" rx="2" fill={color.inkSecondary} />
          {/* Upper arm + highlighted bicep peak */}
          <Circle cx="19" cy="14.5" r="2.6" fill={color.accent} />
          <Path
            d="M17.5 12L19.5 16.5L23.5 11.5"
            stroke={color.ink}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Dumbbell in hand */}
          <Rect x="21.5" y="8.5" width="5" height="2.8" rx="1" fill={color.accent} />
        </Svg>
      );

    case 'tricep_extension':
      return (
        <Svg width={size} height={size} viewBox="0 0 32 32" fill="none" {...decorativeSvg}>
          {/* High cable pulley + rope pushdown */}
          <Line x1="21" y1="4" x2="21" y2="16" stroke={color.inkSecondary} strokeWidth="1.6" />
          <Circle cx="13.5" cy="7" r="2.2" fill={color.ink} />
          <Rect x="10.5" y="10.5" width="6" height="12" rx="1.8" fill={color.inkSecondary} />
          {/* Highlighted tricep on back of arm */}
          <Rect x="15" y="11.5" width="3" height="5.2" rx="1.4" fill={color.accent} />
          <Path d="M16.5 16.5L21 20.5" stroke={color.ink} strokeWidth="2" strokeLinecap="round" />
        </Svg>
      );

    case 'leg_machine':
      return (
        <Svg width={size} height={size} viewBox="0 0 32 32" fill="none" {...decorativeSvg}>
          {/* Angled sled / leg machine seat */}
          <Path
            d="M6 25L13 25L18 19"
            stroke={color.inkSecondary}
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Circle cx="9" cy="18" r="2.1" fill={color.ink} />
          {/* Highlighted working legs pushing sled */}
          <Path
            d="M12.5 23L17 16.5L23 12.5"
            stroke={color.accent}
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Line
            x1="21"
            y1="9"
            x2="26"
            y2="16"
            stroke={color.ink}
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </Svg>
      );

    case 'core_plank':
      return (
        <Svg width={size} height={size} viewBox="0 0 32 32" fill="none" {...decorativeSvg}>
          {/* Ground line */}
          <Line x1="4" y1="24" x2="28" y2="24" stroke={color.inkSecondary} strokeWidth="1.6" />
          <Circle cx="24.5" cy="14.5" r="2.1" fill={color.ink} />
          {/* Plank bridge with highlighted core */}
          <Path
            d="M7 22L15 17.5L22 15.5"
            stroke={color.ink}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <Rect x="13" y="16.2" width="7.5" height="3" rx="1.2" fill={color.accent} />
          <Line x1="22" y1="15.5" x2="22" y2="23.5" stroke={color.ink} strokeWidth="2" />
        </Svg>
      );
  }
}

export interface ExerciseBodymapSvgProps {
  primaryMuscle: MuscleGroup;
  secondaryMuscles?: readonly MuscleGroup[];
  width?: number;
  height?: number;
}

function getMuscleFill(
  target: MuscleGroup,
  primary: MuscleGroup,
  secondary: readonly MuscleGroup[],
): string {
  if (primary === target) {
    return color.accent;
  }
  if (secondary.includes(target)) {
    return color.inkSecondary;
  }
  return color.border;
}

export function ExerciseBodymapSvg({
  primaryMuscle,
  secondaryMuscles = [],
  width = 220,
  height = 140,
}: ExerciseBodymapSvgProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 220 140" fill="none" {...decorativeSvg}>
      {/* ================= FRONT ANATOMICAL FIGURE (left, x centered at 58) ================= */}
      <G>
        {/* Head */}
        <Circle cx="58" cy="16" r="9" stroke={color.inkSecondary} strokeWidth="1.5" />
        {/* Shoulders (Front Delts) */}
        <Circle
          cx="38"
          cy="34"
          r="6"
          fill={getMuscleFill('shoulders', primaryMuscle, secondaryMuscles)}
        />
        <Circle
          cx="78"
          cy="34"
          r="6"
          fill={getMuscleFill('shoulders', primaryMuscle, secondaryMuscles)}
        />
        {/* Chest (Pectorals) */}
        <Rect
          x="44"
          y="29"
          width="13"
          height="13"
          rx="3"
          fill={getMuscleFill('chest', primaryMuscle, secondaryMuscles)}
        />
        <Rect
          x="59"
          y="29"
          width="13"
          height="13"
          rx="3"
          fill={getMuscleFill('chest', primaryMuscle, secondaryMuscles)}
        />
        {/* Core / Abs */}
        <Rect
          x="48"
          y="44"
          width="9"
          height="24"
          rx="2.5"
          fill={getMuscleFill('core', primaryMuscle, secondaryMuscles)}
        />
        <Rect
          x="59"
          y="44"
          width="9"
          height="24"
          rx="2.5"
          fill={getMuscleFill('core', primaryMuscle, secondaryMuscles)}
        />
        {/* Biceps */}
        <Rect
          x="32"
          y="41"
          width="7"
          height="14"
          rx="3"
          fill={getMuscleFill('biceps', primaryMuscle, secondaryMuscles)}
        />
        <Rect
          x="77"
          y="41"
          width="7"
          height="14"
          rx="3"
          fill={getMuscleFill('biceps', primaryMuscle, secondaryMuscles)}
        />
        {/* Forearms */}
        <Rect
          x="29"
          y="57"
          width="6.5"
          height="15"
          rx="2.5"
          fill={getMuscleFill('forearms', primaryMuscle, secondaryMuscles)}
        />
        <Rect
          x="80.5"
          y="57"
          width="6.5"
          height="15"
          rx="2.5"
          fill={getMuscleFill('forearms', primaryMuscle, secondaryMuscles)}
        />
        {/* Quadriceps */}
        <Rect
          x="45"
          y="71"
          width="11"
          height="28"
          rx="4"
          fill={getMuscleFill('quads', primaryMuscle, secondaryMuscles)}
        />
        <Rect
          x="60"
          y="71"
          width="11"
          height="28"
          rx="4"
          fill={getMuscleFill('quads', primaryMuscle, secondaryMuscles)}
        />
        {/* Calves (Front Tibialis / Gastrocnemius) */}
        <Rect
          x="46"
          y="102"
          width="9"
          height="24"
          rx="3.5"
          fill={getMuscleFill('calves', primaryMuscle, secondaryMuscles)}
        />
        <Rect
          x="61"
          y="102"
          width="9"
          height="24"
          rx="3.5"
          fill={getMuscleFill('calves', primaryMuscle, secondaryMuscles)}
        />
      </G>

      {/* Center divider line */}
      <Line x1="110" y1="10" x2="110" y2="130" stroke={color.border} strokeWidth="1" />

      {/* ================= BACK ANATOMICAL FIGURE (right, x centered at 162) ================= */}
      <G>
        {/* Head */}
        <Circle cx="162" cy="16" r="9" stroke={color.inkSecondary} strokeWidth="1.5" />
        {/* Rear Shoulders */}
        <Circle
          cx="142"
          cy="34"
          r="6"
          fill={getMuscleFill('shoulders', primaryMuscle, secondaryMuscles)}
        />
        <Circle
          cx="182"
          cy="34"
          r="6"
          fill={getMuscleFill('shoulders', primaryMuscle, secondaryMuscles)}
        />
        {/* Upper & Mid Back / Lats */}
        <Path
          d="M148 29H176L172 62H152L148 29Z"
          fill={getMuscleFill('back', primaryMuscle, secondaryMuscles)}
        />
        {/* Triceps */}
        <Rect
          x="136"
          y="41"
          width="7"
          height="15"
          rx="3"
          fill={getMuscleFill('triceps', primaryMuscle, secondaryMuscles)}
        />
        <Rect
          x="181"
          y="41"
          width="7"
          height="15"
          rx="3"
          fill={getMuscleFill('triceps', primaryMuscle, secondaryMuscles)}
        />
        {/* Forearms (Posterior) */}
        <Rect
          x="133"
          y="58"
          width="6.5"
          height="14"
          rx="2.5"
          fill={getMuscleFill('forearms', primaryMuscle, secondaryMuscles)}
        />
        <Rect
          x="184.5"
          y="58"
          width="6.5"
          height="14"
          rx="2.5"
          fill={getMuscleFill('forearms', primaryMuscle, secondaryMuscles)}
        />
        {/* Glutes */}
        <Rect
          x="149"
          y="64"
          width="12"
          height="12"
          rx="4"
          fill={getMuscleFill('glutes', primaryMuscle, secondaryMuscles)}
        />
        <Rect
          x="163"
          y="64"
          width="12"
          height="12"
          rx="4"
          fill={getMuscleFill('glutes', primaryMuscle, secondaryMuscles)}
        />
        {/* Hamstrings */}
        <Rect
          x="149"
          y="78"
          width="11"
          height="22"
          rx="4"
          fill={getMuscleFill('hamstrings', primaryMuscle, secondaryMuscles)}
        />
        <Rect
          x="164"
          y="78"
          width="11"
          height="22"
          rx="4"
          fill={getMuscleFill('hamstrings', primaryMuscle, secondaryMuscles)}
        />
        {/* Calves (Posterior) */}
        <Rect
          x="150"
          y="102"
          width="9"
          height="24"
          rx="3.5"
          fill={getMuscleFill('calves', primaryMuscle, secondaryMuscles)}
        />
        <Rect
          x="165"
          y="102"
          width="9"
          height="24"
          rx="3.5"
          fill={getMuscleFill('calves', primaryMuscle, secondaryMuscles)}
        />
      </G>
    </Svg>
  );
}
