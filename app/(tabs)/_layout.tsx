import { Tabs } from 'expo-router';

import { color, font, fontSize, size } from '@/ui/theme';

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
      <Tabs.Screen name="index" options={{ title: 'Hoy', tabBarButtonTestID: 'tab-home' }} />
      <Tabs.Screen
        name="history"
        options={{ title: 'Historial', tabBarButtonTestID: 'tab-history' }}
      />
      <Tabs.Screen
        name="settings"
        options={{ title: 'Ajustes', tabBarButtonTestID: 'tab-settings' }}
      />
    </Tabs>
  );
}
