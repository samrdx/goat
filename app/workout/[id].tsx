import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { color, font, fontSize, lineHeight, radius, space } from '@/ui/theme';

export default function WorkoutScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <View style={styles.screen}>
      <View style={styles.card} testID="workout-shell">
        <Text style={styles.title}>Sesión activa</Text>
        <Text style={styles.body}>La sesión se persiste desde la primera serie.</Text>
        <Text style={styles.meta} testID="workout-session-id">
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
