import { ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppAlertHost } from '@/ui/app-alert';
import { useFloatingBarMetrics } from '@/ui/floating-bar';
import { color, font, fontSize, lineHeight, space } from '@/ui/theme';
import { RoutinesHub } from './routines-hub';
import { useStartRoutine } from './use-start-routine';

/**
 * Explorar: the routines hub as a tab of its own. Programs from the catalogue
 * and saved routines live here, and either one starts a new session.
 */
export function ExploreScreen() {
  const startRoutine = useStartRoutine();
  const metrics = useFloatingBarMetrics();

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView
        testID="explore-scroll"
        contentContainerStyle={[styles.content, { paddingBottom: metrics.contentInset + space.lg }]}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title} accessibilityRole="header">
          Explorar
        </Text>
        <RoutinesHub onStartRoutine={(routine) => void startRoutine(routine)} />
      </ScrollView>
      <AppAlertHost />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  content: { padding: space.lg, gap: space.lg },
  title: {
    fontFamily: font.display,
    fontSize: fontSize.title,
    lineHeight: lineHeight.title,
    color: color.ink,
  },
});
