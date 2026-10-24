import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { color, font, fontSize, lineHeight, radius, space } from '@/ui/theme';

export default function HistoryScreen() {
  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.content}>
        <Text style={styles.title} accessibilityRole="header">
          Historial
        </Text>
        <View style={styles.card} testID="history-empty-state">
          <Text style={styles.cardTitle}>Sin sesiones todavía.</Text>
          <Text style={styles.cardBody}>Cada entrenamiento cerrado aparece acá.</Text>
        </View>
      </View>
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
