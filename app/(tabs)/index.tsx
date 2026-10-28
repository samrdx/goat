import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useDatabase } from '@/data/provider';
import { Button, Card } from '@/ui/components';
import { color, font, fontSize, lineHeight, radius, size, space } from '@/ui/theme';

export default function TodayScreen() {
  const { status, repositories } = useDatabase();
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [lastFinishedId, setLastFinishedId] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [repeating, setRepeating] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      if (!repositories) return;
      repositories.session
        .getActiveSession()
        .then((session) => {
          if (!cancelled) setActiveSessionId(session?.id ?? null);
        })
        .catch(() => {
          if (!cancelled) setActiveSessionId(null);
        });
      repositories.session
        .listRecentSessions(5)
        .then((sessions) => {
          if (cancelled) return;
          const finished = sessions.find((session) => session.finishedAt !== null);
          setLastFinishedId(finished?.id ?? null);
        })
        .catch(() => {
          if (!cancelled) setLastFinishedId(null);
        });
      return () => {
        cancelled = true;
      };
    }, [repositories]),
  );

  const start = async () => {
    if (!repositories || starting) return;
    setStarting(true);
    try {
      const session = await repositories.session.startSession();
      router.push(`/workout/${session.id}`);
    } finally {
      setStarting(false);
    }
  };

  const continueSession = () => {
    if (!activeSessionId) return;
    router.push(`/workout/${activeSessionId}`);
  };

  const repeatLast = async () => {
    if (!repositories || !lastFinishedId || activeSessionId || repeating) return;
    setRepeating(true);
    try {
      const session = await repositories.session.repeatSession(lastFinishedId);
      router.push(`/workout/${session.id}`);
    } finally {
      setRepeating(false);
    }
  };

  const databaseLabel =
    status === 'ready'
      ? 'Base local lista'
      : status === 'error'
        ? 'Error de base'
        : 'Abriendo base';

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.brand} accessibilityRole="header" testID="home-brand">
          GOAT
        </Text>

        {activeSessionId ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Continuar entrenamiento"
            testID="home-continue-session"
            onPress={continueSession}
            style={({ pressed }) => [styles.primary, pressed && styles.primaryPressed]}
          >
            <Text style={styles.primaryLabel}>Continuar entrenamiento</Text>
          </Pressable>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Empezar entrenamiento"
            testID="home-start-session"
            onPress={() => void start()}
            style={({ pressed }) => [styles.primary, pressed && styles.primaryPressed]}
          >
            <Text style={styles.primaryLabel}>Empezar entrenamiento</Text>
          </Pressable>
        )}

        {!activeSessionId && lastFinishedId ? (
          <Button
            label="Repetir último"
            onPress={() => void repeatLast()}
            variant="secondary"
            disabled={repeating}
            testID="home-repeat-session"
          />
        ) : null}

        {activeSessionId ? (
          <Card
            title="Tenés una sesión sin terminar."
            subtitle="Tus series ya están guardadas en el teléfono."
            testID="home-active-session"
          />
        ) : (
          <Card
            title="Todavía no hay series."
            subtitle="Arrancá un entrenamiento y las series quedan guardadas en el teléfono."
            testID="home-empty-state"
          />
        )}

        <Text style={styles.status} testID="home-database-status">
          {databaseLabel}
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  content: { padding: space.lg, gap: space.lg },
  brand: {
    fontFamily: font.display,
    fontSize: fontSize.displayXl,
    lineHeight: lineHeight.displayXl,
    color: color.accent,
    letterSpacing: 1,
  },
  primary: {
    minHeight: size.touchMin,
    borderRadius: radius.md,
    backgroundColor: color.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryPressed: { backgroundColor: color.accentPressed },
  primaryLabel: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.body,
    color: color.bg,
  },
  status: {
    fontFamily: font.body,
    fontSize: fontSize.caption,
    color: color.inkMuted,
  },
});
