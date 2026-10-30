import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { Equipment, MuscleGroup } from '@/domain/types';
import { EquipmentAvatarIcon, MuscleAvatarIcon } from '@/ui/components';
import { color, font, fontSize, lineHeight, radius, size, space } from '@/ui/theme';

const AVATAR_SIZE = space.xxl + space.xs;

export const EQUIPMENT_LABELS: Record<Equipment, string> = {
  bodyweight: 'Peso corporal',
  barbell: 'Barra',
  dumbbell: 'Mancuerna',
  machine: 'Máquina',
  cable: 'Polea',
  other: 'Otro',
};

export const MUSCLE_LABELS: Record<MuscleGroup, string> = {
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

export const EQUIPMENT_SHEET_OPTIONS: { value: Equipment; label: string }[] = [
  { value: 'bodyweight', label: 'Peso corporal' },
  { value: 'barbell', label: 'Barra' },
  { value: 'dumbbell', label: 'Mancuerna' },
  { value: 'machine', label: 'Máquina' },
  { value: 'cable', label: 'Polea' },
  { value: 'other', label: 'Otro' },
];

export const UPPER_BODY_MUSCLE_OPTIONS: { value: MuscleGroup; label: string }[] = [
  { value: 'core', label: 'Abdominales' },
  { value: 'biceps', label: 'Bíceps' },
  { value: 'chest', label: 'Pecho' },
  { value: 'forearms', label: 'Antebrazos' },
  { value: 'back', label: 'Espalda' },
  { value: 'shoulders', label: 'Hombros' },
  { value: 'triceps', label: 'Tríceps' },
];

export const LOWER_BODY_MUSCLE_OPTIONS: { value: MuscleGroup; label: string }[] = [
  { value: 'quads', label: 'Cuádriceps' },
  { value: 'hamstrings', label: 'Isquiotibiales' },
  { value: 'glutes', label: 'Glúteos' },
  { value: 'calves', label: 'Gemelos' },
];

export interface EquipmentFilterSheetProps {
  visible: boolean;
  selectedEquipment: Equipment | 'all';
  matchingCount: number;
  onSelectEquipment: (equipment: Equipment | 'all') => void;
  onClear: () => void;
  onClose: () => void;
}

export function EquipmentFilterSheet({
  visible,
  selectedEquipment,
  matchingCount,
  onSelectEquipment,
  onClear,
  onClose,
}: EquipmentFilterSheetProps) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalRoot} testID="equipment-filter-sheet">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cerrar filtro de equipamiento"
          testID="equipment-sheet-backdrop"
          style={styles.backdrop}
          onPress={onClose}
        />

        <View style={styles.sheet}>
          <View style={styles.grabber} />
          <Text style={styles.sheetTitle} accessibilityRole="header">
            Equipamiento
          </Text>
          <View style={styles.divider} />

          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.grid}>
              {EQUIPMENT_SHEET_OPTIONS.map((option) => {
                const selected = selectedEquipment === option.value;
                return (
                  <Pressable
                    key={option.value}
                    accessibilityRole="button"
                    accessibilityLabel={`Filtrar por ${option.label}`}
                    accessibilityState={{ selected }}
                    testID={`equipment-filter-card-${option.value}`}
                    onPress={() => onSelectEquipment(selected ? 'all' : option.value)}
                    style={({ pressed }) => [
                      styles.card,
                      selected ? styles.cardSelected : null,
                      pressed ? styles.cardPressed : null,
                    ]}
                  >
                    <View style={styles.avatarBadge}>
                      <EquipmentAvatarIcon equipment={option.value} size={size.icon} />
                    </View>
                    <Text
                      style={[styles.cardLabel, selected ? styles.cardLabelSelected : null]}
                      numberOfLines={2}
                    >
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>

          <View style={styles.actionBar}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Limpiar filtros"
              testID="equipment-sheet-clear"
              onPress={onClear}
              style={({ pressed }) => [
                styles.clearButton,
                pressed ? styles.clearButtonPressed : null,
              ]}
            >
              <Text style={styles.clearButtonText}>Limpiar filtros</Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Mostrar ${matchingCount} resultados`}
              testID="equipment-sheet-apply"
              onPress={onClose}
              style={({ pressed }) => [
                styles.applyButton,
                pressed ? styles.applyButtonPressed : null,
              ]}
            >
              <Text style={styles.applyButtonText}>Mostrar {matchingCount} resultados</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

export interface MuscleFilterSheetProps {
  visible: boolean;
  selectedMuscle: MuscleGroup | 'all';
  matchingCount: number;
  onSelectMuscle: (muscle: MuscleGroup | 'all') => void;
  onClear: () => void;
  onClose: () => void;
}

export function MuscleFilterSheet({
  visible,
  selectedMuscle,
  matchingCount,
  onSelectMuscle,
  onClear,
  onClose,
}: MuscleFilterSheetProps) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalRoot} testID="muscle-filter-sheet">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cerrar filtro de grupo muscular"
          testID="muscle-sheet-backdrop"
          style={styles.backdrop}
          onPress={onClose}
        />

        <View style={styles.sheet}>
          <View style={styles.grabber} />
          <Text style={styles.sheetTitle} accessibilityRole="header">
            Grupo muscular
          </Text>
          <View style={styles.divider} />

          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            <Text style={styles.sectionHeader} accessibilityRole="header">
              Tren superior
            </Text>
            <View style={styles.grid}>
              {UPPER_BODY_MUSCLE_OPTIONS.map((option) => {
                const selected = selectedMuscle === option.value;
                return (
                  <Pressable
                    key={option.value}
                    accessibilityRole="button"
                    accessibilityLabel={`Filtrar por ${option.label}`}
                    accessibilityState={{ selected }}
                    testID={`muscle-filter-card-${option.value}`}
                    onPress={() => onSelectMuscle(selected ? 'all' : option.value)}
                    style={({ pressed }) => [
                      styles.card,
                      selected ? styles.cardSelected : null,
                      pressed ? styles.cardPressed : null,
                    ]}
                  >
                    <View style={styles.avatarBadge}>
                      <MuscleAvatarIcon muscle={option.value} size={size.icon} />
                    </View>
                    <Text
                      style={[styles.cardLabel, selected ? styles.cardLabelSelected : null]}
                      numberOfLines={2}
                    >
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.sectionHeader} accessibilityRole="header">
              Tren inferior
            </Text>
            <View style={styles.grid}>
              {LOWER_BODY_MUSCLE_OPTIONS.map((option) => {
                const selected = selectedMuscle === option.value;
                return (
                  <Pressable
                    key={option.value}
                    accessibilityRole="button"
                    accessibilityLabel={`Filtrar por ${option.label}`}
                    accessibilityState={{ selected }}
                    testID={`muscle-filter-card-${option.value}`}
                    onPress={() => onSelectMuscle(selected ? 'all' : option.value)}
                    style={({ pressed }) => [
                      styles.card,
                      selected ? styles.cardSelected : null,
                      pressed ? styles.cardPressed : null,
                    ]}
                  >
                    <View style={styles.avatarBadge}>
                      <MuscleAvatarIcon muscle={option.value} size={size.icon} />
                    </View>
                    <Text
                      style={[styles.cardLabel, selected ? styles.cardLabelSelected : null]}
                      numberOfLines={2}
                    >
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>

          <View style={styles.actionBar}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Limpiar filtros"
              testID="muscle-sheet-clear"
              onPress={onClear}
              style={({ pressed }) => [
                styles.clearButton,
                pressed ? styles.clearButtonPressed : null,
              ]}
            >
              <Text style={styles.clearButtonText}>Limpiar filtros</Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Mostrar ${matchingCount} resultados`}
              testID="muscle-sheet-apply"
              onPress={onClose}
              style={({ pressed }) => [
                styles.applyButton,
                pressed ? styles.applyButtonPressed : null,
              ]}
            >
              <Text style={styles.applyButtonText}>Mostrar {matchingCount} resultados</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    flex: 1,
    backgroundColor: color.bg,
    opacity: 0.85,
  },
  sheet: {
    maxHeight: '85%',
    backgroundColor: color.surfaceRaised,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    borderTopWidth: size.hairline,
    borderColor: color.border,
    paddingTop: space.sm,
    paddingBottom: space.xl,
  },
  grabber: {
    alignSelf: 'center',
    width: space.xxxl,
    height: space.xxs,
    borderRadius: radius.pill,
    backgroundColor: color.border,
    marginBottom: space.sm,
  },
  sheetTitle: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: color.ink,
    textAlign: 'center',
    paddingBottom: space.sm,
  },
  divider: {
    height: size.hairline,
    backgroundColor: color.border,
  },
  scrollContent: {
    padding: space.md,
    gap: space.md,
  },
  sectionHeader: {
    fontFamily: font.bodyMedium,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.inkSecondary,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: space.sm,
  },
  card: {
    width: '48%',
    minHeight: size.touchMin,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.sm,
    paddingVertical: space.xs,
    backgroundColor: color.surface,
    borderRadius: radius.md,
    borderWidth: size.hairline,
    borderColor: color.border,
  },
  cardSelected: {
    backgroundColor: color.surfaceRaised,
    borderWidth: size.activeBar,
    borderColor: color.accent,
  },
  cardPressed: {
    backgroundColor: color.surfaceRaised,
  },
  avatarBadge: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: radius.pill,
    backgroundColor: color.surfaceRaised,
    borderWidth: size.hairline,
    borderColor: color.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardLabel: {
    flex: 1,
    fontFamily: font.bodyMedium,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.ink,
  },
  cardLabelSelected: {
    fontFamily: font.bodySemibold,
    color: color.ink,
  },
  actionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.md,
    paddingTop: space.md,
    borderTopWidth: size.hairline,
    borderTopColor: color.border,
  },
  clearButton: {
    flex: 1,
    minHeight: size.touchMin,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.md,
    backgroundColor: color.surface,
    borderRadius: radius.md,
    borderWidth: size.hairline,
    borderColor: color.border,
  },
  clearButtonPressed: {
    backgroundColor: color.surfaceRaised,
  },
  clearButtonText: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.ink,
  },
  applyButton: {
    flex: 1,
    minHeight: size.touchMin,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.md,
    backgroundColor: color.accent,
    borderRadius: radius.md,
  },
  applyButtonPressed: {
    backgroundColor: color.accentPressed,
  },
  applyButtonText: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.bg,
    fontVariant: ['tabular-nums'],
  },
});
