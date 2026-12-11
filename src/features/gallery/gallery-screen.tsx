import { type ReactNode, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { PersonalRecordKind } from '@/domain/types';
import { Button, Card, PRBadge, RestTimer, SetRow, Stepper, ValueSheet } from '@/ui/components';
import { color, font, fontSize, lineHeight, radius, size, space } from '@/ui/theme';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section} testID={`gallery-section-${title.toLowerCase()}`}>
      <Text style={styles.sectionTitle} accessibilityRole="header">
        {title}
      </Text>
      <View style={styles.sectionBody}>{children}</View>
    </View>
  );
}

function Swatch({ name, value }: { name: string; value: string }) {
  return (
    <View style={styles.swatchRow}>
      <View style={[styles.swatch, { backgroundColor: value }]} />
      <Text style={styles.swatchName}>{name}</Text>
      <Text style={styles.swatchValue}>{value}</Text>
    </View>
  );
}

export function GalleryScreen() {
  const [weight, setWeight] = useState(82.5);
  const [reps, setReps] = useState(8);
  const [rowWeight, setRowWeight] = useState(100);
  const [rowReps, setRowReps] = useState(5);
  const [rowWarmup, setRowWarmup] = useState(false);
  const [remaining, setRemaining] = useState(75);
  const [editing, setEditing] = useState<'weight' | 'reps' | null>(null);

  const prKinds: PersonalRecordKind[] = ['max_weight', 'max_reps_at_weight', 'best_1rm_estimate'];

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.brand} accessibilityRole="header" testID="gallery-title">
          DESIGN SYSTEM
        </Text>
        <Text style={styles.lede}>
          Cada primitiva, cada estado, con los tokens reales. Si algo se ve mal acá, se ve mal en el
          gym.
        </Text>

        <Section title="Color">
          <Swatch name="bg" value={color.bg} />
          <Swatch name="surface" value={color.surface} />
          <Swatch name="surfaceRaised" value={color.surfaceRaised} />
          <Swatch name="border" value={color.border} />
          <Swatch name="ink" value={color.ink} />
          <Swatch name="inkSecondary" value={color.inkSecondary} />
          <Swatch name="accent" value={color.accent} />
          <Swatch name="danger" value={color.danger} />
        </Section>

        <Section title="Tipografía">
          <Text style={styles.displayXl}>120</Text>
          <Text style={styles.title}>Título de pantalla</Text>
          <Text style={styles.headline}>Encabezado de sección</Text>
          <Text style={styles.body}>Cuerpo de texto, el que se lee entre series.</Text>
          <Text style={styles.caption}>Metadato secundario 13px</Text>
        </Section>

        <Section title="Botones">
          <Button label="Empezar entrenamiento" onPress={() => {}} variant="primary" />
          <Button label="Repetir último" onPress={() => {}} variant="secondary" />
          <Button label="Descartar sesión" onPress={() => {}} variant="destructive" />
          <Button label="Deshabilitado" onPress={() => {}} variant="primary" disabled />
        </Section>

        <Section title="Cards">
          <Card
            title="Todavía no hay series."
            subtitle="Arrancá un entrenamiento y quedan guardadas."
          />
          <Card title="Con contorno" subtitle="Variante demarcada." bordered />
        </Section>

        <Section title="Steppers">
          <Stepper
            value={weight}
            onValueChange={setWeight}
            unit="kg"
            label="Peso"
            testID="gallery-stepper-weight"
          />
          <Stepper
            value={reps}
            onValueChange={setReps}
            unit="reps"
            label="Repeticiones"
            testID="gallery-stepper-reps"
          />
        </Section>

        <Section title="Set Row">
          <Text style={styles.caption}>pendiente</Text>
          <SetRow setNumber={1} weightKg={rowWeight} reps={rowReps} status="pending" />
          <Text style={styles.caption}>activa (sin registrar)</Text>
          <SetRow
            setNumber={2}
            weightKg={rowWeight}
            reps={rowReps}
            status="active"
            onPressWeight={() => setEditing('weight')}
            onPressReps={() => setEditing('reps')}
          />
          <Text style={styles.caption}>completada (registrada)</Text>
          <SetRow setNumber={3} weightKg={120} reps={5} status="completed" />
        </Section>

        <Section title="Rest Timer">
          <RestTimer
            remainingSeconds={remaining}
            totalSeconds={90}
            onSkip={() => setRemaining(0)}
            onSubtract15={() => setRemaining((s) => Math.max(0, s - 15))}
            onAdd15={() => setRemaining((s) => s + 15)}
          />
        </Section>

        <Section title="PR Badge">
          {prKinds.map((kind) => (
            <PRBadge
              key={kind}
              value={kind === 'max_reps_at_weight' ? 12 : 120}
              kind={kind}
              hapticOnMount={false}
            />
          ))}
        </Section>

        <ValueSheet
          visible={editing !== null}
          title={editing === 'reps' ? 'Repeticiones' : 'Peso'}
          value={editing === 'reps' ? rowReps : rowWeight}
          unit={editing === 'reps' ? 'reps' : 'kg'}
          showWarmup
          warmup={rowWarmup}
          onWarmupChange={setRowWarmup}
          onValueChange={editing === 'reps' ? setRowReps : setRowWeight}
          onClose={() => setEditing(null)}
        />

        <Text style={styles.footer}>
          Galería de desarrollo. No se publica: existe para revisar el sistema en el dispositivo
          real.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  content: { padding: space.lg, paddingTop: space.xxxl, gap: space.xxl, paddingBottom: space.huge },
  brand: {
    fontFamily: font.display,
    fontSize: fontSize.display,
    lineHeight: lineHeight.display,
    color: color.accent,
    letterSpacing: 1,
  },
  lede: {
    fontFamily: font.body,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.inkSecondary,
  },
  section: { gap: space.sm },
  sectionTitle: {
    fontFamily: font.display,
    fontSize: fontSize.headline,
    lineHeight: lineHeight.headline,
    color: color.ink,
    textTransform: 'uppercase',
  },
  sectionBody: { gap: space.sm },
  swatchRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  swatch: {
    width: size.touchMin,
    height: space.xl,
    borderRadius: radius.sm,
    borderWidth: size.hairline,
    borderColor: color.border,
  },
  swatchName: {
    flex: 1,
    fontFamily: font.bodyMedium,
    fontSize: fontSize.callout,
    color: color.ink,
  },
  swatchValue: {
    fontFamily: font.body,
    fontSize: fontSize.caption,
    color: color.inkMuted,
    fontVariant: ['tabular-nums'],
  },
  displayXl: {
    fontFamily: font.display,
    fontSize: fontSize.displayXl,
    lineHeight: lineHeight.displayXl,
    color: color.ink,
    fontVariant: ['tabular-nums'],
  },
  title: {
    fontFamily: font.display,
    fontSize: fontSize.title,
    lineHeight: lineHeight.title,
    color: color.ink,
  },
  headline: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.headline,
    lineHeight: lineHeight.headline,
    color: color.ink,
  },
  body: {
    fontFamily: font.body,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: color.ink,
  },
  caption: {
    fontFamily: font.body,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: color.inkMuted,
  },
  footer: {
    fontFamily: font.body,
    fontSize: fontSize.micro,
    lineHeight: lineHeight.micro,
    color: color.inkMuted,
  },
});
