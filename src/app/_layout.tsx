import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StoreProvider } from '@/lib/store';
import { useTheme } from '@/lib/theme';

export default function RootLayout() {
  const t = useTheme();
  return (
    <StoreProvider>
      <StatusBar style="auto" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: t.bg },
          headerTintColor: t.ink,
          headerShadowVisible: false,
          headerBackTitle: 'Zurück',
          contentStyle: { backgroundColor: t.bg },
        }}>
        <Stack.Screen name="index" options={{ title: 'Meine Fahrzeuge' }} />
        <Stack.Screen name="vehicle/[id]" options={{ title: '' }} />
        <Stack.Screen name="vehicle/form" options={{ title: 'Fahrzeug', presentation: 'modal' }} />
      </Stack>
    </StoreProvider>
  );
}
