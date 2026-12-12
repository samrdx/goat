import { Tabs } from 'expo-router';

import { FloatingTabBar } from '@/ui/components/FloatingTabBar';
import { color } from '@/ui/theme';

/**
 * Five tabs under a floating pill bar. The bar is absolutely positioned, so
 * every screen pads its own bottom with `useFloatingBarMetrics`. `settings`
 * is the old Ajustes route: hidden from the bar, it redirects to `more`.
 */
export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: color.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Hoy' }} />
      <Tabs.Screen name="explore" options={{ title: 'Explorar' }} />
      <Tabs.Screen name="history" options={{ title: 'Historial' }} />
      <Tabs.Screen name="measures" options={{ title: 'Medidas' }} />
      <Tabs.Screen name="more" options={{ title: 'Más' }} />
      <Tabs.Screen name="settings" options={{ href: null }} />
    </Tabs>
  );
}
