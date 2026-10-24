import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useDatabase } from '@/data/provider';
import type { Exercise } from '@/domain/types';
import { Button } from '@/ui/components';
import { color, font, fontSize, lineHeight, radius, size, space } from '@/ui/theme';

export function ExercisePickerScreen() {
  const router = useRouter();
  const { repositories } = useDatabase();

  const [query, setQuery] = useState('');
  const [catalogue, setCatalogue] = useState<Exercise[]>([]);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!repositories) return;
    setCatalogue(await repositories.exercise.listAll());
  }, [repositories]);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return catalogue;
    return catalogue.filter((exercise) => exercise.name.toLowerCase().includes(term));
  }, [catalogue, query]);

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

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          <Text style={styles.empty} testID="exercise-picker-empty">
            No hay ejercicios que coincidan.
          </Text>
        }
        renderItem={({ item }) => (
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
  list: { paddingHorizontal: space.md, paddingBottom: space.xl, gap: space.xs },
  item: {
    minHeight: size.touchMin,
    justifyContent: 'center',
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    backgroundColor: color.surface,
    borderRadius: radius.md,
    borderWidth: size.hairline,
    borderColor: color.border,
    gap: 2,
  },
  itemPressed: { backgroundColor: color.surfaceRaised },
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
  empty: {
    fontFamily: font.body,
    fontSize: fontSize.callout,
    color: color.inkSecondary,
    padding: space.md,
  },
  footer: { padding: space.md, borderTopWidth: 1, borderTopColor: color.border },
});
