import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import type { SavedRoutine } from '@/domain/routine';
import { decorativeSvg } from '@/ui/svg-a11y';
import { color, font, fontSize, lineHeight, radius, size, space } from '@/ui/theme';

const ICON_STROKE = '1.75';

function OptionIcon({ children }: { children: React.ReactNode }) {
  return (
    <Svg
      width={size.icon}
      height={size.icon}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color.ink}
      strokeWidth={ICON_STROKE}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...decorativeSvg}
    >
      {children}
    </Svg>
  );
}

function RepeatIcon() {
  return (
    <OptionIcon>
      <Path d="M17 2l4 4-4 4" />
      <Path d="M3 11V9a3 3 0 0 1 3-3h15" />
      <Path d="M7 22l-4-4 4-4" />
      <Path d="M21 13v2a3 3 0 0 1-3 3H3" />
    </OptionIcon>
  );
}

function RoutineIcon() {
  return (
    <OptionIcon>
      <Rect x="4" y="3" width="16" height="18" rx="3" />
      <Path d="M8 8h8M8 12h8M8 16h5" />
    </OptionIcon>
  );
}

function CompassIcon() {
  return (
    <OptionIcon>
      <Circle cx="12" cy="12" r="9" />
      <Path d="M15.5 8.5l-2 5-5 2 2-5z" />
    </OptionIcon>
  );
}

function PlayIcon() {
  return (
    <Svg
      width={size.icon}
      height={size.icon}
      viewBox="0 0 24 24"
      fill={color.bg}
      {...decorativeSvg}
    >
      <Path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" />
    </Svg>
  );
}

function Chevron() {
  return (
    <Svg
      width={size.icon}
      height={size.icon}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color.inkMuted}
      strokeWidth={ICON_STROKE}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...decorativeSvg}
    >
      <Path d="M9 6l6 6-6 6" />
    </Svg>
  );
}

interface OptionRowProps {
  label: string;
  meta: string;
  metaTestID: string;
  testID: string;
  icon: React.ReactNode;
  disabled?: boolean;
  onPress: () => void;
}

function OptionRow({ label, meta, metaTestID, testID, icon, disabled, onPress }: OptionRowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={meta}
      accessibilityState={{ disabled: Boolean(disabled) }}
      disabled={disabled}
      testID={testID}
      onPress={onPress}
      style={({ pressed }) => [styles.option, pressed ? styles.optionPressed : null]}
    >
      <View style={styles.optionIcon}>{icon}</View>
      <View style={styles.optionBody}>
        <Text style={styles.optionTitle}>{label}</Text>
        <Text style={styles.optionMeta} numberOfLines={1} testID={metaTestID}>
          {meta}
        </Text>
      </View>
      <Chevron />
    </Pressable>
  );
}

export interface StartTrayProps {
  /** Distance from the bottom edge of the screen to the tray: just above the tab bar. */
  bottom: number;
  /** Newest finished session as a hint line, or `null` to hide Repetir último. */
  lastSession: { title: string; ago: string } | null;
  repeatBusy: boolean;
  savedRoutines: readonly SavedRoutine[];
  onClose: () => void;
  onStartEmpty: () => void;
  onRepeatLast: () => void;
  onStartRoutine: (routine: SavedRoutine) => void;
  /** Leads to the Explorar tab. */
  onExplore: () => void;
}

/** One-line summary of the saved routines, e.g. `Torso A · Full Body A · +1`. */
function savedMeta(routines: readonly SavedRoutine[]): string {
  if (routines.length === 0) return 'Todavía no guardaste ninguna';
  const names = routines.slice(0, 2).map((routine) => routine.name);
  const rest = routines.length - names.length;
  return rest > 0 ? `${names.join(' · ')} · +${rest}` : names.join(' · ');
}

/**
 * The «Arrancá» tray over Hoy: every way to start a session in one place, with
 * the empty session as its primary button. The tab bar stays visible below it.
 */
export function StartTray({
  bottom,
  lastSession,
  repeatBusy,
  savedRoutines,
  onClose,
  onStartEmpty,
  onRepeatLast,
  onStartRoutine,
  onExplore,
}: StartTrayProps) {
  const [view, setView] = useState<'options' | 'routines'>('options');

  return (
    <View style={styles.overlay} pointerEvents="box-none">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Cerrar bandeja"
        testID="start-tray-scrim"
        onPress={onClose}
        style={styles.scrim}
      />
      <View
        accessibilityViewIsModal
        accessibilityLabel="Arrancá"
        testID="start-tray"
        style={[styles.tray, { bottom }]}
      >
        <View style={styles.grabber} />

        {view === 'options' ? (
          <>
            <View style={styles.header}>
              <Text style={styles.title} accessibilityRole="header">
                Arrancá
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Cerrar"
                testID="start-tray-close"
                onPress={onClose}
                style={styles.headerButton}
              >
                <Text style={styles.headerButtonLabel}>Cerrar</Text>
              </Pressable>
            </View>

            {lastSession ? (
              <OptionRow
                label="Repetir último"
                meta={`${lastSession.title} · ${lastSession.ago}`}
                metaTestID="start-tray-repeat-meta"
                testID="start-tray-repeat"
                icon={<RepeatIcon />}
                disabled={repeatBusy}
                onPress={onRepeatLast}
              />
            ) : null}
            <OptionRow
              label="Rutina guardada"
              meta={savedMeta(savedRoutines)}
              metaTestID="start-tray-saved-meta"
              testID="start-tray-saved"
              icon={<RoutineIcon />}
              onPress={() => (savedRoutines.length > 0 ? setView('routines') : onExplore())}
            />
            <OptionRow
              label="Explorar programas"
              meta="Elegí un reparto del catálogo"
              metaTestID="start-tray-explore-meta"
              testID="start-tray-explore"
              icon={<CompassIcon />}
              onPress={onExplore}
            />

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Empezar entrenamiento"
              testID="start-tray-start"
              onPress={onStartEmpty}
              style={({ pressed }) => [styles.cta, pressed ? styles.ctaPressed : null]}
            >
              <PlayIcon />
              <Text style={styles.ctaLabel}>Empezar entrenamiento</Text>
            </Pressable>
          </>
        ) : (
          <>
            <View style={styles.header}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Volver"
                testID="start-tray-back"
                onPress={() => setView('options')}
                style={styles.headerButton}
              >
                <Text style={styles.headerButtonLabel}>Volver</Text>
              </Pressable>
              <Text style={styles.title} accessibilityRole="header">
                Rutina guardada
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Cerrar bandeja de rutinas"
                testID="start-tray-routines-close"
                onPress={onClose}
                style={styles.headerButton}
              >
                <Text style={styles.headerButtonLabel}>Cerrar</Text>
              </Pressable>
            </View>
            <ScrollView style={styles.routineList}>
              {savedRoutines.map((routine) => (
                <Pressable
                  key={routine.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Iniciar ${routine.name}`}
                  testID={`start-tray-routine-${routine.id}`}
                  onPress={() => onStartRoutine(routine)}
                  style={({ pressed }) => [styles.option, pressed ? styles.optionPressed : null]}
                >
                  <View style={styles.optionBody}>
                    <Text style={styles.optionTitle}>{routine.name}</Text>
                    <Text style={styles.optionMeta} numberOfLines={1}>
                      {routine.exerciseNames.join(' · ')}
                    </Text>
                  </View>
                  <Chevron />
                </Pressable>
              ))}
            </ScrollView>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFill },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: color.scrim },
  tray: {
    position: 'absolute',
    left: space.sm,
    right: space.sm,
    backgroundColor: color.surfaceRaised,
    borderRadius: radius.lg,
    borderWidth: size.hairline,
    borderColor: color.border,
    paddingHorizontal: space.md,
    paddingBottom: space.md,
    gap: space.xs,
  },
  grabber: {
    alignSelf: 'center',
    width: space.xxl,
    height: space.xxs,
    marginTop: space.xs,
    borderRadius: radius.pill,
    backgroundColor: color.inkMuted,
  },
  header: {
    minHeight: size.touchMin,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontFamily: font.display,
    fontSize: fontSize.headline,
    lineHeight: lineHeight.headline,
    color: color.ink,
    textTransform: 'uppercase',
  },
  headerButton: {
    minHeight: size.touchMin,
    minWidth: size.touchMin,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.xs,
  },
  headerButtonLabel: {
    fontFamily: font.bodyMedium,
    fontSize: fontSize.callout,
    lineHeight: lineHeight.callout,
    color: color.inkSecondary,
  },
  option: {
    minHeight: size.setRow,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.xs,
    borderRadius: radius.md,
  },
  optionPressed: { backgroundColor: color.surface },
  optionIcon: {
    width: space.xxxl,
    height: space.xxxl,
    borderRadius: radius.sm,
    backgroundColor: color.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionBody: { flex: 1, gap: space.xxs },
  optionTitle: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: color.ink,
  },
  optionMeta: {
    fontFamily: font.body,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: color.inkSecondary,
  },
  routineList: { maxHeight: size.setRow * 4 },
  cta: {
    minHeight: size.touchMin,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.xs,
    marginTop: space.xs,
    borderRadius: radius.md,
    backgroundColor: color.accent,
  },
  ctaPressed: { backgroundColor: color.accentPressed },
  ctaLabel: {
    fontFamily: font.bodySemibold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: color.bg,
  },
});
