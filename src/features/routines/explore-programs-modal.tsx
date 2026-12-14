import { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import type { RoutineExerciseTarget, SavedRoutine } from '@/domain/routine';
import type {
  ProgramEquipment,
  ProgramGoal,
  ProgramLevel,
  RoutineTemplate,
  TrainingProgram,
} from '@/features/routines/routines-data';
import {
  EQUIPMENT_PROGRAM_LABELS,
  GOAL_FILTER_LABELS,
  LEVEL_FILTER_LABELS,
  TRAINING_PROGRAMS,
} from '@/features/routines/routines-data';
import { formatTargetFull } from '@/features/workout/routine-targets';
import { TargetSheet } from '@/features/workout/target-sheet';
import { decorativeSvg } from '@/ui/svg-a11y';
import { color, font, fontSize, lineHeight, radius, size, space } from '@/ui/theme';

const POSTER_WIDTH = space.huge * 2 + space.xs;
const POSTER_SVG_SIZE = space.xxxl + space.xs;

function SlidersIcon() {
  return (
    <Svg width={space.md} height={space.md} viewBox="0 0 20 20" fill="none" {...decorativeSvg}>
      <Line x1="3" y1="6" x2="17" y2="6" stroke={color.ink} strokeWidth="1.8" />
      <Circle cx="7" cy="6" r="2.2" fill={color.bg} stroke={color.ink} strokeWidth="1.6" />
      <Line x1="3" y1="14" x2="17" y2="14" stroke={color.ink} strokeWidth="1.8" />
      <Circle cx="13" cy="14" r="2.2" fill={color.bg} stroke={color.ink} strokeWidth="1.6" />
    </Svg>
  );
}

function PosterEquipmentGraphic({ equipment }: { equipment: ProgramEquipment }) {
  if (equipment === 'dumbbell') {
    return (
      <Svg
        width={POSTER_SVG_SIZE}
        height={POSTER_SVG_SIZE}
        viewBox="0 0 48 48"
        fill="none"
        {...decorativeSvg}
      >
        <Line x1="12" y1="28" x2="36" y2="28" stroke={color.bg} strokeWidth="3" />
        <Rect x="7" y="18" width="6" height="20" rx="2" fill={color.bg} />
        <Rect x="35" y="18" width="6" height="20" rx="2" fill={color.bg} />
        <Rect x="10" y="21" width="4" height="14" rx="1" fill={color.inkMuted} />
        <Rect x="34" y="21" width="4" height="14" rx="1" fill={color.inkMuted} />
      </Svg>
    );
  }

  if (equipment === 'bodyweight') {
    return (
      <Svg
        width={POSTER_SVG_SIZE}
        height={POSTER_SVG_SIZE}
        viewBox="0 0 48 48"
        fill="none"
        {...decorativeSvg}
      >
        <Path
          d="M10 42V10H38V42"
          stroke={color.bg}
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Line x1="6" y1="42" x2="42" y2="42" stroke={color.bg} strokeWidth="3" />
        <Line x1="16" y1="22" x2="32" y2="22" stroke={color.inkMuted} strokeWidth="2.4" />
      </Svg>
    );
  }

  return (
    <Svg
      width={POSTER_SVG_SIZE}
      height={POSTER_SVG_SIZE}
      viewBox="0 0 48 48"
      fill="none"
      {...decorativeSvg}
    >
      {/* Multi-station gym machine silhouette matching Screenshot 2 */}
      <Path
        d="M14 42V10H34V42"
        stroke={color.inkMuted}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Line x1="10" y1="10" x2="38" y2="10" stroke={color.bg} strokeWidth="2.6" />
      <Rect x="28" y="18" width="7" height="20" rx="1.5" fill={color.bg} />
      <Rect x="15" y="26" width="9" height="4" rx="1.5" fill={color.bg} />
      <Rect x="18" y="17" width="4" height="9" rx="1.5" fill={color.bg} />
      <Line x1="8" y1="42" x2="40" y2="42" stroke={color.bg} strokeWidth="2.8" />
    </Svg>
  );
}

const LEVEL_CYCLE: readonly (ProgramLevel | 'all')[] = [
  'all',
  'beginner',
  'intermediate',
  'advanced',
];
const GOAL_CYCLE: readonly (ProgramGoal | 'all')[] = ['all', 'hypertrophy', 'strength', 'general'];
const EQUIPMENT_CYCLE: readonly (ProgramEquipment | 'all')[] = [
  'all',
  'gym',
  'dumbbell',
  'bodyweight',
];

function nextInCycle<T>(list: readonly T[], current: T): T {
  const index = list.indexOf(current);
  const nextIndex = (index + 1) % list.length;
  return list[nextIndex] ?? current;
}

export interface ExploreProgramsModalProps {
  visible: boolean;
  savedRoutineIds: ReadonlySet<string>;
  programs?: readonly TrainingProgram[];
  saveDisabled?: boolean;
  onClose: () => void;
  onStartRoutine: (routine: RoutineTemplate) => void;
  onSaveRoutine: (routine: RoutineTemplate) => void;
  /** Sets a program with fixed days as the weekly plan; the button only shows when given. */
  onUseAsWeeklyPlan?: (program: TrainingProgram) => void;
  /** The program whose days are the stored weekly plan, or null. */
  weeklyPlanProgramId?: string | null;
  weeklyPlanDisabled?: boolean;
  /** The lifter's saved routines; those with targets can be edited here. */
  savedRoutines?: readonly SavedRoutine[];
  /** Stores a saved routine after one of its targets was edited. */
  onUpdateRoutine?: (routine: SavedRoutine) => void;
}

export function ExploreProgramsModal({
  visible,
  savedRoutineIds,
  programs = TRAINING_PROGRAMS,
  saveDisabled = false,
  onClose,
  onStartRoutine,
  onSaveRoutine,
  onUseAsWeeklyPlan,
  weeklyPlanProgramId = null,
  weeklyPlanDisabled = false,
  savedRoutines = [],
  onUpdateRoutine,
}: ExploreProgramsModalProps) {
  const [selectedLevel, setSelectedLevel] = useState<ProgramLevel | 'all'>('all');
  const [selectedGoal, setSelectedGoal] = useState<ProgramGoal | 'all'>('all');
  const [selectedEquipment, setSelectedEquipment] = useState<ProgramEquipment | 'all'>('all');
  const [expandedProgramId, setExpandedProgramId] = useState<string | null>(null);
  const [showAllPrograms, setShowAllPrograms] = useState(false);
  const [expandedMineId, setExpandedMineId] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ routineId: string; index: number } | null>(null);

  const editableRoutines = useMemo(
    () => savedRoutines.filter((routine) => (routine.targets?.length ?? 0) > 0),
    [savedRoutines],
  );
  const editingRoutine = editing
    ? editableRoutines.find((routine) => routine.id === editing.routineId)
    : undefined;
  const editingTarget = editing ? editingRoutine?.targets?.[editing.index] : undefined;

  const saveEditedTarget = (next: RoutineExerciseTarget) => {
    if (!editing || !editingRoutine?.targets) return;
    const targets = editingRoutine.targets.map((target, index) =>
      index === editing.index ? next : target,
    );
    setEditing(null);
    onUpdateRoutine?.({ ...editingRoutine, targets });
  };

  const filteredPrograms = useMemo(() => {
    return programs.filter((program) => {
      if (selectedLevel !== 'all' && program.level !== selectedLevel) return false;
      if (selectedGoal !== 'all' && program.goal !== selectedGoal) return false;
      if (selectedEquipment !== 'all' && program.equipment !== selectedEquipment) return false;
      return true;
    });
  }, [programs, selectedLevel, selectedGoal, selectedEquipment]);

  const visiblePrograms = useMemo(() => {
    if (showAllPrograms) return filteredPrograms;
    return filteredPrograms.slice(0, 3);
  }, [filteredPrograms, showAllPrograms]);

  const resetFilters = () => {
    setSelectedLevel('all');
    setSelectedGoal('all');
    setSelectedEquipment('all');
  };

  const toggleProgram = (program: TrainingProgram) => {
    setExpandedProgramId((current) => (current === program.id ? null : program.id));
  };

  const levelPillLabel =
    selectedLevel === 'all' ? 'Nivel ▾' : `Nivel: ${LEVEL_FILTER_LABELS[selectedLevel]} ▾`;
  const goalPillLabel =
    selectedGoal === 'all' ? 'Objetivo ▾' : `Objetivo: ${GOAL_FILTER_LABELS[selectedGoal]} ▾`;
  const equipmentPillLabel =
    selectedEquipment === 'all'
      ? 'Equipamiento ▾'
      : `Equipo: ${EQUIPMENT_PROGRAM_LABELS[selectedEquipment]} ▾`;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.screen} edges={['top', 'bottom']} testID="explore-programs-modal">
        <View style={styles.topBar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Volver de explorar"
            testID="explore-programs-back"
            onPress={onClose}
            style={({ pressed }) => [styles.backButton, pressed ? styles.backButtonPressed : null]}
          >
            <Text style={styles.backIcon}>←</Text>
          </Pressable>

          <Text style={styles.topTitle} accessibilityRole="header">
            Explorar
          </Text>

          <View style={styles.topSpacer} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.sectionTitle} accessibilityRole="header">
            Programas
          </Text>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filtersRow}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Limpiar filtros de programas"
              testID="explore-filter-reset"
              onPress={resetFilters}
              style={({ pressed }) => [
                styles.filterPill,
                pressed ? styles.filterPillPressed : null,
              ]}
            >
              <SlidersIcon />
              <Text style={styles.filterPillText}>Filtros</Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Filtrar por nivel: ${LEVEL_FILTER_LABELS[selectedLevel]}`}
              accessibilityState={{ selected: selectedLevel !== 'all' }}
              testID="explore-filter-level"
              onPress={() => setSelectedLevel((curr) => nextInCycle(LEVEL_CYCLE, curr))}
              style={({ pressed }) => [
                styles.filterPill,
                selectedLevel !== 'all' ? styles.filterPillActive : null,
                pressed ? styles.filterPillPressed : null,
              ]}
            >
              <Text style={styles.filterPillText}>{levelPillLabel}</Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Filtrar por objetivo: ${GOAL_FILTER_LABELS[selectedGoal]}`}
              accessibilityState={{ selected: selectedGoal !== 'all' }}
              testID="explore-filter-goal"
              onPress={() => setSelectedGoal((curr) => nextInCycle(GOAL_CYCLE, curr))}
              style={({ pressed }) => [
                styles.filterPill,
                selectedGoal !== 'all' ? styles.filterPillActive : null,
                pressed ? styles.filterPillPressed : null,
              ]}
            >
              <Text style={styles.filterPillText}>{goalPillLabel}</Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Filtrar por equipamiento: ${EQUIPMENT_PROGRAM_LABELS[selectedEquipment]}`}
              accessibilityState={{ selected: selectedEquipment !== 'all' }}
              testID="explore-filter-equipment"
              onPress={() => setSelectedEquipment((curr) => nextInCycle(EQUIPMENT_CYCLE, curr))}
              style={({ pressed }) => [
                styles.filterPill,
                selectedEquipment !== 'all' ? styles.filterPillActive : null,
                pressed ? styles.filterPillPressed : null,
              ]}
            >
              <Text style={styles.filterPillText}>{equipmentPillLabel}</Text>
            </Pressable>
          </ScrollView>

          <View style={styles.programsList}>
            {visiblePrograms.map((program) => {
              const isExpanded = expandedProgramId === program.id;
              return (
                <View key={program.id} style={styles.programBlock}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Programa ${program.title}, ${program.routines.length} rutinas`}
                    accessibilityState={{ expanded: isExpanded }}
                    testID={`explore-program-card-${program.id}`}
                    onPress={() => toggleProgram(program)}
                    style={({ pressed }) => [
                      styles.programCard,
                      isExpanded ? styles.programCardExpanded : null,
                      pressed ? styles.programCardPressed : null,
                    ]}
                  >
                    <View style={styles.posterPane}>
                      <View style={styles.posterHeadlineWrap}>
                        <Text style={styles.posterTopText}>{program.badgeTop}</Text>
                        <Text style={styles.posterBottomText}>{program.badgeBottom}</Text>
                      </View>
                      <View style={styles.posterArtWrap}>
                        <PosterEquipmentGraphic equipment={program.equipment} />
                      </View>
                    </View>

                    <View style={styles.programBodyPane}>
                      <Text style={styles.programTitle} numberOfLines={3}>
                        {program.title}
                      </Text>
                      <Text
                        style={styles.programRoutinesCount}
                        testID={`explore-program-count-${program.id}`}
                      >
                        {program.routines.length} rutinas
                      </Text>
                      <Text
                        style={styles.programSource}
                        numberOfLines={2}
                        testID={`explore-program-source-${program.id}`}
                      >
                        {program.source.label}
                      </Text>
                    </View>
                  </Pressable>

                  {isExpanded ? (
                    <View
                      style={styles.routinesDrawer}
                      testID={`explore-program-routines-${program.id}`}
                    >
                      {program.weeklyPlan && onUseAsWeeklyPlan ? (
                        weeklyPlanProgramId === program.id ? (
                          <View
                            accessibilityLabel={`${program.title} es tu plan semanal`}
                            testID={`explore-weekly-plan-active-${program.id}`}
                            style={styles.planActive}
                          >
                            <Text style={styles.planActiveText}>Plan semanal activo</Text>
                          </View>
                        ) : (
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={`Usar ${program.title} como plan semanal`}
                            accessibilityState={{ disabled: weeklyPlanDisabled }}
                            disabled={weeklyPlanDisabled}
                            testID={`explore-use-weekly-plan-${program.id}`}
                            onPress={() => onUseAsWeeklyPlan(program)}
                            style={({ pressed }) => [
                              styles.primaryRoutineBtn,
                              styles.planButton,
                              pressed ? styles.primaryRoutineBtnPressed : null,
                            ]}
                          >
                            <Text style={styles.primaryRoutineBtnText}>Usar como plan semanal</Text>
                          </Pressable>
                        )
                      ) : null}
                      {program.routines.map((routine) => {
                        const isSaved = savedRoutineIds.has(routine.id);
                        return (
                          <View
                            key={routine.id}
                            style={styles.routineCard}
                            testID={`explore-routine-item-${routine.id}`}
                          >
                            <View style={styles.routineHeader}>
                              <Text style={styles.routineName}>{routine.name}</Text>
                              <Text style={styles.routineSubtitle}>{routine.subtitle}</Text>
                            </View>

                            <Text style={styles.routineExercisesText}>
                              {routine.exerciseNames.join(' · ')}
                            </Text>

                            <View style={styles.routineActionsRow}>
                              <Pressable
                                accessibilityRole="button"
                                accessibilityLabel={
                                  isSaved
                                    ? `Rutina ${routine.name} guardada`
                                    : `Guardar rutina ${routine.name}`
                                }
                                accessibilityState={{ disabled: saveDisabled }}
                                testID={`explore-save-routine-${routine.id}`}
                                disabled={saveDisabled}
                                onPress={() => onSaveRoutine(routine)}
                                style={({ pressed }) => [
                                  styles.secondaryRoutineBtn,
                                  pressed && !saveDisabled
                                    ? styles.secondaryRoutineBtnPressed
                                    : null,
                                  saveDisabled ? styles.secondaryRoutineBtnDisabled : null,
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.secondaryRoutineBtnText,
                                    saveDisabled ? styles.secondaryRoutineBtnTextDisabled : null,
                                  ]}
                                >
                                  {isSaved ? 'Guardada' : 'Guardar rutina'}
                                </Text>
                              </Pressable>

                              <Pressable
                                accessibilityRole="button"
                                accessibilityLabel={`Iniciar rutina ${routine.name}`}
                                testID={`explore-start-routine-${routine.id}`}
                                onPress={() => onStartRoutine(routine)}
                                style={({ pressed }) => [
                                  styles.primaryRoutineBtn,
                                  pressed ? styles.primaryRoutineBtnPressed : null,
                                ]}
                              >
                                <Text style={styles.primaryRoutineBtnText}>Iniciar rutina</Text>
                              </Pressable>
                            </View>
                          </View>
                        );
                      })}
                    </View>
                  ) : null}
                </View>
              );
            })}
          </View>

          {filteredPrograms.length > 3 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                showAllPrograms
                  ? 'Mostrar menos programas'
                  : `Mostrar los ${filteredPrograms.length} programas`
              }
              testID="explore-show-all-programs"
              onPress={() => setShowAllPrograms((prev) => !prev)}
              style={({ pressed }) => [
                styles.showAllButton,
                pressed ? styles.showAllButtonPressed : null,
              ]}
            >
              <Text style={styles.showAllButtonText}>
                {showAllPrograms
                  ? 'Mostrar menos programas'
                  : `Mostrar los ${filteredPrograms.length} programas`}
              </Text>
            </Pressable>
          ) : null}

          {editableRoutines.length > 0 ? (
            <View style={styles.mineSection} testID="explore-mine">
              <Text style={styles.sectionTitle} accessibilityRole="header">
                Mis rutinas
              </Text>
              {editableRoutines.map((routine) => {
                const isOpen = expandedMineId === routine.id;
                const targets = routine.targets ?? [];
                return (
                  <View key={routine.id} style={styles.mineBlock}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Rutina ${routine.name}, ${targets.length} ejercicios`}
                      accessibilityState={{ expanded: isOpen }}
                      testID={`explore-mine-card-${routine.id}`}
                      onPress={() => setExpandedMineId(isOpen ? null : routine.id)}
                      style={({ pressed }) => [
                        styles.mineCard,
                        isOpen ? styles.programCardExpanded : null,
                        pressed ? styles.programCardPressed : null,
                      ]}
                    >
                      <View style={styles.mineCardText}>
                        <Text style={styles.routineName}>{routine.name}</Text>
                        <Text style={styles.routineSubtitle}>
                          {`${targets.length} ejercicios · tocá uno para cambiar series y repeticiones`}
                        </Text>
                      </View>
                      <Text style={styles.mineChevron}>{isOpen ? '⌃' : '⌄'}</Text>
                    </Pressable>
                    {isOpen
                      ? targets.map((target, index) => (
                          <Pressable
                            key={target.exerciseName}
                            accessibilityRole="button"
                            accessibilityLabel={`Editar ${target.exerciseName} de ${routine.name}: ${formatTargetFull(target)}`}
                            testID={`explore-mine-target-${routine.id}-${index}`}
                            onPress={() => setEditing({ routineId: routine.id, index })}
                            style={({ pressed }) => [
                              styles.mineTargetRow,
                              pressed ? styles.programCardPressed : null,
                            ]}
                          >
                            <Text style={styles.mineTargetName} numberOfLines={2}>
                              {target.exerciseName}
                            </Text>
                            <Text style={styles.mineTargetValue}>{formatTargetFull(target)}</Text>
                          </Pressable>
                        ))
                      : null}
                  </View>
                );
              })}
            </View>
          ) : null}

          <View style={styles.trainerCard} testID="explore-trainer-banner">
            <View style={styles.trainerLeftCol}>
              <Text style={styles.trainerBadge}>Entrenador</Text>
              <Text style={styles.trainerHeadline}>Programa según tus necesidades y objetivos</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Explorar recomendación del entrenador"
                testID="explore-trainer-cta"
                onPress={() => {
                  setSelectedLevel('beginner');
                  setSelectedGoal('hypertrophy');
                  setExpandedProgramId('ppl-beginner-gym');
                }}
                style={styles.trainerExploreBtn}
              >
                <Text style={styles.trainerExploreText}>Explorar ahora →</Text>
              </Pressable>
            </View>

            <View style={styles.trainerRightCol}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Recomendación por objetivo"
                testID="explore-trainer-pill-goal"
                onPress={() => setSelectedGoal('hypertrophy')}
                style={styles.trainerChip}
              >
                <Text style={styles.trainerChipText}>◎ Objetivo</Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Programa personalizado recomendado"
                testID="explore-trainer-pill-custom"
                onPress={() => {
                  resetFilters();
                  setExpandedProgramId('ppl-beginner-gym');
                }}
                style={styles.trainerPrimaryChip}
              >
                <Text style={styles.trainerPrimaryChipText}>Programa personalizado</Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Recomendación por equipamiento en casa"
                testID="explore-trainer-pill-equipment"
                onPress={() => setSelectedEquipment('dumbbell')}
                style={styles.trainerChip}
              >
                <Text style={styles.trainerChipText}>Equipamiento</Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
        {editingTarget ? (
          <TargetSheet
            target={editingTarget}
            onSave={saveEditedTarget}
            onClose={() => setEditing(null)}
          />
        ) : null}
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: color.bg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.lg,
    paddingTop: space.xs,
    paddingBottom: space.sm,
  },
  backButton: {
    minWidth: size.touchMin,
    minHeight: size.touchMin,
    width: size.touchMin,
    height: size.touchMin,
    borderRadius: radius.pill,
    backgroundColor: color.surfaceRaised,
    borderWidth: size.hairline,
    borderColor: color.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButtonPressed: {
    backgroundColor: color.surface,
  },
  backIcon: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.headline,
    lineHeight: lineHeight.headline,
    color: color.ink,
  },
  topTitle: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.headline,
    lineHeight: lineHeight.headline,
    color: color.ink,
    textAlign: 'center',
  },
  topSpacer: {
    width: size.touchMin,
    height: size.touchMin,
  },
  scrollContent: {
    paddingHorizontal: space.lg,
    paddingBottom: space.huge,
    gap: space.md,
  },
  sectionTitle: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.headline,
    lineHeight: lineHeight.headline,
    color: color.ink,
  },
  filtersRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
  },
  filterPill: {
    minHeight: size.touchMin,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.xs,
    paddingHorizontal: space.md,
    borderRadius: radius.md,
    backgroundColor: color.surfaceRaised,
    borderWidth: size.hairline,
    borderColor: color.border,
  },
  filterPillActive: {
    borderColor: color.accent,
    backgroundColor: color.accentSubtle,
  },
  filterPillPressed: {
    backgroundColor: color.surface,
  },
  filterPillText: {
    fontFamily: font.bodyMedium,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.ink,
  },
  programsList: {
    gap: space.md,
  },
  programBlock: {
    gap: space.xs,
  },
  programCard: {
    flexDirection: 'row',
    minHeight: space.huge * 2 + space.md,
    borderRadius: radius.lg,
    backgroundColor: color.surfaceRaised,
    borderWidth: size.hairline,
    borderColor: color.border,
    overflow: 'hidden',
  },
  programCardExpanded: {
    borderColor: color.accent,
  },
  programCardPressed: {
    backgroundColor: color.surface,
  },
  posterPane: {
    width: POSTER_WIDTH,
    backgroundColor: color.ink,
    padding: space.sm,
    justifyContent: 'space-between',
  },
  posterHeadlineWrap: {
    gap: space.xxs,
  },
  posterTopText: {
    fontFamily: font.display,
    fontSize: fontSize.headline,
    lineHeight: lineHeight.headline,
    color: color.accentPressed,
    textTransform: 'uppercase',
  },
  posterBottomText: {
    fontFamily: font.display,
    fontSize: fontSize.headline,
    lineHeight: lineHeight.headline,
    color: color.bg,
    textTransform: 'uppercase',
  },
  posterArtWrap: {
    alignSelf: 'flex-end',
  },
  programBodyPane: {
    flex: 1,
    padding: space.md,
    justifyContent: 'space-between',
  },
  programTitle: {
    fontFamily: font.bodyMedium,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: color.ink,
  },
  programRoutinesCount: {
    fontFamily: font.body,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.inkSecondary,
    fontVariant: ['tabular-nums'],
  },
  programSource: {
    fontFamily: font.body,
    fontSize: fontSize.micro,
    lineHeight: lineHeight.micro,
    color: color.inkMuted,
  },
  routinesDrawer: {
    gap: space.sm,
    paddingTop: space.xxs,
  },
  routineCard: {
    backgroundColor: color.surface,
    borderRadius: radius.md,
    borderWidth: size.hairline,
    borderColor: color.border,
    padding: space.md,
    gap: space.sm,
  },
  routineHeader: {
    gap: space.xxs,
  },
  routineName: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: color.ink,
  },
  routineSubtitle: {
    fontFamily: font.body,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: color.inkSecondary,
  },
  routineExercisesText: {
    fontFamily: font.bodyMedium,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.ink,
  },
  routineActionsRow: {
    flexDirection: 'row',
    gap: space.sm,
  },
  secondaryRoutineBtn: {
    flex: 1,
    minHeight: size.touchMin,
    borderRadius: radius.md,
    backgroundColor: color.surfaceRaised,
    borderWidth: size.hairline,
    borderColor: color.border,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.sm,
  },
  secondaryRoutineBtnPressed: {
    backgroundColor: color.bg,
  },
  secondaryRoutineBtnDisabled: {
    opacity: 0.5,
  },
  secondaryRoutineBtnText: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.ink,
  },
  secondaryRoutineBtnTextDisabled: {
    color: color.inkMuted,
  },
  primaryRoutineBtn: {
    flex: 1,
    minHeight: size.touchMin,
    borderRadius: radius.md,
    backgroundColor: color.accent,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.sm,
  },
  primaryRoutineBtnPressed: {
    backgroundColor: color.accentPressed,
  },
  primaryRoutineBtnText: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.bg,
  },
  planButton: { flex: 0 },
  planActive: {
    minHeight: size.touchMin,
    borderRadius: radius.md,
    borderWidth: size.hairline,
    borderColor: color.accent,
    backgroundColor: color.accentSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.sm,
  },
  planActiveText: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.ink,
  },
  mineSection: { gap: space.xs },
  mineBlock: { gap: space.xxs },
  mineCard: {
    minHeight: size.touchMin,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    padding: space.md,
    borderRadius: radius.md,
    backgroundColor: color.surfaceRaised,
    borderWidth: size.hairline,
    borderColor: color.border,
  },
  mineCardText: { flex: 1, gap: space.xxs },
  mineChevron: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.headline,
    lineHeight: lineHeight.headline,
    color: color.inkSecondary,
  },
  mineTargetRow: {
    minHeight: size.touchMin,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
    paddingHorizontal: space.md,
    borderRadius: radius.md,
    backgroundColor: color.surface,
    borderWidth: size.hairline,
    borderColor: color.border,
  },
  mineTargetName: {
    flex: 1,
    fontFamily: font.bodyMedium,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.ink,
  },
  mineTargetValue: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.ink,
    fontVariant: ['tabular-nums'],
  },
  showAllButton: {
    minHeight: size.touchMin,
    borderRadius: radius.md,
    backgroundColor: color.surfaceRaised,
    borderWidth: size.hairline,
    borderColor: color.border,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.md,
  },
  showAllButtonPressed: {
    backgroundColor: color.surface,
  },
  showAllButtonText: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: color.ink,
    fontVariant: ['tabular-nums'],
  },
  trainerCard: {
    flexDirection: 'row',
    gap: space.md,
    padding: space.md,
    borderRadius: radius.lg,
    backgroundColor: color.surfaceRaised,
    borderWidth: size.hairline,
    borderColor: color.border,
    alignItems: 'center',
  },
  trainerLeftCol: {
    flex: 1,
    gap: space.xs,
  },
  trainerBadge: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: color.ink,
  },
  trainerHeadline: {
    fontFamily: font.body,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.inkSecondary,
  },
  trainerExploreBtn: {
    minHeight: size.touchMin,
    justifyContent: 'center',
  },
  trainerExploreText: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.ink,
  },
  trainerRightCol: {
    gap: space.xs,
    alignItems: 'flex-end',
  },
  trainerChip: {
    minHeight: size.touchMin,
    paddingHorizontal: space.sm,
    borderRadius: radius.pill,
    backgroundColor: color.surface,
    borderWidth: size.hairline,
    borderColor: color.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trainerChipText: {
    fontFamily: font.bodyMedium,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: color.ink,
  },
  trainerPrimaryChip: {
    minHeight: size.touchMin,
    paddingHorizontal: space.sm,
    borderRadius: radius.pill,
    backgroundColor: color.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trainerPrimaryChipText: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: color.bg,
  },
});
