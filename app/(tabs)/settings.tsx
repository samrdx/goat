import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useDatabase } from '@/data/provider';
import { color, font, fontSize, lineHeight, radius, space } from '@/ui/theme';

interface RowProps {
  label: string;
  value: string;
  testID: string;
}

function SettingRow({ label, value, testID }: RowProps) {
  return (
    <View style={styles.row} testID={testID}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

export default function SettingsScreen() {
  const { status, error, repositories } = useDatabase();
  const [catalogue, setCatalogue] = useState<number | null>(null);

  useEffect(() => {
    if (!repositories) return;
    let cancelled = false;
    repositories.exercise
      .listAll()
      .then((exercises) => {
        if (!cancelled) setCatalogue(exercises.length);
      })
      .catch(() => {
        if (!cancelled) setCatalogue(null);
      });
    return () => {
      cancelled = true;
    };
  }, [repositories]);

  const databaseLabel = status === 'ready' ? 'lista' : status === 'error' ? 'error' : 'abriendo';

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.content}>
        <Text style={styles.title} accessibilityRole="header">
          Ajustes
        </Text>

        <View style={styles.card}>
          <SettingRow label="Unidad" value="kg" testID="settings-unit" />
          <View style={styles.divider} />
          <SettingRow label="Descanso" value="90 s" testID="settings-rest-timer" />
          <View style={styles.divider} />
          <SettingRow label="Base local" value={databaseLabel} testID="settings-database-status" />
          <View style={styles.divider} />
          <SettingRow
            label="Ejercicios"
            value={catalogue === null ? '—' : String(catalogue)}
            testID="settings-catalogue-count"
          />
        </View>

        {error ? (
          <Text style={styles.error} testID="settings-database-error">
            {error}
          </Text>
        ) : (
          <Text style={styles.note}>
            La app guarda siempre en kilogramos, en el teléfono, sin conexión.
          </Text>
        )}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Abrir galería de componentes"
          testID="settings-open-gallery"
          onPress={() => router.push('/gallery')}
          style={({ pressed }) => [styles.galleryLink, pressed && styles.galleryLinkPressed]}
        >
          <Text style={styles.galleryLinkLabel}>Galería de componentes</Text>
          <Text style={styles.galleryLinkHint}>Design system en el dispositivo</Text>
        </Pressable>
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
    paddingHorizontal: space.md,
  },
  row: {
    minHeight: space.xxxl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowLabel: {
    fontFamily: font.body,
    fontSize: fontSize.body,
    color: color.ink,
  },
  rowValue: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.body,
    color: color.inkSecondary,
    fontVariant: ['tabular-nums'],
  },
  divider: { height: 1, backgroundColor: color.border },
  note: {
    fontFamily: font.body,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: color.inkMuted,
  },
  error: {
    fontFamily: font.body,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: color.danger,
  },
  galleryLink: {
    minHeight: space.xxxl + space.lg,
    backgroundColor: color.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: color.border,
    paddingHorizontal: space.md,
    justifyContent: 'center',
    gap: space.xxs,
  },
  galleryLinkPressed: { backgroundColor: color.surfaceRaised },
  galleryLinkLabel: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.body,
    color: color.ink,
  },
  galleryLinkHint: {
    fontFamily: font.body,
    fontSize: fontSize.caption,
    color: color.inkMuted,
  },
});
