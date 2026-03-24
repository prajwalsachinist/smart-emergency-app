import { Redirect, Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import GlobalTopBar from '../src/components/GlobalTopBar';
import { useAuth } from '../src/state/AuthContext';
import { useAppTheme } from '../src/theme/AppThemeContext';

export default function ResponderTabsLayout() {
  const { currentUser } = useAuth();
  const { colors, isDark } = useAppTheme();
  const tabTone = isDark
    ? {
        background: (colors as any).card,
        border: (colors as any).border,
        activeTint: (colors as any).secondary,
        inactiveTint: (colors as any).mutedText,
        activeBg: (colors as any).background,
      }
    : {
        background: (colors as any).primary,
        border: (colors as any).secondary,
        activeTint: "#FFFFFF",
        inactiveTint: "rgba(255,255,255,0.72)",
        activeBg: "rgba(255,255,255,0.14)",
      };

  if (!currentUser || (currentUser as any).role !== 'responder') {
    return <Redirect href="/login" />;
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: true,
        header: () => <GlobalTopBar />,
        tabBarActiveTintColor: tabTone.activeTint,
        tabBarInactiveTintColor: tabTone.inactiveTint,
        tabBarLabelStyle: { fontSize: 12, fontWeight: '700', fontFamily: 'Montserrat' },
        tabBarStyle: {
          backgroundColor: tabTone.background,
          borderTopColor: tabTone.border,
          borderTopWidth: 1,
          height: 'auto'
        },
        tabBarActiveBackgroundColor: tabTone.activeBg,
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Dashboard',
          tabBarIcon: ({ color, size }) => <Ionicons name="speedometer" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="incidents"
        options={{
          title: 'Incidents',
          tabBarIcon: ({ color, size }) => <Ionicons name="warning" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="alerts"
        options={{
          title: 'Alerts',
          tabBarIcon: ({ color, size }) => <Ionicons name="notifications" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="map"
        options={{
          title: 'Map',
          tabBarIcon: ({ color, size }) => <Ionicons name="map" size={size} color={color} />,
        }}
      />
    </Tabs>
  );
}
