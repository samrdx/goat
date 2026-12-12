import * as DocumentPicker from 'expo-document-picker';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { importBackup, parseBackup } from '@/data/backup';
import { getDatabase } from '@/data/client';
import { useDatabase } from '@/data/provider';
import { DEFAULT_REST_SECONDS } from '@/domain/rest';
import { AppAlertHost, appAlert } from '@/ui/app-alert';
import { useFloatingBarMetrics } from '@/ui/floating-bar';
import { color, font, fontSize, lineHeight, radius, size, space } from '@/ui/theme';
import { exportBackupFile, readPickedBackup } from './export-backup';
import { RestDurationRow } from './rest-duration-row';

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

/** Más: everything Ajustes held (unit, rest, local base, backup, component gallery). */
export function MoreScreen() {
  const { status, error, repositories } = useDatabase();
  const metrics = useFloatingBarMetrics();
  const [catalogue, setCatalogue] = useState<number | null>(null);
  const [restSeconds, setRestSeconds] = useState(DEFAULT_REST_SECONDS);

  useEffect(() => {
    if (!repositories) return;
    let cancelled = false;

    repositories.settings
      .getDefaultRestSeconds()
      .then((seconds) => {
        if (!cancelled) setRestSeconds(seconds);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [repositories]);

  const applyRestSeconds = useCallback(
    async (next: number) => {
      const previous = restSeconds;
      setRestSeconds(next);
      if (!repositories) return;

      try {
        await repositories.settings.setDefaultRestSeconds(next);
      } catch (cause) {
        setRestSeconds(previous);
        appAlert.alert(
          'No se pudo guardar el descanso',
          cause instanceof Error ? cause.message : 'Error desconocido',
        );
      }
    },
    [repositories, restSeconds],
  );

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

  const runExport = useCallback(async () => {
    try {
      await exportBackupFile(getDatabase().db);
    } catch (cause) {
      appAlert.alert(
        'No se pudo exportar',
        cause instanceof Error ? cause.message : 'Error desconocido',
      );
    }
  }, []);

  const runImport = useCallback(async () => {
    try {
      const picked = await DocumentPicker.getDocumentAsync({
        type: 'application/json',
        copyToCacheDirectory: true,
      });
      if (picked.canceled || !picked.assets[0]) return;

      const raw = await readPickedBackup(picked.assets[0]);
      const backup = parseBackup(raw);

      appAlert.alert(
        'Reemplazar todo el historial',
        'El respaldo borra las sesiones y ejercicios actuales y pone los del archivo. No se puede deshacer.',
        [
          { text: 'Cancelar', style: 'cancel' },
          {
            text: 'Importar',
            style: 'destructive',
            onPress: () => {
              void (async () => {
                try {
                  await importBackup(getDatabase().db, backup);
                  if (repositories) {
                    setCatalogue((await repositories.exercise.listAll()).length);
                  }
                  appAlert.alert(
                    'Respaldo importado',
                    'Reabrí la app para ver el historial restaurado.',
                  );
                } catch (cause) {
                  appAlert.alert(
                    'No se pudo importar',
                    cause instanceof Error ? cause.message : 'Error desconocido',
                  );
                }
              })();
            },
          },
        ],
      );
    } catch (cause) {
      appAlert.alert(
        'Archivo inválido',
        cause instanceof Error ? cause.message : 'Error desconocido',
      );
    }
  }, [repositories]);

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView
        testID="more-scroll"
        contentContainerStyle={[styles.content, { paddingBottom: metrics.contentInset + space.lg }]}
      >
        <Text style={styles.title} accessibilityRole="header">
          Más
        </Text>

        <Text style={styles.sectionTitle} accessibilityRole="header">
          Ajustes
        </Text>
        <View style={styles.card}>
          <SettingRow label="Unidad" value="kg" testID="settings-unit" />
          <View style={styles.divider} />
          <RestDurationRow
            seconds={restSeconds}
            onChange={(next) => void applyRestSeconds(next)}
            disabled={!repositories}
          />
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

        <Text style={styles.sectionTitle} accessibilityRole="header">
          Respaldo y herramientas
        </Text>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Exportar respaldo"
          testID="settings-export-backup"
          onPress={() => void runExport()}
          style={({ pressed }) => [styles.galleryLink, pressed && styles.galleryLinkPressed]}
        >
          <Text style={styles.galleryLinkLabel}>Exportar respaldo</Text>
          <Text style={styles.galleryLinkHint}>Archivo JSON con todo tu historial</Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Importar respaldo"
          testID="settings-import-backup"
          onPress={() => void runImport()}
          style={({ pressed }) => [styles.galleryLink, pressed && styles.galleryLinkPressed]}
        >
          <Text style={styles.galleryLinkLabel}>Importar respaldo</Text>
          <Text style={styles.galleryLinkHint}>Reemplaza el historial actual</Text>
        </Pressable>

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
  sectionTitle: {
    fontFamily: font.display,
    fontSize: fontSize.headline,
    lineHeight: lineHeight.headline,
    color: color.ink,
    textTransform: 'uppercase',
  },
  card: {
    backgroundColor: color.surface,
    borderRadius: radius.lg,
    borderWidth: size.hairline,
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
  divider: { height: size.hairline, backgroundColor: color.border },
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
    minHeight: size.setRow,
    backgroundColor: color.surface,
    borderRadius: radius.lg,
    borderWidth: size.hairline,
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
