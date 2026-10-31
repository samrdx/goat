import { StyleSheet, Text, View } from 'react-native';

import { MAX_REST_SECONDS, MIN_REST_SECONDS } from '@/domain/rest';
import { Stepper } from '@/ui/components';
import { color, font, fontSize, lineHeight, space } from '@/ui/theme';

export interface RestDurationRowProps {
  seconds: number;
  onChange: (next: number) => void;
  disabled?: boolean;
}

/**
 * Ajustes row for the default rest between sets. It owns presentation only:
 * the route persists the value through `SettingsRepository`.
 */
export function RestDurationRow({ seconds, onChange, disabled = false }: RestDurationRowProps) {
  return (
    <View style={styles.row} testID="settings-rest-duration-row">
      <View style={styles.labelBlock}>
        <Text style={styles.label}>Descanso</Text>
        <Text style={styles.hint}>Entre series</Text>
      </View>
      <Stepper
        value={seconds}
        onValueChange={onChange}
        unit="s"
        min={MIN_REST_SECONDS}
        max={MAX_REST_SECONDS}
        disabled={disabled}
        label="Descanso entre series en segundos"
        testID="settings-rest-duration"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
    minHeight: space.xl,
  },
  labelBlock: {
    flexShrink: 1,
    gap: space.xxs,
  },
  label: {
    color: color.ink,
    fontFamily: font.bodyMedium,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
  },
  hint: {
    color: color.inkMuted,
    fontFamily: font.body,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
  },
});
