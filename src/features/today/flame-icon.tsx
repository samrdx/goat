import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { decorativeSvg } from '@/ui/svg-a11y';
import { color } from '@/ui/theme';

/** The three played states a flame can show. «Todavía no» keeps its dot. */
export type FlameState = 'completed' | 'attended' | 'missed';

const FLAME_PATH =
  'M12 2.5C12 2.5 13.2 5.6 15.2 7.9C17.1 10 18.5 12.1 18.5 14.6C18.5 18.4 15.7 21.5 12 21.5C8.3 21.5 5.5 18.4 5.5 14.6C5.5 12.6 6.3 11.1 7.5 9.8C7.6 11.2 8.2 12.1 9.2 12.6C8.9 9.2 10 5.2 12 2.5Z';

const PAINT: Record<FlameState, { fill: string; stroke: string }> = {
  completed: { fill: color.accent, stroke: color.accent },
  attended: { fill: 'none', stroke: color.accent },
  missed: { fill: 'none', stroke: color.inkMuted },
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
      </Svg>
    </View>
  );
}
