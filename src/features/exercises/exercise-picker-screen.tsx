import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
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
import { Button } from '@/ui/components';
import { color, font, fontSize, lineHeight, radius, size, space } from '@/ui/theme';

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

function toAsciiSlug(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, '-');
}

export function ExercisePickerScreen() {
  const router = useRouter();
  const { repositories } = useDatabase();

  const [query, setQuery] = useState('');
  const [selectedMuscle, setSelectedMuscle] = useState<MuscleGroup | 'all'>('all');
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
      if (selectedMuscle !== 'all' && exercise.primaryMuscle !== selectedMuscle) {
        return false;
      }
      if (term && !exercise.name.toLowerCase().includes(term)) {
        return false;
      }
      return true;
    });
  }, [catalogue, query, selectedMuscle]);

  const pick = async (exercise: Exercise) => {
    if (!repositories || busy) return;
    setBusy(true);
    try {
      const active = await repositories.session.getActiveSession();
      if (!active) return;
      await repositories.session.addExerciseToSession(active.id, exercise.id);
      router.back();
    } finally {
      setBusy(false);
    }
  };

  const openCreateModal = () => {
    setCustomName(query.trim());
    setPrimaryMuscle('chest');
    setEquipment('barbell');
    setCreateVisible(true);
  };

  const handleCreateCustom = async () => {
    const trimmed = customName.trim();
    if (!repositories || busy || trimmed.length === 0) return;
    setBusy(true);
    try {
      const active = await repositories.session.getActiveSession();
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

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <View style={styles.searchWrap}>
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
      </View>

      <View style={styles.filterStripWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterStrip}
          keyboardShouldPersistTaps="handled"
          testID="exercise-picker-filters"
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Filtrar por Todos"
            accessibilityState={{ selected: selectedMuscle === 'all' }}
            testID="exercise-picker-filter-todos"
            onPress={() => setSelectedMuscle('all')}
            style={({ pressed }) => [
              styles.optionChip,
              selectedMuscle === 'all' ? styles.optionChipSelected : null,
              pressed ? styles.optionChipPressed : null,
            ]}
          >
            <Text
              style={[
                styles.optionChipText,
                selectedMuscle === 'all' ? styles.optionChipTextSelected : null,
              ]}
            >
              Todos
            </Text>
          </Pressable>

          {MUSCLE_OPTIONS.map((option) => {
            const selected = selectedMuscle === option.value;
            return (
              <Pressable
                key={option.value}
                accessibilityRole="button"
                accessibilityLabel={`Filtrar por ${option.label}`}
                accessibilityState={{ selected }}
                testID={`exercise-picker-filter-${toAsciiSlug(option.label)}`}
                onPress={() => setSelectedMuscle(option.value)}
                style={({ pressed }) => [
                  styles.optionChip,
                  selected ? styles.optionChipSelected : null,
                  pressed ? styles.optionChipPressed : null,
                ]}
              >
                <Text
                  style={[styles.optionChipText, selected ? styles.optionChipTextSelected : null]}
                >
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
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
        renderItem={({ item }) => (
          <View style={styles.itemRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Agregar ${item.name}`}
              testID={`exercise-picker-item-${item.id}`}
              onPress={() => void pick(item)}
              style={({ pressed }) => [styles.item, pressed && styles.itemPressed]}
            >
              <Text style={styles.itemName}>{item.name}</Text>
              <Text style={styles.itemMeta}>
                {item.primaryMuscle} · {item.equipment}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Ver historial de ${item.name}`}
              testID={`exercise-picker-detail-${item.id}`}
              onPress={() => router.push(`/exercise/${item.id}`)}
              style={({ pressed }) => [styles.detailButton, pressed && styles.detailButtonPressed]}
            >
              <Text style={styles.detailButtonText}>i</Text>
            </Pressable>
          </View>
        )}
      />

      <View style={styles.footer}>
        <Button
          label="Cerrar"
          onPress={() => router.back()}
          variant="secondary"
          testID="exercise-picker-close"
        />
      </View>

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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  searchWrap: { padding: space.md, paddingBottom: space.xs },
  search: {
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
  filterStripWrap: {
    paddingBottom: space.xs,
  },
  filterStrip: {
    paddingHorizontal: space.md,
    gap: space.xs,
    alignItems: 'center',
  },
  list: { paddingHorizontal: space.md, paddingBottom: space.xl, gap: space.xs },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: space.xs,
  },
  item: {
    flex: 1,
    minHeight: size.touchMin,
    justifyContent: 'center',
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    backgroundColor: color.surface,
    borderRadius: radius.md,
    borderWidth: size.hairline,
    borderColor: color.border,
    gap: space.xxs,
  },
  itemPressed: { backgroundColor: color.surfaceRaised },
  detailButton: {
    minWidth: size.touchMin,
    minHeight: size.touchMin,
    width: size.touchMin,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: color.surface,
    borderRadius: radius.md,
    borderWidth: size.hairline,
    borderColor: color.border,
  },
  detailButtonPressed: {
    backgroundColor: color.surfaceRaised,
  },
  detailButtonText: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.inkSecondary,
  },
  itemName: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: color.ink,
  },
  itemMeta: {
    fontFamily: font.body,
    fontSize: fontSize.caption,
    color: color.inkMuted,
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
  footer: {
    padding: space.md,
    borderTopWidth: size.hairline,
    borderTopColor: color.border,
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
