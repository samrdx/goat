import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useDatabase } from '@/data/provider';
import type { Equipment, Exercise, MuscleGroup } from '@/domain/types';
import { getExerciseThumbnailUrl } from '@/features/exercises/exercise-images-data';
import {
  applyRoutineToActiveSession,
  type RoutineTemplate,
} from '@/features/routines/routines-data';
import { RoutinesHub } from '@/features/routines/routines-hub';
import { AppAlertHost, appAlert } from '@/ui/app-alert';
import { Button, ExerciseAvatarIcon, SearchIcon } from '@/ui/components';
import { color, font, fontSize, lineHeight, radius, size, space } from '@/ui/theme';
import {
  EQUIPMENT_LABELS,
  EquipmentFilterSheet,
  MUSCLE_LABELS,
  MuscleFilterSheet,
} from './exercise-filter-sheets';

const ROW_AVATAR_SIZE = space.xxl + space.sm;
const INFO_BADGE_SIZE = space.xxl;

const MUSCLE_OPTIONS: { value: MuscleGroup; label: string }[] = [
  { value: 'chest', label: 'Pecho' },
  { value: 'back', label: 'Espalda' },
  { value: 'shoulders', label: 'Hombros' },
  { value: 'biceps', label: 'Bíceps' },
  { value: 'triceps', label: 'Tríceps' },
  { value: 'quads', label: 'Cuádriceps' },
  { value: 'hamstrings', label: 'Isquiotibiales' },
  { value: 'glutes', label: 'Glúteos' },
  { value: 'calves', label: 'Gemelos' },
  { value: 'core', label: 'Core' },
  { value: 'forearms', label: 'Antebrazos' },
];

const EQUIPMENT_OPTIONS: { value: Equipment; label: string }[] = [
  { value: 'barbell', label: 'Barra' },
  { value: 'dumbbell', label: 'Mancuerna' },
  { value: 'machine', label: 'Máquina' },
  { value: 'cable', label: 'Polea' },
  { value: 'bodyweight', label: 'Peso corporal' },
  { value: 'other', label: 'Otro' },
];

interface ExercisePickerScreenProps {
  /** The session that receives the exercises; the newest open one when absent. */
  sessionId?: string;
}

export function ExercisePickerScreen({ sessionId }: ExercisePickerScreenProps = {}) {
  const router = useRouter();
  const { repositories } = useDatabase();

  // Several sessions may be open, so the picker writes into the one it was
  // opened from. A finished session takes nothing.
  const resolveTargetSession = async () => {
    if (!repositories) return null;
    if (!sessionId) return repositories.session.getActiveSession();
    const target = await repositories.session.getById(sessionId);
    return target && target.finishedAt === null ? target : null;
  };

  const [query, setQuery] = useState('');
  const [pickerMode, setPickerMode] = useState<'exercises' | 'routines'>('exercises');
  const [selectedEquipment, setSelectedEquipment] = useState<Equipment | 'all'>('all');
  const [selectedMuscle, setSelectedMuscle] = useState<MuscleGroup | 'all'>('all');
  const [equipmentSheetVisible, setEquipmentSheetVisible] = useState(false);
  const [muscleSheetVisible, setMuscleSheetVisible] = useState(false);

  const [catalogue, setCatalogue] = useState<Exercise[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);

  const [createVisible, setCreateVisible] = useState(false);
  const [customName, setCustomName] = useState('');
  const [primaryMuscle, setPrimaryMuscle] = useState<MuscleGroup>('chest');
  const [equipment, setEquipment] = useState<Equipment>('barbell');

  const load = useCallback(async () => {
    if (!repositories) return;
    setLoaded(false);
    try {
      setCatalogue(await repositories.exercise.listAll());
    } finally {
      setLoaded(true);
    }
  }, [repositories]);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return catalogue.filter((exercise) => {
      if (selectedEquipment !== 'all' && exercise.equipment !== selectedEquipment) {
        return false;
      }
      if (selectedMuscle !== 'all' && exercise.primaryMuscle !== selectedMuscle) {
        return false;
      }
      if (term && !exercise.name.toLowerCase().includes(term)) {
        return false;
      }
      return true;
    });
  }, [catalogue, query, selectedEquipment, selectedMuscle]);

  const pick = async (exercise: Exercise) => {
    if (!repositories || busy) return;
    setBusy(true);
    try {
      const active = await resolveTargetSession();
      if (!active) return;
      await repositories.session.addExerciseToSession(active.id, exercise.id);
      router.back();
    } finally {
      setBusy(false);
    }
  };

  const handleStartRoutine = async (routine: RoutineTemplate) => {
    if (!repositories || busy) return;
    setBusy(true);
    try {
      const active = await resolveTargetSession();
      if (!active) return;
      const result = await applyRoutineToActiveSession(repositories, routine, active.id);
      router.back();
      if (result.skipped.length > 0) {
        appAlert.alert(
          'Rutina aplicada parcialmente',
          `No están en tu catálogo: ${result.skipped.join(', ')}`,
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const openCreateModal = () => {
    setCustomName(query.trim());
    setPrimaryMuscle(selectedMuscle === 'all' ? 'chest' : selectedMuscle);
    setEquipment(selectedEquipment === 'all' ? 'barbell' : selectedEquipment);
    setCreateVisible(true);
  };

  const handleCreateCustom = async () => {
    const trimmed = customName.trim();
    if (!repositories || busy || trimmed.length === 0) return;
    setBusy(true);
    try {
      const active = await resolveTargetSession();
      if (!active) return;
      const created = await repositories.exercise.createCustom({
        name: trimmed,
        primaryMuscle,
        equipment,
      });
      setCreateVisible(false);
      await repositories.session.addExerciseToSession(active.id, created.id);
      router.back();
    } finally {
      setBusy(false);
    }
  };

  const equipmentTriggerLabel =
    selectedEquipment === 'all' ? 'Todo el equipamiento' : EQUIPMENT_LABELS[selectedEquipment];
  const muscleTriggerLabel =
    selectedMuscle === 'all' ? 'Todos los músculos' : MUSCLE_LABELS[selectedMuscle];
  const isFiltered =
    selectedEquipment !== 'all' || selectedMuscle !== 'all' || query.trim().length > 0;

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cancelar"
          testID="exercise-picker-close"
          onPress={() => router.back()}
          style={({ pressed }) => [styles.topPillButton, pressed ? styles.topPillPressed : null]}
        >
          <Text style={styles.topPillText}>Cancelar</Text>
        </Pressable>

        <Text style={styles.topTitle} accessibilityRole="header">
          Agregar ejercicio
        </Text>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={loaded && filtered.length > 0 ? 'Crear ejercicio' : 'Crear'}
          testID="exercise-picker-open-create"
          onPress={openCreateModal}
          style={({ pressed }) => [styles.topPillButton, pressed ? styles.topPillPressed : null]}
        >
          <Text style={styles.topPillAccentText}>Crear</Text>
        </Pressable>
      </View>

      <View style={styles.modeSwitcherRow} accessibilityRole="tablist">
        <Pressable
          accessibilityRole="tab"
          accessibilityLabel="Modo ejercicios"
          accessibilityState={{ selected: pickerMode === 'exercises' }}
          testID="exercise-picker-mode-exercises"
          onPress={() => setPickerMode('exercises')}
          style={[
            styles.modeTabButton,
            pickerMode === 'exercises' ? styles.modeTabButtonActive : null,
          ]}
        >
          <Text
            style={[
              styles.modeTabText,
              pickerMode === 'exercises' ? styles.modeTabTextActive : null,
            ]}
          >
            Ejercicios
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="tab"
          accessibilityLabel="Modo rutinas y programas"
          accessibilityState={{ selected: pickerMode === 'routines' }}
          testID="exercise-picker-mode-routines"
          onPress={() => setPickerMode('routines')}
          style={[
            styles.modeTabButton,
            pickerMode === 'routines' ? styles.modeTabButtonActive : null,
          ]}
        >
          <Text
            style={[
              styles.modeTabText,
              pickerMode === 'routines' ? styles.modeTabTextActive : null,
            ]}
          >
            Rutinas
          </Text>
        </Pressable>
      </View>

      {pickerMode === 'routines' ? (
        <ScrollView contentContainerStyle={styles.routinesWrap} keyboardShouldPersistTaps="handled">
          <RoutinesHub
            availableExerciseNames={catalogue.map((item) => item.name)}
            onStartEmptyWorkout={() => router.back()}
            onStartRoutine={(routine) => void handleStartRoutine(routine)}
          />
        </ScrollView>
      ) : (
        <>
          <View style={styles.controlsBlock}>
            <View style={styles.searchRow}>
              <SearchIcon size={space.lg} strokeColor={color.inkMuted} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Buscar ejercicio"
                placeholderTextColor={color.inkMuted}
                accessibilityLabel="Buscar ejercicio"
                testID="exercise-picker-search"
                style={styles.search}
                autoCorrect={false}
                returnKeyType="search"
              />
              {query.length > 0 ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Limpiar búsqueda"
                  testID="exercise-picker-search-clear"
                  onPress={() => setQuery('')}
                  style={styles.clearSearchButton}
                >
                  <Text style={styles.clearSearchText}>×</Text>
                </Pressable>
              ) : null}
            </View>

            <View style={styles.filterTriggersRow}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Filtrar por equipamiento: ${equipmentTriggerLabel}`}
                accessibilityState={{ selected: selectedEquipment !== 'all' }}
                testID="exercise-picker-equipment-trigger"
                onPress={() => setEquipmentSheetVisible(true)}
                style={({ pressed }) => [
                  styles.filterTriggerButton,
                  selectedEquipment !== 'all' ? styles.filterTriggerButtonActive : null,
                  pressed ? styles.filterTriggerButtonPressed : null,
                ]}
              >
                <Text style={styles.filterTriggerText} numberOfLines={1}>
                  {equipmentTriggerLabel}
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Filtrar por músculo: ${muscleTriggerLabel}`}
                accessibilityState={{ selected: selectedMuscle !== 'all' }}
                testID="exercise-picker-muscle-trigger"
                onPress={() => setMuscleSheetVisible(true)}
                style={({ pressed }) => [
                  styles.filterTriggerButton,
                  selectedMuscle !== 'all' ? styles.filterTriggerButtonActive : null,
                  pressed ? styles.filterTriggerButtonPressed : null,
                ]}
              >
                <Text style={styles.filterTriggerText} numberOfLines={1}>
                  {muscleTriggerLabel}
                </Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.sectionHeaderWrap}>
            <Text style={styles.sectionHeaderText} testID="exercise-picker-section-header">
              {isFiltered ? `Resultados (${filtered.length})` : 'Ejercicios populares'}
            </Text>
          </View>

          <FlatList
            data={filtered}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.list}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={
              <View style={styles.emptyBlock}>
                <Text style={styles.empty} testID="exercise-picker-empty">
                  Sin ejercicios que coincidan.
                </Text>
                {loaded ? (
                  <Button
                    label="Crear ejercicio"
                    accessibilityLabel="Crear ejercicio"
                    onPress={openCreateModal}
                    variant="primary"
                    testID="exercise-picker-create"
                  />
                ) : null}
              </View>
            }
            renderItem={({ item }) => {
              const muscleLabel = MUSCLE_LABELS[item.primaryMuscle] ?? item.primaryMuscle;
              const equipmentLabel = EQUIPMENT_LABELS[item.equipment] ?? item.equipment;
              const thumbnailUrl = getExerciseThumbnailUrl(item.name);
              return (
                <View style={styles.itemRow}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Agregar ${item.name}`}
                    testID={`exercise-picker-item-${item.id}`}
                    onPress={() => void pick(item)}
                    style={({ pressed }) => [styles.item, pressed ? styles.itemPressed : null]}
                  >
                    <View style={styles.rowAvatar}>
                      {thumbnailUrl ? (
                        <Image
                          source={{ uri: thumbnailUrl }}
                          style={styles.rowAvatarImage}
                          resizeMode="cover"
                          accessibilityRole="image"
                          accessibilityLabel={item.name}
                          testID={`exercise-picker-thumb-${item.id}`}
                        />
                      ) : (
                        <ExerciseAvatarIcon
                          muscle={item.primaryMuscle}
                          equipment={item.equipment}
                          exerciseName={item.name}
                          size={size.icon}
                        />
                      )}
                    </View>
                    <View style={styles.itemTextBlock}>
                      <Text style={styles.itemName} numberOfLines={1}>
                        {item.name}
                      </Text>
                      <Text style={styles.itemMeta} numberOfLines={1}>
                        {muscleLabel} · {equipmentLabel}
                      </Text>
                    </View>
                  </Pressable>

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Ver historial de ${item.name}`}
                    testID={`exercise-picker-detail-${item.id}`}
                    onPress={() => router.push(`/exercise/${item.id}`)}
                    style={({ pressed }) => [
                      styles.detailButton,
                      pressed ? styles.detailButtonPressed : null,
                    ]}
                  >
                    <View style={styles.infoBadge}>
                      <Text style={styles.detailButtonText}>i</Text>
                    </View>
                  </Pressable>
                </View>
              );
            }}
          />
        </>
      )}

      <EquipmentFilterSheet
        visible={equipmentSheetVisible}
        selectedEquipment={selectedEquipment}
        matchingCount={filtered.length}
        onSelectEquipment={setSelectedEquipment}
        onClear={() => setSelectedEquipment('all')}
        onClose={() => setEquipmentSheetVisible(false)}
      />

      <MuscleFilterSheet
        visible={muscleSheetVisible}
        selectedMuscle={selectedMuscle}
        matchingCount={filtered.length}
        onSelectMuscle={setSelectedMuscle}
        onClear={() => setSelectedMuscle('all')}
        onClose={() => setMuscleSheetVisible(false)}
      />

      <Modal
        visible={createVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setCreateVisible(false)}
      >
        <View style={styles.modalRoot} testID="exercise-create-modal">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cancelar creación"
            testID="exercise-create-backdrop"
            style={styles.modalBackdrop}
            onPress={() => setCreateVisible(false)}
          />
          <View style={styles.modalSheet}>
            <View style={styles.grabber} />
            <Text style={styles.modalTitle} accessibilityRole="header">
              Crear ejercicio
            </Text>

            <ScrollView
              contentContainerStyle={styles.modalContent}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={styles.fieldLabel}>Nombre</Text>
              <TextInput
                value={customName}
                onChangeText={setCustomName}
                placeholder="Nombre del ejercicio"
                placeholderTextColor={color.inkMuted}
                accessibilityLabel="Nombre del ejercicio"
                testID="exercise-create-name"
                style={styles.nameInput}
                autoCorrect={false}
              />

              <Text style={styles.fieldLabel}>Músculo principal</Text>
              <View style={styles.optionGrid}>
                {MUSCLE_OPTIONS.map((option) => {
                  const selected = primaryMuscle === option.value;
                  return (
                    <Pressable
                      key={option.value}
                      accessibilityRole="button"
                      accessibilityLabel={`Músculo: ${option.label}`}
                      accessibilityState={{ selected }}
                      testID={`exercise-create-muscle-${option.value}`}
                      onPress={() => setPrimaryMuscle(option.value)}
                      style={({ pressed }) => [
                        styles.optionChip,
                        selected ? styles.optionChipSelected : null,
                        pressed ? styles.optionChipPressed : null,
                      ]}
                    >
                      <Text
                        style={[
                          styles.optionChipText,
                          selected ? styles.optionChipTextSelected : null,
                        ]}
                      >
                        {option.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={styles.fieldLabel}>Equipamiento</Text>
              <View style={styles.optionGrid}>
                {EQUIPMENT_OPTIONS.map((option) => {
                  const selected = equipment === option.value;
                  return (
                    <Pressable
                      key={option.value}
                      accessibilityRole="button"
                      accessibilityLabel={`Equipamiento: ${option.label}`}
                      accessibilityState={{ selected }}
                      testID={`exercise-create-equipment-${option.value}`}
                      onPress={() => setEquipment(option.value)}
                      style={({ pressed }) => [
                        styles.optionChip,
                        selected ? styles.optionChipSelected : null,
                        pressed ? styles.optionChipPressed : null,
                      ]}
                    >
                      <Text
                        style={[
                          styles.optionChipText,
                          selected ? styles.optionChipTextSelected : null,
                        ]}
                      >
                        {option.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>

            <View style={styles.modalActions}>
              <Button
                label="Guardar ejercicio"
                accessibilityLabel="Guardar ejercicio"
                onPress={() => void handleCreateCustom()}
                disabled={customName.trim().length === 0 || busy}
                variant="primary"
                testID="exercise-create-save"
              />
              <Button
                label="Cancelar"
                accessibilityLabel="Cancelar"
                onPress={() => setCreateVisible(false)}
                variant="secondary"
                testID="exercise-create-cancel"
              />
            </View>
          </View>
        </View>
      </Modal>
      <AppAlertHost />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.md,
    paddingTop: space.xs,
    paddingBottom: space.xs,
    gap: space.sm,
  },
  topPillButton: {
    minHeight: size.touchMin,
    minWidth: size.touchMin,
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
    backgroundColor: color.surface,
    borderWidth: size.hairline,
    borderColor: color.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topPillPressed: {
    backgroundColor: color.surfaceRaised,
  },
  topPillText: {
    fontFamily: font.bodyMedium,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.ink,
  },
  topPillAccentText: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.ink,
  },
  topTitle: {
    flex: 1,
    textAlign: 'center',
    fontFamily: font.bodySemibold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: color.ink,
  },
  modeSwitcherRow: {
    flexDirection: 'row',
    marginHorizontal: space.md,
    marginBottom: space.xs,
    borderRadius: radius.md,
    backgroundColor: color.surface,
    borderWidth: size.hairline,
    borderColor: color.border,
    padding: space.xxs,
    gap: space.xxs,
  },
  modeTabButton: {
    flex: 1,
    minHeight: size.touchMin,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeTabButtonActive: {
    backgroundColor: color.surfaceRaised,
    borderWidth: size.hairline,
    borderColor: color.accent,
  },
  modeTabText: {
    fontFamily: font.bodyMedium,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.inkSecondary,
  },
  modeTabTextActive: {
    fontFamily: font.bodySemibold,
    color: color.ink,
  },
  routinesWrap: {
    paddingHorizontal: space.md,
    paddingTop: space.xs,
    paddingBottom: space.huge,
  },
  controlsBlock: {
    paddingHorizontal: space.md,
    paddingTop: space.xs,
    paddingBottom: space.sm,
    gap: space.sm,
  },
  searchRow: {
    minHeight: size.touchMin,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: color.surface,
    borderRadius: radius.md,
    borderWidth: size.hairline,
    borderColor: color.border,
    paddingLeft: space.md,
    gap: space.xs,
  },
  search: {
    flex: 1,
    minHeight: size.touchMin,
    color: color.ink,
    fontFamily: font.body,
    fontSize: fontSize.body,
    paddingRight: space.sm,
  },
  clearSearchButton: {
    minWidth: size.touchMin,
    minHeight: size.touchMin,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearSearchText: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.headline,
    lineHeight: lineHeight.headline,
    color: color.inkSecondary,
  },
  filterTriggersRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  filterTriggerButton: {
    flex: 1,
    minHeight: size.touchMin,
    paddingHorizontal: space.xs,
    backgroundColor: color.surface,
    borderRadius: radius.md,
    borderWidth: size.hairline,
    borderColor: color.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterTriggerButtonActive: {
    backgroundColor: color.surfaceRaised,
    borderWidth: size.activeBar,
    borderColor: color.accent,
  },
  filterTriggerButtonPressed: {
    backgroundColor: color.surfaceRaised,
  },
  filterTriggerText: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.ink,
  },
  sectionHeaderWrap: {
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
  },
  sectionHeaderText: {
    fontFamily: font.bodyMedium,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.inkSecondary,
    fontVariant: ['tabular-nums'],
  },
  list: { paddingHorizontal: space.md, paddingBottom: space.xl },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: size.hairline,
    borderBottomColor: color.border,
  },
  item: {
    flex: 1,
    minHeight: size.setRow,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: space.sm,
    paddingRight: space.xs,
    gap: space.md,
  },
  itemPressed: { backgroundColor: color.surface },
  rowAvatar: {
    width: ROW_AVATAR_SIZE,
    height: ROW_AVATAR_SIZE,
    borderRadius: radius.pill,
    backgroundColor: color.surfaceRaised,
    borderWidth: size.hairline,
    borderColor: color.border,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  rowAvatarImage: {
    width: ROW_AVATAR_SIZE,
    height: ROW_AVATAR_SIZE,
    borderRadius: radius.pill,
  },
  itemTextBlock: {
    flex: 1,
    gap: space.xxs,
  },
  itemName: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: color.ink,
  },
  itemMeta: {
    fontFamily: font.body,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.inkSecondary,
  },
  detailButton: {
    minWidth: size.touchMin,
    minHeight: size.touchMin,
    width: size.touchMin,
    height: size.touchMin,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailButtonPressed: {
    opacity: 0.8,
  },
  infoBadge: {
    width: INFO_BADGE_SIZE,
    height: INFO_BADGE_SIZE,
    borderRadius: radius.pill,
    backgroundColor: color.surfaceRaised,
    borderWidth: size.hairline,
    borderColor: color.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailButtonText: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.inkSecondary,
  },
  emptyBlock: {
    paddingVertical: space.md,
    gap: space.md,
  },
  empty: {
    fontFamily: font.body,
    fontSize: fontSize.callout,
    color: color.inkSecondary,
  },
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: color.bg,
    opacity: 0.85,
  },
  modalSheet: {
    backgroundColor: color.surfaceRaised,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    borderTopWidth: size.hairline,
    borderColor: color.border,
    padding: space.lg,
    paddingBottom: space.xxl,
    gap: space.md,
  },
  grabber: {
    alignSelf: 'center',
    width: space.xxxl,
    height: space.xxs,
    borderRadius: radius.pill,
    backgroundColor: color.border,
  },
  modalTitle: {
    fontFamily: font.display,
    fontSize: fontSize.headline,
    lineHeight: lineHeight.headline,
    color: color.ink,
    textTransform: 'uppercase',
  },
  modalContent: {
    gap: space.sm,
    paddingBottom: space.sm,
  },
  fieldLabel: {
    fontFamily: font.bodyMedium,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.inkSecondary,
  },
  nameInput: {
    minHeight: size.touchMin,
    backgroundColor: color.surface,
    borderRadius: radius.md,
    borderWidth: size.hairline,
    borderColor: color.border,
    paddingHorizontal: space.md,
    color: color.ink,
    fontFamily: font.body,
    fontSize: fontSize.body,
  },
  optionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.xs,
  },
  optionChip: {
    minHeight: size.touchMin,
    paddingHorizontal: space.md,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: color.surface,
    borderRadius: radius.sm,
    borderWidth: size.hairline,
    borderColor: color.border,
  },
  optionChipSelected: {
    backgroundColor: color.surfaceRaised,
    borderWidth: size.activeBar,
    borderColor: color.accent,
  },
  optionChipPressed: {
    backgroundColor: color.surfaceRaised,
  },
  optionChipText: {
    fontFamily: font.bodyMedium,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.inkSecondary,
  },
  optionChipTextSelected: {
    color: color.ink,
  },
  modalActions: {
    gap: space.xs,
  },
});
