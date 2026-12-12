import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';

import type { BodyWeight } from '@/domain/body-weight';
import { decorativeSvg } from '@/ui/svg-a11y';
import { color, font, fontSize, lineHeight, size, space } from '@/ui/theme';
import { buildWeightChart, formatDayLabel, formatKg, WINDOW_DAYS } from './weight-data';

const CHART_WIDTH = 296;
const CHART_HEIGHT = 104;
const CHART_PAD = 14;
const POINT_RADIUS = 3;
const LAST_POINT_RADIUS = 6;
const LINE_WIDTH = 2;

export interface WeightChartProps {
  /** Oldest first, as `listBetween` returns them. */
  entries: readonly BodyWeight[];
  fromDay: string;
  toDay: string;
}

/** Evolution of the body weight over the window. Draws nothing without values. */
export function WeightChart({ entries, fromDay, toDay }: WeightChartProps) {
  const chart = buildWeightChart(entries, {
    fromDay,
    toDay,
    width: CHART_WIDTH,
    height: CHART_HEIGHT,
    pad: CHART_PAD,
  });
  const first = chart.points[0];
  const last = chart.points[chart.points.length - 1];
  if (!first || !last) return null;

  const summary =
    chart.points.length === 1
      ? `${formatKg(last.weightKg)} kg`
      : `de ${formatKg(first.weightKg)} kg a ${formatKg(last.weightKg)} kg`;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Gráfico de peso corporal de los últimos ${WINDOW_DAYS} días: ${summary}`}
      testID="measures-chart"
      style={styles.wrap}
    >
      <Svg viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`} style={styles.svg} {...decorativeSvg}>
        {chart.ticks.map((tick) => (
          <Line
            key={tick.label}
            x1="0"
            x2={CHART_WIDTH}
            y1={tick.y}
            y2={tick.y}
            stroke={color.border}
            strokeWidth="1"
          />
        ))}
        {chart.ticks.map((tick) => (
          <SvgText
            key={`label-${tick.label}`}
            x={CHART_WIDTH}
            y={tick.y - POINT_RADIUS}
            textAnchor="end"
            fill={color.inkSecondary}
            fontFamily={font.body}
            fontSize={fontSize.micro}
          >
            {tick.label}
          </SvgText>
        ))}
        {chart.linePath ? (
          <Path
            d={chart.linePath}
            fill="none"
            stroke={color.ink}
            strokeWidth={LINE_WIDTH}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : null}
        {chart.points.slice(0, -1).map((point) => (
          <Circle key={point.day} cx={point.x} cy={point.y} r={POINT_RADIUS} fill={color.ink} />
        ))}
        <Circle
          cx={last.x}
          cy={last.y}
          r={LAST_POINT_RADIUS}
          fill={color.bg}
          stroke={color.ink}
          strokeWidth={LINE_WIDTH}
        />
      </Svg>
      <View style={styles.axis}>
        <Text style={styles.axisLabel}>{formatDayLabel(fromDay, toDay)}</Text>
        <Text style={styles.axisLabel}>{formatDayLabel(toDay, toDay)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xs },
  svg: { width: '100%', aspectRatio: CHART_WIDTH / CHART_HEIGHT },
  axis: { flexDirection: 'row', justifyContent: 'space-between' },
  axisLabel: {
    fontFamily: font.body,
    fontSize: fontSize.micro,
    lineHeight: lineHeight.micro,
    color: color.inkSecondary,
    fontVariant: ['tabular-nums'],
    minHeight: size.hairline,
  },
});
