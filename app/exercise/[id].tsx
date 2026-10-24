import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { color, font, fontSize, lineHeight, radius, space } from '@/ui/theme';

export default function ExerciseScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <View style={styles.screen}>
      <View style={styles.card} testID="exercise-shell">
        <Text style={styles.title}>Detalle de ejercicio</Text>
        <Text style={styles.body}>Historial de series y récords personales.</Text>
        <Text style={styles.meta} testID="exercise-id">
          id: {id}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg, padding: space.lg },
  card: {
    backgroundColor: color.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: color.border,
    padding: space.md,
    gap: space.xs,
  },
  title: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.headline,
    lineHeight: lineHeight.headline,
    color: color.ink,
  },
  body: {
    fontFamily: font.body,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.inkSecondary,
  },
  meta: {
    fontFamily: font.body,
    fontSize: fontSize.caption,
    color: color.inkMuted,
    fontVariant: ['tabular-nums'],
  },
});
