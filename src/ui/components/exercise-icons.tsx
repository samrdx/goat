import Svg, { Circle, G, Line, Path, Rect } from 'react-native-svg';
import type { Equipment, MuscleGroup } from '../../domain/types';
import { color } from '../theme';

export interface SearchIconProps {
  size?: number;
  strokeColor?: string;
}

export function SearchIcon({ size = 20, strokeColor = color.inkMuted }: SearchIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" accessible={false}>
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
        <Svg width={size} height={size} viewBox="0 0 32 32" fill="none" accessible={false}>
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
        <Svg width={size} height={size} viewBox="0 0 32 32" fill="none" accessible={false}>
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
        <Svg width={size} height={size} viewBox="0 0 32 32" fill="none" accessible={false}>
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
        <Svg width={size} height={size} viewBox="0 0 32 32" fill="none" accessible={false}>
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
        <Svg width={size} height={size} viewBox="0 0 32 32" fill="none" accessible={false}>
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
        <Svg width={size} height={size} viewBox="0 0 32 32" fill="none" accessible={false}>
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
      <Svg width={size} height={size} viewBox="0 0 32 32" fill="none" accessible={false}>
        {/* Pelvis and legs silhouette */}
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
    <Svg width={size} height={size} viewBox="0 0 32 32" fill="none" accessible={false}>
      {/* Upper body head, torso, and arms outline */}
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

export interface ExerciseAvatarIconProps {
  muscle: MuscleGroup;
  equipment: Equipment;
  size?: number;
}

export function ExerciseAvatarIcon({ muscle, size = 28 }: ExerciseAvatarIconProps) {
  return <MuscleAvatarIcon muscle={muscle} size={size} />;
}
