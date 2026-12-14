import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Line, Path, Rect } from 'react-native-svg';

import { useDatabase } from '@/data/provider';
import type { SavedRoutine } from '@/domain/routine';
import type { Weekday, WeeklyPlan } from '@/domain/weekly-plan';
import { ExploreProgramsModal } from '@/features/routines/explore-programs-modal';
import type { RoutineTemplate, TrainingProgram } from '@/features/routines/routines-data';
import {
  copyRoutineForLifter,
  editableCopyId,
  TRAINING_PROGRAMS,
} from '@/features/routines/routines-data';
import { appAlert } from '@/ui/app-alert';
import { SearchIcon } from '@/ui/components';
import { decorativeSvg } from '@/ui/svg-a11y';
import { color, font, fontSize, lineHeight, radius, size, space } from '@/ui/theme';

const ALL_WEEKDAYS: readonly Weekday[] = [1, 2, 3, 4, 5, 6, 7];

const QUICK_BUILDER_EXERCISES: readonly string[] = [
  'Press banca',
  'Sentadilla trasera',
  'Peso muerto rumano',
  'Dominadas',
  'Press militar de pie',
  'Remo con barra',
  'Curl con barra EZ',
  'Extensión de tríceps en polea',
];

function ClipboardSvg() {
  return (
    <Svg width={size.icon} height={size.icon} viewBox="0 0 24 24" fill="none" {...decorativeSvg}>
      <Rect x="5" y="4" width="14" height="17" rx="2.2" stroke={color.ink} strokeWidth="1.8" />
      <Path
        d="M9 4.5H15V6.5C15 7.1 14.5 7.5 14 7.5H10C9.5 7.5 9 7.1 9 6.5V4.5Z"
        fill={color.surfaceRaised}
        stroke={color.ink}
        strokeWidth="1.5"
      />
      <Line
        x1="8.5"
        y1="11"
        x2="15.5"
        y2="11"
        stroke={color.ink}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <Line
        x1="8.5"
        y1="14.5"
        x2="15.5"
        y2="14.5"
        stroke={color.ink}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <Line
        x1="8.5"
        y1="18"
        x2="13"
        y2="18"
        stroke={color.ink}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </Svg>
  );
}

function PlusSvg() {
  return (
    <Svg width={size.icon} height={size.icon} viewBox="0 0 24 24" fill="none" {...decorativeSvg}>
      <Line
        x1="12"
        y1="5"
        x2="12"
        y2="19"
        stroke={color.ink}
        strokeWidth="2"
        strokeLinecap="round"
      />
      <Line
        x1="5"
        y1="12"
        x2="19"
        y2="12"
        stroke={color.ink}
        strokeWidth="2"
        strokeLinecap="round"
      />
    </Svg>
  );
}

function ArrowRightSvg() {
  return (
    <Svg width={size.icon} height={size.icon} viewBox="0 0 24 24" fill="none" {...decorativeSvg}>
      <Line
        x1="5"
        y1="12"
        x2="19"
        y2="12"
        stroke={color.ink}
        strokeWidth="2"
        strokeLinecap="round"
      />
      <Path
        d="M13 6L19 12L13 18"
        stroke={color.ink}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export interface RoutinesHubProps {
  availableExerciseNames?: readonly string[];
  programs?: readonly TrainingProgram[];
  onStartEmptyWorkout?: () => void;
  onStartRoutine: (routine: RoutineTemplate) => void;
}

export function RoutinesHub({
  availableExerciseNames,
  programs = TRAINING_PROGRAMS,
  onStartEmptyWorkout,
  onStartRoutine,
}: RoutinesHubProps) {
  const [activeTab, setActiveTab] = useState<'routines' | 'trainer'>('routines');
  const [exploreVisible, setExploreVisible] = useState(false);
  const [newRoutineVisible, setNewRoutineVisible] = useState(false);
  const [guideVisible, setGuideVisible] = useState(false);

  const { status, repositories } = useDatabase();
  const [savedRoutines, setSavedRoutines] = useState<SavedRoutine[]>([]);
  const [draftRoutineName, setDraftRoutineName] = useState('');
  const [selectedExercises, setSelectedExercises] = useState<string[]>([
    'Press banca',
    'Sentadilla trasera',
    'Remo con barra',
  ]);

  const isSaveDisabled = status !== 'ready' || !repositories;
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const loadSavedRoutines = useCallback(async () => {
    if (status !== 'ready' || !repositories) {
      if (isMountedRef.current) setSavedRoutines([]);
      return;
    }
    try {
      const list = await repositories.routine.list();
      if (isMountedRef.current) setSavedRoutines(list);
    } catch {
      if (isMountedRef.current) setSavedRoutines([]);
    }
  }, [status, repositories]);

  useEffect(() => {
    void loadSavedRoutines();
  }, [loadSavedRoutines]);

  const savedIds = useMemo(
    () => new Set(savedRoutines.map((routine) => routine.id)),
    [savedRoutines],
  );

  const builderExercises =
    availableExerciseNames && availableExerciseNames.length > 0
      ? availableExerciseNames.slice(0, 12)
      : QUICK_BUILDER_EXERCISES;

  const toggleDraftExercise = (name: string) => {
    setSelectedExercises((current) =>
      current.includes(name) ? current.filter((item) => item !== name) : [...current, name],
    );
  };

  const handleSaveNewRoutine = async () => {
    if (isSaveDisabled) return;
    const chosen =
      selectedExercises.length > 0 ? selectedExercises : ['Press banca', 'Sentadilla trasera'];
    const trimmedName = draftRoutineName.trim() || 'Mi rutina';
    const newRoutine: SavedRoutine = {
      id: `custom-routine-${Date.now()}`,
      name: trimmedName,
      subtitle: `${chosen.length} ejercicios`,
      exerciseNames: chosen,
      level: 'intermediate',
      goal: 'hypertrophy',
      equipment: 'gym',
      createdAt: new Date().toISOString(),
    };
    try {
      await repositories.routine.save(newRoutine);
      await loadSavedRoutines();
      if (isMountedRef.current) {
        setDraftRoutineName('');
        setNewRoutineVisible(false);
      }
    } catch {
      // S5: A failed save leaves the draft on screen and reports nothing to the console.
    }
  };

  const handleSaveFromExplore = async (routine: RoutineTemplate) => {
    if (isSaveDisabled) return;
    const existing = savedRoutines.find((item) => item.id === routine.id);
    const toSave: SavedRoutine = {
      ...routine,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
    };
    try {
      await repositories.routine.save(toSave);
      await loadSavedRoutines();
    } catch {
      // S5: A failed save leaves the list unchanged and reports nothing to the console.
    }
  };

  const [weeklyPlan, setWeeklyPlan] = useState<WeeklyPlan>({});

  useEffect(() => {
    if (status !== 'ready' || !repositories) return;
    let cancelled = false;
    // The plan is extra: without it Explorar only loses the «plan semanal» marker.
    void Promise.resolve()
      .then(() => repositories.weeklyPlan.get())
      .then((stored) => {
        if (!cancelled) setWeeklyPlan(stored);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [status, repositories]);

  // A program is the weekly plan when every day points at its routine, or at the
  // lifter's editable copy of it.
  const weeklyPlanProgramId =
    programs.find(
      (program) =>
        program.weeklyPlan !== undefined &&
        ALL_WEEKDAYS.every((weekday) => {
          const planned = program.weeklyPlan?.[weekday];
          const stored = weeklyPlan[weekday];
          return (
            stored === planned || (planned !== undefined && stored === editableCopyId(planned))
          );
        }),
    )?.id ?? null;

  const handleUseAsWeeklyPlan = async (program: TrainingProgram) => {
    if (isSaveDisabled || !program.weeklyPlan) return;
    try {
      // The lifter gets their own editable copy of each day, made once: a copy
      // already saved is kept, with the changes made to it.
      const have = new Set((await repositories.routine.list()).map((routine) => routine.id));
      const days = ALL_WEEKDAYS.flatMap((weekday) => {
        const routineId = program.weeklyPlan?.[weekday];
        return routineId ? [{ weekday, routineId }] : [];
      });
      const stamp = Date.now();
      const plan: WeeklyPlan = {};
      for (const [position, { weekday, routineId }] of days.entries()) {
        const template = program.routines.find((routine) => routine.id === routineId);
        if (!template) {
          plan[weekday] = routineId;
          continue;
        }
        const copyId = editableCopyId(routineId);
        if (!have.has(copyId)) {
          // The first day is the newest, so the list reads in week order.
          const createdAt = new Date(stamp + days.length - position).toISOString();
          await repositories.routine.save(copyRoutineForLifter(template, createdAt));
          have.add(copyId);
        }
        plan[weekday] = copyId;
      }
      // The program replaces the whole week: days it leaves out are cleared.
      for (const weekday of ALL_WEEKDAYS) {
        const routineId = plan[weekday];
        if (routineId) await repositories.weeklyPlan.set(weekday, routineId);
        else await repositories.weeklyPlan.clear(weekday);
      }
      await loadSavedRoutines();
      if (isMountedRef.current) setWeeklyPlan(plan);
    } catch {
      appAlert.alert('No se pudo guardar el plan semanal', 'Volvé a intentarlo.');
    }
  };

  /** Stores a saved routine the lifter edited in Explorar; the repository validates it. */
  const handleUpdateRoutine = async (routine: SavedRoutine) => {
    if (isSaveDisabled) return;
    try {
      await repositories.routine.save(routine);
      await loadSavedRoutines();
    } catch {
      appAlert.alert('No se pudo guardar la rutina', 'Volvé a intentarlo.');
    }
  };

  const handleStartFromExplore = (routine: RoutineTemplate) => {
    setExploreVisible(false);
    onStartRoutine(routine);
  };

  const trainerProgram = programs[0];

  return (
    <View style={styles.root} testID="routines-hub">
      <View style={styles.segmentedTabsRow} accessibilityRole="tablist">
        <Pressable
          accessibilityRole="tab"
          accessibilityLabel="Rutinas"
          accessibilityState={{ selected: activeTab === 'routines' }}
          testID="routines-tab-routines"
          onPress={() => setActiveTab('routines')}
          style={[styles.tabButton, activeTab === 'routines' ? styles.tabButtonActive : null]}
        >
          <Text
            style={[styles.tabButtonText, activeTab === 'routines' ? styles.tabTextActive : null]}
          >
            Rutinas
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="tab"
          accessibilityLabel="Entrenador"
          accessibilityState={{ selected: activeTab === 'trainer' }}
          testID="routines-tab-trainer"
          onPress={() => setActiveTab('trainer')}
          style={[styles.tabButton, activeTab === 'trainer' ? styles.tabButtonActive : null]}
        >
          <Text
            style={[styles.tabButtonText, activeTab === 'trainer' ? styles.tabTextActive : null]}
          >
            Entrenador
          </Text>
        </Pressable>
      </View>

      {activeTab === 'routines' ? (
        <View style={styles.hubBody}>
          {onStartEmptyWorkout ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Empezar entrenamiento vacío"
              testID="routines-start-empty"
              onPress={onStartEmptyWorkout}
              style={({ pressed }) => [
                styles.startEmptyButton,
                pressed ? styles.startEmptyButtonPressed : null,
              ]}
            >
              <PlusSvg />
              <Text style={styles.startEmptyText}>Empezar entrenamiento vacío</Text>
            </Pressable>
          ) : null}

          <View style={styles.sectionBlock}>
            <Text style={styles.sectionTitle} accessibilityRole="header">
              Rutinas
            </Text>

            <View style={styles.twinCardsRow}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Nueva rutina"
                testID="routines-new-routine"
                onPress={() => setNewRoutineVisible(true)}
                style={({ pressed }) => [
                  styles.squareActionCard,
                  pressed ? styles.squareActionCardPressed : null,
                ]}
              >
                <ClipboardSvg />
                <Text style={styles.squareActionLabel}>Nueva rutina</Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Explorar rutinas"
                testID="routines-explore-routines"
                onPress={() => setExploreVisible(true)}
                style={({ pressed }) => [
                  styles.squareActionCard,
                  pressed ? styles.squareActionCardPressed : null,
                ]}
              >
                <SearchIcon size={size.icon} strokeColor={color.ink} />
                <Text style={styles.squareActionLabel}>Explorar rutinas</Text>
              </Pressable>
            </View>
          </View>

          {savedRoutines.length > 0 ? (
            <View style={styles.savedSection} testID="routines-saved-list">
              <Text style={styles.savedHeader} accessibilityRole="header">
                Mis rutinas ({savedRoutines.length})
              </Text>
              {savedRoutines.map((routine) => (
                <View
                  key={routine.id}
                  style={styles.savedCard}
                  testID={`routines-saved-card-${routine.id}`}
                >
                  <View style={styles.savedInfo}>
                    <Text style={styles.savedTitle}>{routine.name}</Text>
                    <Text style={styles.savedExercises} numberOfLines={2}>
                      {routine.exerciseNames.join(' · ')}
                    </Text>
                  </View>

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Iniciar rutina guardada ${routine.name}`}
                    testID={`routines-start-saved-${routine.id}`}
                    onPress={() => onStartRoutine(routine)}
                    style={({ pressed }) => [
                      styles.startSavedBtn,
                      pressed ? styles.startSavedBtnPressed : null,
                    ]}
                  >
                    <Text style={styles.startSavedBtnText}>Iniciar rutina</Text>
                  </Pressable>
                </View>
              ))}
            </View>
          ) : null}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cómo empezar"
            testID="routines-how-to-start"
            onPress={() => setGuideVisible(true)}
            style={({ pressed }) => [
              styles.howToStartBanner,
              pressed ? styles.howToStartBannerPressed : null,
            ]}
          >
            <Text style={styles.howToStartText}>Cómo empezar</Text>
            <ArrowRightSvg />
          </Pressable>
        </View>
      ) : (
        <View style={styles.trainerTabBody} testID="routines-trainer-view">
          <View style={styles.trainerHeroCard}>
            <Text style={styles.trainerHeroTitle}>Entrenador inteligente</Text>
            <Text style={styles.trainerHeroSubtitle}>
              Programa según tus necesidades, nivel y equipamiento disponible.
            </Text>

            {trainerProgram ? (
              <View style={styles.trainerRecommendation}>
                <Text style={styles.trainerRecTitle}>{trainerProgram.title}</Text>
                {trainerProgram.routines.map((routine) => (
                  <View key={routine.id} style={styles.trainerRoutineRow}>
                    <View style={styles.savedInfo}>
                      <Text style={styles.savedTitle}>{routine.name}</Text>
                      <Text style={styles.savedExercises}>{routine.subtitle}</Text>
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Iniciar ${routine.name}`}
                      testID={`trainer-start-routine-${routine.id}`}
                      onPress={() => onStartRoutine(routine)}
                      style={styles.startSavedBtn}
                    >
                      <Text style={styles.startSavedBtnText}>Iniciar</Text>
                    </Pressable>
                  </View>
                ))}
              </View>
            ) : null}

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Ver todos los programas"
              testID="trainer-open-explore"
              onPress={() => setExploreVisible(true)}
              style={styles.trainerAllProgramsBtn}
            >
              <Text style={styles.trainerAllProgramsText}>Explorar todos los programas</Text>
            </Pressable>
          </View>
        </View>
      )}

      <ExploreProgramsModal
        visible={exploreVisible}
        savedRoutineIds={savedIds}
        programs={programs}
        saveDisabled={isSaveDisabled}
        onClose={() => setExploreVisible(false)}
        onStartRoutine={handleStartFromExplore}
        onSaveRoutine={(routine) => void handleSaveFromExplore(routine)}
        onUseAsWeeklyPlan={(program) => void handleUseAsWeeklyPlan(program)}
        weeklyPlanProgramId={weeklyPlanProgramId}
        weeklyPlanDisabled={isSaveDisabled}
        savedRoutines={savedRoutines}
        onUpdateRoutine={(routine) => void handleUpdateRoutine(routine)}
      />

      {/* Nueva rutina modal */}
      <Modal
        visible={newRoutineVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setNewRoutineVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <SafeAreaView style={styles.modalSheet} edges={['bottom']} testID="new-routine-modal">
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle} accessibilityRole="header">
                Nueva rutina
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Cerrar creación de rutina"
                testID="new-routine-close"
                onPress={() => setNewRoutineVisible(false)}
                style={styles.modalCloseBtn}
              >
                <Text style={styles.modalCloseText}>Cancelar</Text>
              </Pressable>
            </View>

            <TextInput
              value={draftRoutineName}
              onChangeText={setDraftRoutineName}
              placeholder="Nombre de la rutina (ej. Día de Pecho)"
              placeholderTextColor={color.inkMuted}
              accessibilityLabel="Nombre de la rutina"
              testID="new-routine-name-input"
              style={styles.routineNameInput}
            />

            <Text style={styles.modalSubheading}>Seleccioná ejercicios base</Text>

            <ScrollView contentContainerStyle={styles.exercisePillsWrap}>
              {builderExercises.map((exName) => {
                const selected = selectedExercises.includes(exName);
                return (
                  <Pressable
                    key={exName}
                    accessibilityRole="button"
                    accessibilityLabel={`Incluir ${exName}`}
                    accessibilityState={{ selected }}
                    testID={`new-routine-exercise-${exName}`}
                    onPress={() => toggleDraftExercise(exName)}
                    style={[styles.exerciseChip, selected ? styles.exerciseChipSelected : null]}
                  >
                    <Text
                      style={[
                        styles.exerciseChipText,
                        selected ? styles.exerciseChipTextSelected : null,
                      ]}
                    >
                      {exName}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Guardar nueva rutina"
              accessibilityState={{ disabled: isSaveDisabled }}
              testID="new-routine-save"
              disabled={isSaveDisabled}
              onPress={() => void handleSaveNewRoutine()}
              style={({ pressed }) => [
                styles.saveRoutineBtn,
                pressed && !isSaveDisabled ? styles.saveRoutineBtnPressed : null,
                isSaveDisabled ? styles.saveRoutineBtnDisabled : null,
              ]}
            >
              <Text
                style={[
                  styles.saveRoutineBtnText,
                  isSaveDisabled ? styles.saveRoutineBtnTextDisabled : null,
                ]}
              >
                Guardar rutina
              </Text>
            </Pressable>
          </SafeAreaView>
        </View>
      </Modal>

      {/* Cómo empezar onboarding sheet */}
      <Modal
        visible={guideVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setGuideVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.guideSheet} testID="how-to-start-modal">
            <Text style={styles.modalTitle} accessibilityRole="header">
              Cómo empezar
            </Text>
            <Text style={styles.guideStepText}>
              1. Elegí un programa prearmado en Explorar rutinas (Push/Pull/Legs, Full Body o
              Mancuernas en casa).
            </Text>
            <Text style={styles.guideStepText}>
              2. Tocá Iniciar rutina para cargar todos los ejercicios en tu entrenamiento activo.
            </Text>
            <Text style={styles.guideStepText}>
              3. Registrá cada serie en dos toques y descansá con el cronómetro automático.
            </Text>

            <View style={styles.guideActionsRow}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Cerrar guía"
                testID="how-to-start-close"
                onPress={() => setGuideVisible(false)}
                style={styles.guideSecondaryBtn}
              >
                <Text style={styles.guideSecondaryBtnText}>Cerrar</Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Ir a explorar programas"
                testID="how-to-start-explore"
                onPress={() => {
                  setGuideVisible(false);
                  setExploreVisible(true);
                }}
                style={styles.guidePrimaryBtn}
              >
                <Text style={styles.guidePrimaryBtnText}>Explorar rutinas</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: space.lg,
  },
  segmentedTabsRow: {
    flexDirection: 'row',
    borderBottomWidth: size.hairline,
    borderBottomColor: color.border,
  },
  tabButton: {
    flex: 1,
    minHeight: size.touchMin,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: size.activeBar,
    borderBottomColor: 'transparent',
  },
  tabButtonActive: {
    borderBottomColor: color.accent,
  },
  tabButtonText: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: color.inkSecondary,
  },
  tabTextActive: {
    color: color.ink,
  },
  hubBody: {
    gap: space.lg,
  },
  startEmptyButton: {
    minHeight: size.touchMin,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.md,
    borderRadius: radius.md,
    backgroundColor: color.surfaceRaised,
    borderWidth: size.hairline,
    borderColor: color.border,
  },
  startEmptyButtonPressed: {
    backgroundColor: color.surface,
  },
  startEmptyText: {
    fontFamily: font.bodyMedium,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: color.ink,
  },
  sectionBlock: {
    gap: space.sm,
  },
  sectionTitle: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.headline,
    lineHeight: lineHeight.headline,
    color: color.ink,
  },
  twinCardsRow: {
    flexDirection: 'row',
    gap: space.md,
  },
  squareActionCard: {
    flex: 1,
    minHeight: space.huge + space.xxxl,
    borderRadius: radius.md,
    backgroundColor: color.surfaceRaised,
    borderWidth: size.hairline,
    borderColor: color.border,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.md,
    gap: space.sm,
  },
  squareActionCardPressed: {
    backgroundColor: color.surface,
  },
  squareActionLabel: {
    fontFamily: font.bodyMedium,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: color.ink,
    textAlign: 'center',
  },
  savedSection: {
    gap: space.sm,
  },
  savedHeader: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.inkSecondary,
    fontVariant: ['tabular-nums'],
  },
  savedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
    padding: space.md,
    borderRadius: radius.md,
    backgroundColor: color.surface,
    borderWidth: size.hairline,
    borderColor: color.border,
  },
  savedInfo: {
    flex: 1,
    gap: space.xxs,
  },
  savedTitle: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: color.ink,
  },
  savedExercises: {
    fontFamily: font.body,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: color.inkSecondary,
  },
  startSavedBtn: {
    minHeight: size.touchMin,
    paddingHorizontal: space.md,
    borderRadius: radius.md,
    backgroundColor: color.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  startSavedBtnPressed: {
    backgroundColor: color.accentPressed,
  },
  startSavedBtnText: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.bg,
  },
  howToStartBanner: {
    minHeight: size.setRow,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.lg,
    borderRadius: radius.lg,
    backgroundColor: color.surfaceRaised,
    borderWidth: size.hairline,
    borderColor: color.border,
  },
  howToStartBannerPressed: {
    backgroundColor: color.surface,
  },
  howToStartText: {
    fontFamily: font.bodyMedium,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: color.ink,
  },
  trainerTabBody: {
    gap: space.md,
  },
  trainerHeroCard: {
    backgroundColor: color.surface,
    borderRadius: radius.md,
    borderWidth: size.hairline,
    borderColor: color.border,
    padding: space.md,
    gap: space.md,
  },
  trainerHeroTitle: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.headline,
    lineHeight: lineHeight.headline,
    color: color.ink,
  },
  trainerHeroSubtitle: {
    fontFamily: font.body,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.inkSecondary,
  },
  trainerRecommendation: {
    gap: space.sm,
  },
  trainerRecTitle: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.ink,
  },
  trainerRoutineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
    padding: space.sm,
    borderRadius: radius.sm,
    backgroundColor: color.surfaceRaised,
  },
  trainerAllProgramsBtn: {
    minHeight: size.touchMin,
    borderRadius: radius.md,
    backgroundColor: color.surfaceRaised,
    borderWidth: size.hairline,
    borderColor: color.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trainerAllProgramsText: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.ink,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: color.bg,
    justifyContent: 'flex-end',
  },
  modalSheet: {
    maxHeight: '85%',
    backgroundColor: color.surfaceRaised,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    borderTopWidth: size.hairline,
    borderColor: color.border,
    padding: space.lg,
    gap: space.md,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.headline,
    lineHeight: lineHeight.headline,
    color: color.ink,
  },
  modalCloseBtn: {
    minHeight: size.touchMin,
    minWidth: size.touchMin,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.sm,
  },
  modalCloseText: {
    fontFamily: font.bodyMedium,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.inkSecondary,
  },
  routineNameInput: {
    minHeight: size.touchMin,
    borderRadius: radius.md,
    backgroundColor: color.surface,
    borderWidth: size.hairline,
    borderColor: color.border,
    paddingHorizontal: space.md,
    fontFamily: font.body,
    fontSize: fontSize.body,
    color: color.ink,
  },
  modalSubheading: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.inkSecondary,
  },
  exercisePillsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.xs,
  },
  exerciseChip: {
    minHeight: size.touchMin,
    paddingHorizontal: space.md,
    borderRadius: radius.md,
    backgroundColor: color.surface,
    borderWidth: size.hairline,
    borderColor: color.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exerciseChipSelected: {
    borderColor: color.accent,
    backgroundColor: color.accentSubtle,
  },
  exerciseChipText: {
    fontFamily: font.bodyMedium,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.ink,
  },
  exerciseChipTextSelected: {
    fontFamily: font.bodySemibold,
  },
  saveRoutineBtn: {
    minHeight: size.touchMin,
    borderRadius: radius.md,
    backgroundColor: color.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveRoutineBtnPressed: {
    backgroundColor: color.accentPressed,
  },
  saveRoutineBtnDisabled: {
    backgroundColor: color.surfaceRaised,
    opacity: 0.5,
  },
  saveRoutineBtnText: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: color.bg,
  },
  saveRoutineBtnTextDisabled: {
    color: color.inkMuted,
  },
  guideSheet: {
    margin: space.lg,
    backgroundColor: color.surfaceRaised,
    borderRadius: radius.lg,
    borderWidth: size.hairline,
    borderColor: color.border,
    padding: space.lg,
    gap: space.md,
  },
  guideStepText: {
    fontFamily: font.body,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.ink,
    fontVariant: ['tabular-nums'],
  },
  guideActionsRow: {
    flexDirection: 'row',
    gap: space.sm,
  },
  guideSecondaryBtn: {
    flex: 1,
    minHeight: size.touchMin,
    borderRadius: radius.md,
    backgroundColor: color.surface,
    borderWidth: size.hairline,
    borderColor: color.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guideSecondaryBtnText: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.ink,
  },
  guidePrimaryBtn: {
    flex: 1,
    minHeight: size.touchMin,
    borderRadius: radius.md,
    backgroundColor: color.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guidePrimaryBtnText: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.bg,
  },
});
