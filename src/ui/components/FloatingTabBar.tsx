import { useEffect, useState } from 'react';
import { Keyboard, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { floatingBarMetrics } from '../floating-bar';
import { color, font, fontSize, lineHeight, radius, size, space } from '../theme';
import {
  ExploreTabIcon,
  HistoryTabIcon,
  HomeTabIcon,
  MeasuresTabIcon,
  MoreTabIcon,
  type TabIconProps,
} from './tab-icons';

interface TabDefinition {
  /** Expo Router route name under `app/(tabs)`. */
  name: string;
  label: string;
  testID: string;
  Icon: (props: TabIconProps) => React.JSX.Element;
}

/** The five tabs, in display order. Any other route (the legacy `settings`) is not shown. */
const TABS: readonly TabDefinition[] = [
  { name: 'index', label: 'Hoy', testID: 'tab-home', Icon: HomeTabIcon },
  { name: 'explore', label: 'Explorar', testID: 'tab-explore', Icon: ExploreTabIcon },
  { name: 'history', label: 'Historial', testID: 'tab-history', Icon: HistoryTabIcon },
  { name: 'measures', label: 'Medidas', testID: 'tab-measures', Icon: MeasuresTabIcon },
  { name: 'more', label: 'Más', testID: 'tab-more', Icon: MoreTabIcon },
];

/**
 * The part of React Navigation's `BottomTabBarProps` the bar uses. Declared
 * structurally so the bar renders in tests without a navigator.
 */
export interface FloatingTabBarProps {
  state: { index: number; routes: readonly { key: string; name: string }[] };
  emitter: {
    emit: (event: { type: 'tabPress'; target: string; canPreventDefault: true }) => {
      defaultPrevented: boolean;
    };
  };
  navigateToTab: (routeKey: string) => void;
  insets: { bottom: number };
}

/** Backdrop blur where the platform has one (web, iOS PWA); a plain translucent fill elsewhere. */
const glassBlur =
  Platform.OS === 'web'
    ? ({
        backdropFilter: `blur(${size.glassBlur}px) saturate(1.5)`,
        WebkitBackdropFilter: `blur(${size.glassBlur}px) saturate(1.5)`,
      } as object)
    : null;

/** Android resizes the window for the keyboard; the bar would ride above it and hide the field. */
function useKeyboardVisible(): boolean {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const show = Keyboard.addListener('keyboardDidShow', () => setVisible(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setVisible(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return visible;
}

export function FloatingTabBar({ state, emitter, navigateToTab, insets }: FloatingTabBarProps) {
  const keyboardVisible = useKeyboardVisible();
  const focusedName = state.routes[state.index]?.name;
  const { bottomOffset } = floatingBarMetrics(insets.bottom);

  if (keyboardVisible) return null;

  return (
    <View
      accessibilityRole="tablist"
      testID="floating-tab-bar"
      style={[styles.bar, { bottom: bottomOffset }, glassBlur]}
    >
      {TABS.map((tab) => {
        const route = state.routes.find((candidate) => candidate.name === tab.name);
        if (!route) return null;
        const focused = focusedName === tab.name;
        const onPress = () => {
          const event = emitter.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!focused && !event.defaultPrevented) navigateToTab(route.key);
        };
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityLabel={tab.label}
            accessibilityState={{ selected: focused }}
            testID={tab.testID}
            onPress={onPress}
            style={({ pressed }) => [
              styles.tab,
              focused ? styles.tabFocused : null,
              pressed && !focused ? styles.tabPressed : null,
            ]}
          >
            <tab.Icon color={focused ? color.accent : color.inkSecondary} size={size.icon} />
            <Text style={[styles.label, focused ? styles.labelFocused : null]}>{tab.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: space.md,
    right: space.md,
    height: size.floatingBar,
    flexDirection: 'row',
    alignItems: 'stretch',
    padding: space.xxs,
    borderRadius: radius.pill,
    backgroundColor: color.glass,
    borderWidth: size.hairline,
    borderColor: color.border,
  },
  tab: {
    flex: 1,
    minHeight: size.touchMin,
    minWidth: size.touchMin,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.xxs,
    borderRadius: radius.pill,
  },
  tabFocused: { backgroundColor: color.surfaceRaised },
  tabPressed: { backgroundColor: color.surface },
  label: {
    fontFamily: font.bodyMedium,
    fontSize: fontSize.micro,
    lineHeight: lineHeight.micro,
    color: color.inkSecondary,
  },
  // The accent never colours small text (goat-design): the lime icon marks the tab, the label goes to ink.
  labelFocused: { color: color.ink },
});
