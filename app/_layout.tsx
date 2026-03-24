import { ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Platform } from 'react-native';
import 'react-native-reanimated';

if (Platform.OS === 'web') {
  require('./global.css');
}

import GlobalTopBar from './src/components/GlobalTopBar';
import { IncidentsProvider } from './src/state/IncidentsContext';
import { AuthProvider } from './src/state/AuthContext';
import { AppThemeProvider, useAppTheme } from './src/theme/AppThemeContext';

export const unstable_settings = {
  anchor: 'index',
};

export default function RootLayout() {
  return (
    <AppThemeProvider>
      <RootLayoutContent />
    </AppThemeProvider>
  );
}

function RootLayoutContent() {
  const { isDark, navigationTheme } = useAppTheme();

  return (
    <ThemeProvider value={navigationTheme}>
      <AuthProvider>
        <IncidentsProvider>
          <Stack>
            <Stack.Screen name="index" options={{ headerShown: false }} />
            <Stack.Screen name="login" options={{ headerShown: false }} />
            <Stack.Screen name="(operator)" options={{ headerShown: false }} />
            <Stack.Screen name="(responder)" options={{ headerShown: false }} />
            <Stack.Screen name="select-unit" options={{ title: 'Select Unit', header: () => <GlobalTopBar /> }} />
            <Stack.Screen name="incident/create" options={{ title: 'Create Incident', header: () => <GlobalTopBar /> }} />
            <Stack.Screen name="incident/[id]" options={{ title: 'Incident Detail', header: () => <GlobalTopBar /> }} />
            <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
          </Stack>
        </IncidentsProvider>
      </AuthProvider>
      <StatusBar style={isDark ? 'light' : 'dark'} />
    </ThemeProvider>
  );
}
