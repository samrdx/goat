import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useDatabase } from '@/data/provider';
import {
  type BodyWeight,
  isValidBodyWeightKg,
  MAX_BODY_WEIGHT_KG,
  MIN_BODY_WEIGHT_KG,
} from '@/domain/body-weight';
import { Button, Card } from '@/ui/components';
import { useFloatingBarMetrics } from '@/ui/floating-bar';
import { color, font, fontSize, lineHeight, radius, size, space } from '@/ui/theme';
import { WeightChart } from './weight-chart';
import {
  formatDayLabel,
  formatKg,
  localDay,
  parseWeightInput,
  WINDOW_DAYS,
  weightDeltaLabel,
  windowStartDay,
} from './weight-data';

const RANGE_MESSAGE = `Ingresá un peso entre ${MIN_BODY_WEIGHT_KG} y ${MAX_BODY_WEIGHT_KG} kg (por ejemplo 82,4).`;

export interface MeasuresScreenProps {
  /** Injected so tests can pin the calendar day. */
  now?: () => Date;
}

interface WeightData {
  /** Oldest first, the last `WINDOW_DAYS` days. */
  entries: BodyWeight[];
  latest: BodyWeight | null;
}

export function MeasuresScreen({ now = () => new Date() }: MeasuresScreenProps) {
  const { repositories } = useDatabase();
  const metrics = useFloatingBarMetrics();
  const [data, setData] = useState<WeightData | null>(null);
  const [typed, setTyped] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  // State alone only blocks the next render; the ref blocks a second press in the same frame.
  const savingRef = useRef(false);

  const today = localDay(now());
  const fromDay = windowStartDay(today, WINDOW_DAYS);

  const load = useCallback(
    async (isCancelled: () => boolean) => {
      if (!repositories) return;
      try {
        const [entries, latest] = await Promise.all([
          repositories.bodyWeight.listBetween(fromDay, today),
          repositories.bodyWeight.latest(),
        ]);
        if (!isCancelled()) setData({ entries, latest });
      } catch {
        if (!isCancelled()) setData({ entries: [], latest: null });
      }
    },
    [repositories, fromDay, today],
  );

  useEffect(() => {
    let cancelled = false;
    void load(() => cancelled);
    return () => {
      cancelled = true;
    };
  }, [load]);

  const record = async () => {
    if (!repositories || savingRef.current) return;
    const value = parseWeightInput(typed);
    if (value === null || !isValidBodyWeightKg(value)) {
      setMessage(RANGE_MESSAGE);
      return;
    }
    savingRef.current = true;
    try {
      await repositories.bodyWeight.record(today, value);
      setTyped('');
      setMessage(null);
      await load(() => false);
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : 'No se pudo guardar el peso.');
    } finally {
      savingRef.current = false;
    }
  };

  const entries = data?.entries ?? [];
  const latest = data?.latest ?? null;
  const newestFirst = [...entries].reverse();
  const delta = weightDeltaLabel(entries, WINDOW_DAYS);
  const recordedToday = entries.some((entry) => entry.day === today);

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: metrics.contentInset + space.lg }]}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title} accessibilityRole="header">
          Medidas
        </Text>

        <View style={styles.card} testID="measures-weight-card">
          <Text style={styles.sectionTitle} accessibilityRole="header">
            Peso corporal
          </Text>

          {latest ? (
            <View style={styles.bigRow}>
              <View style={styles.bigValueWrap}>
                <Text style={styles.bigValue} testID="measures-latest-value">
                  {formatKg(latest.weightKg)}
                </Text>
                <Text style={styles.bigUnit}>kg</Text>
              </View>
              <View style={styles.bigMeta}>
                {delta ? (
                  <Text style={styles.meta} testID="measures-delta">
                    {delta}
                  </Text>
                ) : null}
                <Text style={styles.meta} testID="measures-latest-day">
                  {formatDayLabel(latest.day, today)}
                </Text>
              </View>
            </View>
          ) : data ? (
            <Text style={styles.empty} testID="measures-empty">
              Todavía no registraste tu peso.
            </Text>
          ) : null}

          <WeightChart entries={entries} fromDay={fromDay} toDay={today} />

          <View style={styles.recordRow} testID="measures-record-row">
            <TextInput
              value={typed}
              onChangeText={setTyped}
              placeholder="82,4"
              placeholderTextColor={color.inkMuted}
              keyboardType="decimal-pad"
              inputMode="decimal"
              accessibilityLabel="Peso de hoy en kilogramos"
              testID="measures-input"
              style={styles.input}
            />
            <View style={styles.recordSlot} testID="measures-record-slot">
              <Button
                label="Registrar hoy"
                onPress={() => void record()}
                testID="measures-record"
              />
            </View>
          </View>
          {message ? (
            <Text style={styles.error} accessibilityRole="alert" testID="measures-error">
              {message}
            </Text>
          ) : recordedToday ? (
            <Text style={styles.note}>
              Hoy ya registraste tu peso; volver a registrar lo reemplaza.
            </Text>
          ) : null}
        </View>

        {newestFirst.length > 0 ? (
          <View style={styles.section} testID="measures-list">
            <Text style={styles.sectionTitle} accessibilityRole="header">
              Últimos {WINDOW_DAYS} días
            </Text>
            <View style={styles.list}>
              {newestFirst.map((entry, index) => (
                <View key={entry.day}>
                  {index > 0 ? <View style={styles.divider} /> : null}
                  <View style={styles.entryRow} testID={`measures-entry-${entry.day}`}>
                    <Text style={styles.entryDay} testID={`measures-entry-day-${entry.day}`}>
                      {formatDayLabel(entry.day, today)}
                    </Text>
                    <Text style={styles.entryValue} testID={`measures-entry-value-${entry.day}`}>
                      {formatKg(entry.weightKg)} kg
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        ) : data && latest ? (
          <Card
            title={`Sin registros en los últimos ${WINDOW_DAYS} días.`}
            subtitle="Registrá el de hoy y vuelve el gráfico."
            testID="measures-list-empty"
          />
        ) : null}

        <View style={styles.section}>
          <Text style={styles.sectionTitle} accessibilityRole="header">
            Fotos de progreso
          </Text>
          <View style={styles.soon} testID="measures-photos-soon">
            <Text style={styles.soonTitle}>Próximamente</Text>
            <Text style={styles.note}>
              Las fotos se guardarán en el teléfono, nunca en la nube.
            </Text>
          </View>
        </View>
      </ScrollView>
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
    padding: space.md,
    gap: space.sm,
  },
  bigRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  bigValueWrap: { flexDirection: 'row', alignItems: 'baseline', gap: space.xs },
  bigValue: {
    fontFamily: font.display,
    fontSize: fontSize.displayXl,
    lineHeight: lineHeight.displayXl,
    color: color.ink,
    fontVariant: ['tabular-nums'],
  },
  bigUnit: {
    fontFamily: font.bodyMedium,
    fontSize: fontSize.body,
    color: color.inkSecondary,
  },
  bigMeta: { alignItems: 'flex-end' },
  meta: {
    fontFamily: font.body,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: color.inkSecondary,
    fontVariant: ['tabular-nums'],
  },
  empty: {
    fontFamily: font.bodyMedium,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: color.ink,
  },
  recordRow: { flexDirection: 'row', gap: space.sm, alignItems: 'center' },
  // The button keeps its full label; the input gives way, not the other way round.
  recordSlot: { flexShrink: 0 },
  input: {
    flex: 1,
    // A web <input> will not shrink below its intrinsic width unless this is 0.
    minWidth: 0,
    minHeight: size.touchMin,
    borderRadius: radius.md,
    backgroundColor: color.surfaceRaised,
    borderWidth: size.hairline,
    borderColor: color.border,
    paddingHorizontal: space.md,
    fontFamily: font.bodySemibold,
    fontSize: fontSize.body,
    color: color.ink,
    fontVariant: ['tabular-nums'],
  },
  error: {
    fontFamily: font.body,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: color.danger,
  },
  note: {
    fontFamily: font.body,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: color.inkMuted,
  },
  section: { gap: space.xs },
  list: {
    backgroundColor: color.surface,
    borderRadius: radius.lg,
    borderWidth: size.hairline,
    borderColor: color.border,
    paddingHorizontal: space.md,
  },
  divider: { height: size.hairline, backgroundColor: color.border },
  entryRow: {
    minHeight: size.touchMin,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  entryDay: {
    fontFamily: font.body,
    fontSize: fontSize.body,
    color: color.ink,
  },
  entryValue: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.body,
    color: color.ink,
    fontVariant: ['tabular-nums'],
  },
  soon: {
    backgroundColor: color.surface,
    borderRadius: radius.lg,
    borderWidth: size.hairline,
    borderColor: color.border,
    padding: space.md,
    gap: space.xxs,
  },
  soonTitle: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.body,
    color: color.inkSecondary,
  },
});
