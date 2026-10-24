import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { color, font, fontSize, lineHeight, radius, size, space } from '@/ui/theme';

export default function TodayScreen() {
  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.brand} accessibilityRole="header" testID="home-brand">
          GOAT
        </Text>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Empezar entrenamiento"
          testID="home-start-session"
          onPress={() => router.push('/workout/new')}
          style={({ pressed }) => [styles.primary, pressed && styles.primaryPressed]}
        >
          <Text style={styles.primaryLabel}>Empezar entrenamiento</Text>
        </Pressable>

        <View style={styles.card} testID="home-empty-state">
          <Text style={styles.cardTitle}>Todavía no hay series.</Text>
          <Text style={styles.cardBody}>
            Arrancá un entrenamiento y las series quedan guardadas en el teléfono.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  content: { padding: space.lg, gap: space.lg },
  brand: {
    fontFamily: font.display,
    fontSize: fontSize.displayXl,
    lineHeight: lineHeight.displayXl,
    color: color.accent,
    letterSpacing: 1,
  },
  primary: {
    minHeight: size.touchMin,
    borderRadius: radius.md,
    backgroundColor: color.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryPressed: { backgroundColor: color.accentPressed },
  primaryLabel: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.body,
    color: color.bg,
  },
  card: {
    backgroundColor: color.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: color.border,
    padding: space.md,
    gap: space.xs,
  },
  cardTitle: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: color.ink,
  },
  cardBody: {
    fontFamily: font.body,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.inkSecondary,
  },
});
