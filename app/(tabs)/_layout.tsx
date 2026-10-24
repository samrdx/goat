import { Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';

import { HistoryTabIcon, HomeTabIcon, SettingsTabIcon } from '@/ui/components/tab-icons';
import { color, font, fontSize, size } from '@/ui/theme';

type IconComponent = (props: { color: string; size: number }) => React.JSX.Element;

function renderIcon(Icon: IconComponent) {
  return ({ color: tint, size: iconSize }: { color: ColorValue; size: number }) => (
    <Icon color={(tint as string) ?? color.inkSecondary} size={iconSize} />
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: color.accent,
        tabBarInactiveTintColor: color.inkSecondary,
        tabBarStyle: {
          backgroundColor: color.surface,
          borderTopColor: color.border,
          borderTopWidth: 1,
          height: size.tabBar,
          paddingTop: 8,
        },
        tabBarLabelStyle: { fontFamily: font.bodyMedium, fontSize: fontSize.micro },
        sceneStyle: { backgroundColor: color.bg },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Hoy',
          tabBarButtonTestID: 'tab-home',
          tabBarIcon: renderIcon(HomeTabIcon),
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: 'Historial',
          tabBarButtonTestID: 'tab-history',
          tabBarIcon: renderIcon(HistoryTabIcon),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Ajustes',
          tabBarButtonTestID: 'tab-settings',
          tabBarIcon: renderIcon(SettingsTabIcon),
        }}
      />
    </Tabs>
  );
}
