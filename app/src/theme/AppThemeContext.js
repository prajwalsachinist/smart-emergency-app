import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { DarkTheme as NavigationDarkTheme, DefaultTheme as NavigationDefaultTheme } from "@react-navigation/native";
import { Platform, useColorScheme } from "react-native";

import { darkColors, lightColors } from "./colors";

const STORAGE_KEY = "smart-emergency.theme-mode";
const AppThemeContext = createContext(null);

function getStoredMode() {
  if (Platform.OS !== "web") return "system";
  try {
    const value = globalThis.localStorage?.getItem(STORAGE_KEY);
    if (value === "dark" || value === "light" || value === "system") {
      return value;
    }
    return "system";
  } catch {
    return "system";
  }
}

export function AppThemeProvider({ children }) {
  const [mode, setMode] = useState(getStoredMode);
  const systemScheme = useColorScheme();
  const resolvedMode = mode === "system" ? (systemScheme === "dark" ? "dark" : "light") : mode;

  useEffect(() => {
    if (Platform.OS !== "web") return;
    try {
      globalThis.localStorage?.setItem(STORAGE_KEY, mode);
    } catch {
      // Ignore storage errors in restricted environments.
    }
  }, [mode]);

  const toggleTheme = () => {
    setMode((prev) => {
      const current = prev === "system" ? (systemScheme === "dark" ? "dark" : "light") : prev;
      return current === "dark" ? "light" : "dark";
    });
  };

  const colors = resolvedMode === "dark" ? darkColors : lightColors;
  const navigationTheme = useMemo(() => {
    const base = resolvedMode === "dark" ? NavigationDarkTheme : NavigationDefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        background: colors.background,
        card: colors.card,
        primary: colors.primary,
        text: colors.text,
        border: colors.border,
      },
    };
  }, [colors, resolvedMode]);

  const value = useMemo(
    () => ({
      mode,
      resolvedMode,
      isDark: resolvedMode === "dark",
      colors,
      navigationTheme,
      toggleTheme,
      setThemeMode: setMode,
    }),
    [colors, mode, navigationTheme, resolvedMode]
  );

  return <AppThemeContext.Provider value={value}>{children}</AppThemeContext.Provider>;
}

export function useAppTheme() {
  const context = useContext(AppThemeContext);
  if (!context) {
    throw new Error("useAppTheme must be used within AppThemeProvider");
  }
  return context;
}

export default function AppThemeContextRoutePlaceholder() {
  return null;
}
