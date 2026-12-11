import { StyleSheet, Text, View } from 'react-native';

import { type StreakStatus, type WeekStreak, weekDays } from '@/domain/streak';
import { countLabel } from '@/features/history/session-format';
import { color, font, fontSize, lineHeight, radius, size, space } from '@/ui/theme';

const DAY_LETTERS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'] as const;
const DAY_NAMES = [
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
  'Domingo',
] as const;

const STATUS_LABELS: Record<StreakStatus, string> = {
  completed: 'fuiste y completaste la rutina',
  attended: 'fuiste',
  missed: 'no fuiste',
  upcoming: 'todavía no',
};

/** ISO bounds for the current local Monday 00:00 through the next local Monday 00:00. */
export function localWeekBounds(now: Date): { fromIso: string; toIso: string } {
  const monday = weekDays(now)[0] ?? '';
  const [year = 0, month = 1, day = 1] = monday.split('-').map(Number);
  const from = new Date(year, month - 1, day, 0, 0, 0, 0);
  const to = new Date(year, month - 1, day + 7, 0, 0, 0, 0);
  return { fromIso: from.toISOString(), toIso: to.toISOString() };
}

export interface StreakBarProps {
  streak: WeekStreak;
}

/**
 * Monday-to-Sunday bar showing training attendance and routine completion
 * for the current week. Sober and factual: tokens only, no celebration.
 */
export function StreakBar({ streak }: StreakBarProps) {
  const counter = `${countLabel(streak.attendedCount, 'día', 'días')} esta semana`;

  return (
    <View style={styles.card} testID="streak-bar">
      <Text style={styles.counter} testID="streak-bar-count">
        {counter}
      </Text>

      <View style={styles.days}>
        {streak.days.map((day, index) => {
          const letter = DAY_LETTERS[index] ?? '';
          const dayName = DAY_NAMES[index] ?? day.date;
          return (
            <View
              key={day.date}
              style={styles.dayCell}
              accessible
              accessibilityLabel={`${dayName}, ${STATUS_LABELS[day.status]}`}
              testID={`streak-bar-day-${index}`}
            >
              <Text style={styles.dayLetter}>{letter}</Text>
              <View style={styles.dotSlot}>
                <DayDot status={day.status} index={index} />
              </View>
            </View>
          );
        })}
      </View>

      <View
        style={styles.legend}
        accessible={false}
        importantForAccessibility="no-hide-descendants"
      >
        <View style={styles.legendItem}>
          <View style={styles.legendCompleted} />
          <Text style={styles.legendLabel}>Completa</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={styles.legendAttended}>
            <View style={styles.legendAttendedCore} />
          </View>
          <Text style={styles.legendLabel}>Fui</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={styles.legendMissed} />
          <Text style={styles.legendLabel}>No fui</Text>
        </View>
      </View>
    </View>
  );
}

function DayDot({ status, index }: { status: StreakStatus; index: number }) {
  const testID = `streak-bar-dot-${index}-${status}`;
  if (status === 'completed') {
    return <View style={styles.dotCompleted} testID={testID} />;
  }
  if (status === 'attended') {
    return (
      <View style={styles.dotAttended} testID={testID}>
        <View style={styles.dotAttendedCore} />
      </View>
    );
  }
  if (status === 'missed') {
    return <View style={styles.dotMissed} testID={testID} />;
  }
  return <View style={styles.dotUpcoming} testID={testID} />;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: color.surface,
    borderRadius: radius.md,
    borderWidth: size.hairline,
    borderColor: color.border,
    paddingVertical: space.sm,
    paddingHorizontal: space.md,
    gap: space.sm,
  },
  counter: {
    fontFamily: font.bodyMedium,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: color.ink,
    fontVariant: ['tabular-nums'],
  },
  days: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  dayCell: {
    flex: 1,
    alignItems: 'center',
    gap: space.xs,
  },
  dayLetter: {
    fontFamily: font.bodyMedium,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: color.inkSecondary,
  },
  dotSlot: {
    width: space.lg,
    height: space.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotCompleted: {
    width: space.lg,
    height: space.lg,
    borderRadius: radius.pill,
    backgroundColor: color.accent,
  },
  dotAttended: {
    width: space.lg,
    height: space.lg,
    borderRadius: radius.pill,
    borderWidth: size.activeBar,
    borderColor: color.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotAttendedCore: {
    width: space.xs,
    height: space.xs,
    borderRadius: radius.pill,
    backgroundColor: color.ink,
  },
  dotMissed: {
    width: space.lg,
    height: space.lg,
    borderRadius: radius.pill,
    borderWidth: size.activeBar,
    borderColor: color.inkMuted,
  },
  dotUpcoming: {
    width: space.xxs,
    height: space.xxs,
    borderRadius: radius.pill,
    backgroundColor: color.inkMuted,
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.md,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xxs,
  },
  legendCompleted: {
    width: space.sm,
    height: space.sm,
    borderRadius: radius.pill,
    backgroundColor: color.accent,
  },
  legendAttended: {
    width: space.sm,
    height: space.sm,
    borderRadius: radius.pill,
    borderWidth: size.activeBar,
    borderColor: color.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  legendAttendedCore: {
    width: space.xxs,
    height: space.xxs,
    borderRadius: radius.pill,
    backgroundColor: color.ink,
  },
  legendMissed: {
    width: space.sm,
    height: space.sm,
    borderRadius: radius.pill,
    borderWidth: size.activeBar,
    borderColor: color.inkMuted,
  },
  legendLabel: {
    fontFamily: font.body,
    fontSize: fontSize.micro,
    lineHeight: lineHeight.micro,
    color: color.inkSecondary,
  },
});
