import Svg, { Circle, Line, Rect } from 'react-native-svg';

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
 */

export function HomeTabIcon({ color, size }: TabIconProps) {
  const bar = size * 0.5;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" accessibilityLabel="Hoy">
      <Line x1="3" y1="12" x2="21" y2="12" stroke={color} strokeWidth="2" strokeLinecap="round" />
      <Rect x="2" y={12 - bar / 2} width="3.5" height={bar} rx="1" fill={color} />
      <Rect x="18.5" y={12 - bar / 2} width="3.5" height={bar} rx="1" fill={color} />
      <Rect x="6.5" y={12 - bar * 0.36} width="2.5" height={bar * 0.72} rx="1" fill={color} />
      <Rect x="15" y={12 - bar * 0.36} width="2.5" height={bar * 0.72} rx="1" fill={color} />
    </Svg>
  );
}

export function HistoryTabIcon({ color, size }: TabIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" accessibilityLabel="Historial">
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

export function SettingsTabIcon({ color, size }: TabIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" accessibilityLabel="Ajustes">
      <Line x1="3" y1="7" x2="21" y2="7" stroke={color} strokeWidth="2" strokeLinecap="round" />
      <Line x1="3" y1="17" x2="21" y2="17" stroke={color} strokeWidth="2" strokeLinecap="round" />
      <Circle cx="9" cy="7" r="2.6" fill={color} />
      <Circle cx="15" cy="17" r="2.6" fill={color} />
    </Svg>
  );
}
