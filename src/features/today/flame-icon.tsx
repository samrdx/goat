import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { decorativeSvg } from '@/ui/svg-a11y';
import { color } from '@/ui/theme';

/** The three played states a flame can show. «Todavía no» keeps its dot. */
export type FlameState = 'completed' | 'attended' | 'missed';

// Outer flame with a tall centre tongue and two side tongues, like the 🔥 emoji.
const FLAME_PATH =
  'M12 2C12.9 5.1 16.4 7.1 17.6 10.6C18.3 9.6 18.5 8.5 18.2 7.4C20.3 9.4 21 11.9 21 14.2C21 18.6 17 22 12 22C7 22 3 18.6 3 14.2C3 11.4 4.6 9 6.6 7.4C6.5 9.2 7.2 10.6 8.3 11.4C8.2 7.6 9.6 4.4 12 2Z';

// Inner core: the hollow that makes the filled flame read as fire, not a drop.
const CORE_PATH =
  'M12 12.2C12.6 13.9 15 15 15 17.2C15 19 13.7 20.2 12 20.2C10.3 20.2 9 19 9 17.2C9 15.6 10.4 14.6 11 13.4C11.3 14.3 11.6 14.7 12 15C11.8 14 11.7 13 12 12.2Z';

const PAINT: Record<
  FlameState,
  { fill: string; stroke: string; core: 'cutout' | 'outline' | 'none' }
> = {
  completed: { fill: color.accent, stroke: color.accent, core: 'cutout' },
  attended: { fill: 'none', stroke: color.accent, core: 'outline' },
  missed: { fill: 'none', stroke: color.inkMuted, core: 'none' },
};

export interface FlameIconProps {
  state: FlameState;
  /** Edge of the square icon, from a size or space token. */
  size: number;
  testID?: string;
}

/**
 * Flame drawn as a vector path, in tokens only. Decorative: the day cell or
 * legend label around it carries the Spanish meaning.
 */
export function FlameIcon({ state, size, testID }: FlameIconProps) {
  const paint = PAINT[state];
  return (
    <View testID={testID}>
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" {...decorativeSvg}>
        <Path
          d={FLAME_PATH}
          fill={paint.fill}
          stroke={paint.stroke}
          strokeWidth={2}
          strokeLinejoin="round"
        />
        {paint.core === 'cutout' ? (
          <Path d={CORE_PATH} fill={color.surface} />
        ) : paint.core === 'outline' ? (
          <Path
            d={CORE_PATH}
            fill="none"
            stroke={paint.stroke}
            strokeWidth={1.5}
            strokeLinejoin="round"
          />
        ) : null}
      </Svg>
    </View>
  );
}
