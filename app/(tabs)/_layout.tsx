import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';

import { color, font, fontSize, size } from '@/ui/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

function tabIcon(name: IconName) {
  return ({
    color: tint,
    size: iconSize,
  }: {
    focused: boolean;
    color: ColorValue;
    size: number;
  }) => <Ionicons name={name} size={iconSize} color={tint as string} />;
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
          tabBarIcon: tabIcon('barbell-outline'),
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: 'Historial',
          tabBarButtonTestID: 'tab-history',
          tabBarIcon: tabIcon('time-outline'),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Ajustes',
          tabBarButtonTestID: 'tab-settings',
          tabBarIcon: tabIcon('options-outline'),
        }}
      />
    </Tabs>
  );
}
