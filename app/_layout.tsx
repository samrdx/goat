import { BarlowCondensed_600SemiBold } from '@expo-google-fonts/barlow-condensed/600SemiBold';
import { BarlowCondensed_700Bold } from '@expo-google-fonts/barlow-condensed/700Bold';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { DatabaseProvider } from '@/data/provider';
import { color, font, fontSize } from '@/ui/theme';

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    BarlowCondensed_600SemiBold,
    BarlowCondensed_700Bold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
  });

  if (!fontsLoaded) {
    return null;
  }

  return (
    <DatabaseProvider>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: color.surface },
          headerTintColor: color.ink,
          headerTitleStyle: { fontFamily: font.bodySemibold, fontSize: fontSize.body },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: color.bg },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="workout/[id]" options={{ title: 'Entrenamiento' }} />
        <Stack.Screen name="session/[id]" options={{ title: 'Entrenamiento terminado' }} />
        <Stack.Screen name="exercise/[id]" options={{ title: 'Ejercicio' }} />
        <Stack.Screen
          name="exercise-picker"
          options={{ title: 'Elegir ejercicio', presentation: 'modal' }}
        />
        <Stack.Screen
          name="gallery"
          options={{
            title: '',
            headerTransparent: true,
            headerStyle: { backgroundColor: 'transparent' },
            headerBackButtonDisplayMode: 'default',
          }}
        />
      </Stack>
    </DatabaseProvider>
  );
}
