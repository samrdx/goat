import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useDatabase } from '@/data/provider';
import type {
  Equipment,
  Exercise,
  MuscleGroup,
  PersonalRecord,
  PersonalRecordKind,
  WorkoutSet,
} from '@/domain/types';
import { getExerciseImageUrls } from '@/features/exercises/exercise-images-data';
import { getExerciseMetadata } from '@/features/exercises/musclewiki-metadata';
import { Card, ExerciseAvatarIcon, ExerciseBodymapSvg } from '@/ui/components';
import { color, font, fontSize, lineHeight, radius, size, space } from '@/ui/theme';

const RECENT_SETS_LIMIT = 20;
const DEMO_BADGE_SIZE = size.setRow;
const BODYMAP_WIDTH = space.huge * 3 + space.xl;
const BODYMAP_HEIGHT = space.huge * 2 + space.sm;
const STEP_BADGE_SIZE = space.xl + space.xxs;

const MUSCLE_LABELS: Record<MuscleGroup, string> = {
  chest: 'Pecho',
  back: 'Espalda',
  shoulders: 'Hombros',
  biceps: 'Bíceps',
  triceps: 'Tríceps',
  quads: 'Cuádriceps',
  hamstrings: 'Isquiotibiales',
  glutes: 'Glúteos',
  calves: 'Gemelos',
  core: 'Core',
  forearms: 'Antebrazos',
};

const EQUIPMENT_LABELS: Record<Equipment, string> = {
  barbell: 'Barra',
  dumbbell: 'Mancuerna',
  machine: 'Máquina',
  cable: 'Polea',
  bodyweight: 'Peso corporal',
  other: 'Otro',
};

const PR_KIND_LABELS: Record<PersonalRecordKind | 'estimated_1rm', string> = {
  max_weight: 'Peso máximo',
  max_reps_at_weight: 'Máximas repeticiones',
  best_1rm_estimate: '1RM estimado',
  estimated_1rm: '1RM estimado',
};

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('es-AR', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatRecordValue(record: PersonalRecord): string {
  const kind = record.kind as PersonalRecordKind | 'estimated_1rm';
  if (kind === 'best_1rm_estimate' || kind === 'estimated_1rm') {
    const formatted = Number.isInteger(record.value)
      ? String(record.value)
      : record.value.toFixed(1);
    return `${formatted} kg`;
  }
  if (kind === 'max_weight') {
    return `${record.value} kg`;
  }
  return `${record.value} reps`;
}

export function ExerciseDetailScreen() {
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const resolvedId = Array.isArray(params.id) ? params.id[0] : params.id;
  const exerciseId = resolvedId?.trim() ?? '';

  const { status, repositories } = useDatabase();

  const [loading, setLoading] = useState(true);
  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [records, setRecords] = useState<PersonalRecord[]>([]);
  const [recentSets, setRecentSets] = useState<WorkoutSet[]>([]);
  const [activePhotoPhase, setActivePhotoPhase] = useState<'start' | 'end'>('start');

  useEffect(() => {
    let cancelled = false;

    if (!exerciseId) {
      setExercise(null);
      setRecords([]);
      setRecentSets([]);
      setLoading(false);
      return;
    }

    if (!repositories) {
      return;
    }

    setLoading(true);
    Promise.all([
      repositories.exercise.getById(exerciseId),
      repositories.pr.listByExercise(exerciseId),
      repositories.session.getLastSetsForExercise(exerciseId, RECENT_SETS_LIMIT),
    ])
      .then(([foundExercise, loadedRecords, loadedSets]) => {
        if (cancelled) return;
        setExercise(foundExercise);
        setRecords(loadedRecords);
        setRecentSets(loadedSets);
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setExercise(null);
        setRecords([]);
        setRecentSets([]);
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [exerciseId, repositories]);

  if (!exerciseId) {
    return (
      <View style={styles.centered} testID="exercise-detail-missing-id">
        <Text style={styles.messageText}>Falta el identificador del ejercicio.</Text>
      </View>
    );
  }

  if (status === 'loading' || loading) {
    return (
      <View style={styles.centered} testID="exercise-detail-loading">
        <Text style={styles.messageText}>Cargando ejercicio…</Text>
      </View>
    );
  }

  if (!exercise) {
    return (
      <View style={styles.centered} testID="exercise-detail-not-found">
        <Text style={styles.messageText}>No se encontró el ejercicio solicitado.</Text>
      </View>
    );
  }

  const muscleLabel = MUSCLE_LABELS[exercise.primaryMuscle] ?? exercise.primaryMuscle;
  const equipmentLabel = EQUIPMENT_LABELS[exercise.equipment] ?? exercise.equipment;
  const metadata = getExerciseMetadata(exercise);
  const photoUrls = getExerciseImageUrls(exercise.name);
  const secondaryMusclesLabel =
    metadata.secondaryMuscles.length > 0
      ? metadata.secondaryMuscles.map((muscle) => MUSCLE_LABELS[muscle] ?? muscle).join(', ')
      : 'Ninguno';

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']} testID="exercise-detail-screen">
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.headerBlock} testID="exercise-detail-header">
          <Text style={styles.title} accessibilityRole="header">
            {exercise.name}
          </Text>
          <Text style={styles.metaText} testID="exercise-detail-meta">
            {muscleLabel} · {equipmentLabel}
          </Text>
        </View>

        {photoUrls ? (
          <View style={styles.photoCard} testID="exercise-detail-photos">
            <View style={styles.photoHeader}>
              <View style={styles.photoHeaderTextCol}>
                <Text style={styles.photoTitle}>Técnica en estudio</Text>
                <Text style={styles.photoSubtitle}>
                  {activePhotoPhase === 'start'
                    ? 'Fase 1: Posición inicial'
                    : 'Fase 2: Ejecución y bloqueo'}
                </Text>
              </View>

              <View style={styles.photoPhaseTabsRow} accessibilityRole="tablist">
                <Pressable
                  accessibilityRole="tab"
                  accessibilityLabel="Fase 1: Posición inicial"
                  accessibilityState={{ selected: activePhotoPhase === 'start' }}
                  testID="exercise-photo-tab-start"
                  onPress={() => setActivePhotoPhase('start')}
                  style={[
                    styles.photoPhaseTab,
                    activePhotoPhase === 'start' ? styles.photoPhaseTabActive : null,
                  ]}
                >
                  <Text
                    style={[
                      styles.photoPhaseTabText,
                      activePhotoPhase === 'start' ? styles.photoPhaseTabTextActive : null,
                    ]}
                  >
                    Inicio
                  </Text>
                </Pressable>

                <Pressable
                  accessibilityRole="tab"
                  accessibilityLabel="Fase 2: Ejecución y bloqueo"
                  accessibilityState={{ selected: activePhotoPhase === 'end' }}
                  testID="exercise-photo-tab-end"
                  onPress={() => setActivePhotoPhase('end')}
                  style={[
                    styles.photoPhaseTab,
                    activePhotoPhase === 'end' ? styles.photoPhaseTabActive : null,
                  ]}
                >
                  <Text
                    style={[
                      styles.photoPhaseTabText,
                      activePhotoPhase === 'end' ? styles.photoPhaseTabTextActive : null,
                    ]}
                  >
                    Bloqueo
                  </Text>
                </Pressable>
              </View>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Alternar fase de la foto"
              testID="exercise-photo-frame"
              onPress={() =>
                setActivePhotoPhase((current) => (current === 'start' ? 'end' : 'start'))
              }
              style={styles.photoFrame}
            >
              <Image
                source={{ uri: activePhotoPhase === 'start' ? photoUrls.start : photoUrls.end }}
                style={styles.photoImage}
                resizeMode="cover"
                accessibilityRole="image"
                accessibilityLabel={`${exercise.name} - ${
                  activePhotoPhase === 'start' ? 'Posición inicial' : 'Posición final'
                }`}
                testID="exercise-photo-image"
              />
              <View style={styles.photoBadgeOverlay}>
                <Text style={styles.photoBadgeText}>
                  {activePhotoPhase === 'start' ? '1 / 2' : '2 / 2'} · Toca para alternar
                </Text>
              </View>
            </Pressable>
          </View>
        ) : null}

        <View style={styles.bodymapCard} testID="exercise-detail-bodymap">
          <View style={styles.demoBanner}>
            <View style={styles.demoAvatarBadge}>
              <ExerciseAvatarIcon
                muscle={exercise.primaryMuscle}
                equipment={exercise.equipment}
                exerciseName={exercise.name}
                size={space.xxl + space.xs}
              />
            </View>
            <View style={styles.demoTextCol}>
              <Text style={styles.demoTitle}>Mapa muscular y movimiento</Text>
              <Text style={styles.demoSubtitle}>
                Principal: {muscleLabel} · Secundarios: {secondaryMusclesLabel}
              </Text>
            </View>
          </View>

          <View style={styles.bodymapCanvas}>
            <ExerciseBodymapSvg
              primaryMuscle={exercise.primaryMuscle}
              secondaryMuscles={metadata.secondaryMuscles}
              width={BODYMAP_WIDTH}
              height={BODYMAP_HEIGHT}
            />
            <View style={styles.bodymapLabelsRow}>
              <Text style={styles.bodymapLabel}>Vista frontal</Text>
              <Text style={styles.bodymapLabel}>Vista posterior</Text>
            </View>
          </View>
        </View>

        <View style={styles.attributesWrap} testID="exercise-detail-attributes">
          <View style={styles.attributePill}>
            <Text style={styles.attributePillText}>Fuerza: {metadata.forceLabel}</Text>
          </View>
          <View style={styles.attributePill}>
            <Text style={styles.attributePillText}>Mecánica: {metadata.mechanicLabel}</Text>
          </View>
          <View style={styles.attributePill}>
            <Text style={styles.attributePillText}>Nivel: {metadata.difficultyLabel}</Text>
          </View>
          <View style={styles.attributePill}>
            <Text style={styles.attributePillText}>Agarre: {metadata.gripLabel}</Text>
          </View>
          <View style={styles.attributePill}>
            <Text style={styles.attributePillText}>
              Músculos secundarios: {secondaryMusclesLabel}
            </Text>
          </View>
        </View>

        <View style={styles.section} testID="exercise-detail-steps">
          <Text style={styles.sectionTitle} accessibilityRole="header">
            Ejecución paso a paso
          </Text>
          <View style={styles.stepsCard}>
            {metadata.steps.map((step, index) => {
              const stepNumber = index + 1;
              return (
                <View
                  key={`step-${stepNumber}`}
                  style={styles.stepRow}
                  testID={`exercise-detail-step-${stepNumber}`}
                >
                  <View style={styles.stepBadge}>
                    <Text
                      style={styles.stepNumberText}
                      testID={`exercise-detail-step-number-${stepNumber}`}
                    >
                      {stepNumber}
                    </Text>
                  </View>
                  <Text style={styles.stepBodyText}>{step}</Text>
                </View>
              );
            })}
          </View>
        </View>

        <View style={styles.section} testID="exercise-detail-records">
          <Text style={styles.sectionTitle} accessibilityRole="header">
            Récords personales
          </Text>
          {records.length === 0 ? (
            <Card
              title="Sin récords personales todavía."
              subtitle="Completá una sesión con este ejercicio para registrar marcas."
              testID="exercise-detail-records-empty"
            />
          ) : (
            records.map((record) => {
              const kindKey = record.kind as PersonalRecordKind | 'estimated_1rm';
              const kindLabel = PR_KIND_LABELS[kindKey] ?? record.kind;
              return (
                <View
                  key={record.id}
                  style={styles.rowCard}
                  testID={`exercise-detail-pr-${record.id}`}
                >
                  <View style={styles.rowInfo}>
                    <Text style={styles.rowPrimaryLabel}>{kindLabel}</Text>
                    <Text style={styles.rowDateText}>{formatDate(record.achievedAt)}</Text>
                  </View>
                  <Text
                    style={styles.numericValue}
                    testID={`exercise-detail-pr-value-${record.id}`}
                  >
                    {formatRecordValue(record)}
                  </Text>
                </View>
              );
            })
          )}
        </View>

        <View style={styles.section} testID="exercise-detail-sets">
          <Text style={styles.sectionTitle} accessibilityRole="header">
            Series recientes
          </Text>
          {recentSets.length === 0 ? (
            <Card
              title="Sin series registradas todavía."
              subtitle="Las últimas series completadas aparecerán acá."
              testID="exercise-detail-sets-empty"
            />
          ) : (
            recentSets.map((set) => (
              <View key={set.id} style={styles.rowCard} testID={`exercise-detail-set-${set.id}`}>
                <Text style={styles.numericValue} testID={`exercise-detail-set-metrics-${set.id}`}>
                  {set.weightKg} kg × {set.reps} reps
                </Text>
                <Text style={styles.setDateText} testID={`exercise-detail-set-date-${set.id}`}>
                  {formatDate(set.completedAt)}
                </Text>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

export default ExerciseDetailScreen;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  content: { padding: space.lg, gap: space.lg, paddingBottom: space.huge },
  centered: {
    flex: 1,
    backgroundColor: color.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.lg,
  },
  messageText: {
    fontFamily: font.body,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: color.inkSecondary,
    textAlign: 'center',
  },
  headerBlock: {
    gap: space.xxs,
  },
  title: {
    fontFamily: font.display,
    fontSize: fontSize.title,
    lineHeight: lineHeight.title,
    color: color.ink,
    textTransform: 'uppercase',
  },
  metaText: {
    fontFamily: font.bodyMedium,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.inkSecondary,
  },
  bodymapCard: {
    backgroundColor: color.surface,
    borderRadius: radius.md,
    borderWidth: size.hairline,
    borderColor: color.border,
    padding: space.md,
    gap: space.md,
  },
  demoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  demoAvatarBadge: {
    width: DEMO_BADGE_SIZE,
    height: DEMO_BADGE_SIZE,
    borderRadius: radius.pill,
    backgroundColor: color.surfaceRaised,
    borderWidth: size.hairline,
    borderColor: color.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  demoTextCol: {
    flex: 1,
    gap: space.xxs,
  },
  demoTitle: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.ink,
  },
  demoSubtitle: {
    fontFamily: font.body,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: color.inkSecondary,
  },
  bodymapCanvas: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: color.bg,
    borderRadius: radius.sm,
    borderWidth: size.hairline,
    borderColor: color.border,
    paddingVertical: space.sm,
    paddingHorizontal: space.md,
    gap: space.xs,
  },
  bodymapLabelsRow: {
    width: BODYMAP_WIDTH,
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  bodymapLabel: {
    fontFamily: font.bodyMedium,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: color.inkSecondary,
  },
  attributesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.xs,
  },
  attributePill: {
    backgroundColor: color.surfaceRaised,
    borderRadius: radius.pill,
    borderWidth: size.hairline,
    borderColor: color.border,
    paddingHorizontal: space.sm,
    paddingVertical: space.xs,
  },
  attributePillText: {
    fontFamily: font.bodyMedium,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: color.ink,
  },
  stepsCard: {
    backgroundColor: color.surface,
    borderRadius: radius.md,
    borderWidth: size.hairline,
    borderColor: color.border,
    padding: space.md,
    gap: space.sm,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.sm,
  },
  stepBadge: {
    width: STEP_BADGE_SIZE,
    height: STEP_BADGE_SIZE,
    borderRadius: radius.pill,
    backgroundColor: color.surfaceRaised,
    borderWidth: size.hairline,
    borderColor: color.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumberText: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: color.ink,
    fontVariant: ['tabular-nums'],
  },
  stepBodyText: {
    flex: 1,
    fontFamily: font.body,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.ink,
  },
  section: {
    gap: space.xs,
  },
  sectionTitle: {
    fontFamily: font.display,
    fontSize: fontSize.headline,
    lineHeight: lineHeight.headline,
    color: color.ink,
    textTransform: 'uppercase',
  },
  rowCard: {
    minHeight: size.touchMin,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    backgroundColor: color.surface,
    borderRadius: radius.md,
    borderWidth: size.hairline,
    borderColor: color.border,
  },
  rowInfo: {
    flex: 1,
    gap: space.xxs,
  },
  rowPrimaryLabel: {
    fontFamily: font.bodyMedium,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.ink,
  },
  rowDateText: {
    fontFamily: font.body,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: color.inkMuted,
    fontVariant: ['tabular-nums'],
  },
  numericValue: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: color.ink,
    fontVariant: ['tabular-nums'],
  },
  setDateText: {
    fontFamily: font.body,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: color.inkSecondary,
    fontVariant: ['tabular-nums'],
  },
  photoCard: {
    backgroundColor: color.surface,
    borderRadius: radius.md,
    borderWidth: size.hairline,
    borderColor: color.border,
    padding: space.md,
    gap: space.sm,
  },
  photoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  photoHeaderTextCol: {
    flex: 1,
    gap: space.xxs,
  },
  photoTitle: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: color.ink,
  },
  photoSubtitle: {
    fontFamily: font.body,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.inkSecondary,
  },
  photoPhaseTabsRow: {
    flexDirection: 'row',
    backgroundColor: color.surfaceRaised,
    borderRadius: radius.sm,
    padding: space.xxs,
    gap: space.xxs,
  },
  photoPhaseTab: {
    minHeight: space.xl,
    paddingHorizontal: space.sm,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoPhaseTabActive: {
    backgroundColor: color.surface,
    borderWidth: size.hairline,
    borderColor: color.accent,
  },
  photoPhaseTabText: {
    fontFamily: font.bodyMedium,
    fontSize: fontSize.caption,
    color: color.inkSecondary,
  },
  photoPhaseTabTextActive: {
    fontFamily: font.bodySemibold,
    color: color.ink,
  },
  photoFrame: {
    position: 'relative',
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: radius.sm,
    overflow: 'hidden',
    backgroundColor: color.bg,
    borderWidth: size.hairline,
    borderColor: color.border,
  },
  photoImage: {
    width: '100%',
    height: '100%',
  },
  photoBadgeOverlay: {
    position: 'absolute',
    bottom: space.sm,
    right: space.sm,
    backgroundColor: 'rgba(10, 11, 13, 0.75)',
    paddingHorizontal: space.sm,
    paddingVertical: space.xxs,
    borderRadius: radius.pill,
    borderWidth: size.hairline,
    borderColor: color.border,
  },
  photoBadgeText: {
    fontFamily: font.bodyMedium,
    fontSize: fontSize.caption,
    color: color.inkSecondary,
    fontVariant: ['tabular-nums'],
  },
});
