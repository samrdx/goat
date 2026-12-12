import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { decorativeSvg } from '../svg-a11y';

export interface TabIconProps {
  color: string;
  size: number;
}

/**
 * Tab icons drawn inline.
 *
 * An icon font would have to be downloaded at runtime by expo-asset, which fails
 * on a cold Expo Go start behind `adb reverse`. Vector paths ship with the JS
 * bundle, so there is nothing to fetch and nothing to fail.
 *
 * They are decorative: the tab that holds them carries the Spanish label.
 */

export function HomeTabIcon({ color, size }: TabIconProps) {
  const bar = size * 0.5;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" {...decorativeSvg}>
      <Line x1="3" y1="12" x2="21" y2="12" stroke={color} strokeWidth="2" strokeLinecap="round" />
      <Rect x="2" y={12 - bar / 2} width="3.5" height={bar} rx="1" fill={color} />
      <Rect x="18.5" y={12 - bar / 2} width="3.5" height={bar} rx="1" fill={color} />
      <Rect x="6.5" y={12 - bar * 0.36} width="2.5" height={bar * 0.72} rx="1" fill={color} />
      <Rect x="15" y={12 - bar * 0.36} width="2.5" height={bar * 0.72} rx="1" fill={color} />
    </Svg>
  );
}

export function ExploreTabIcon({ color, size }: TabIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" {...decorativeSvg}>
      <Circle cx="12" cy="12" r="9" stroke={color} strokeWidth="2" />
      <Path
        d="M15.5 8.5l-2 5-5 2 2-5z"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function HistoryTabIcon({ color, size }: TabIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" {...decorativeSvg}>
      <Circle cx="12" cy="12" r="8.5" stroke={color} strokeWidth="2" />
      <Line
        x1="12"
        y1="7.5"
        x2="12"
        y2="12.5"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
      />
      <Line
        x1="12"
        y1="12.5"
        x2="15.5"
        y2="14.5"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function MeasuresTabIcon({ color, size }: TabIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" {...decorativeSvg}>
      <Rect x="4" y="4" width="16" height="16" rx="4" stroke={color} strokeWidth="2" />
      <Path d="M8.5 10a4.5 4.5 0 0 1 7 0" stroke={color} strokeWidth="2" strokeLinecap="round" />
      <Line
        x1="12"
        y1="13"
        x2="14"
        y2="10.5"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function MoreTabIcon({ color, size }: TabIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" {...decorativeSvg}>
      <Circle cx="5" cy="12" r="1.8" fill={color} />
      <Circle cx="12" cy="12" r="1.8" fill={color} />
      <Circle cx="19" cy="12" r="1.8" fill={color} />
    </Svg>
  );
}
