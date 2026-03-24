import React, { useMemo } from "react";
import { Pressable, StyleSheet, Text } from "react-native";

import spacing from "../theme/spacing";
import { useAppTheme } from "../theme/AppThemeContext";
import typography from "../theme/typography";

export default function ActionButton({
  label,
  variant,
  onPress,
  disabled = false,
  style,
  textStyle,
}) {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(), []);
  const variantColors = useMemo(
    () => ({
      accept: colors.success,
      resolve: colors.success,
      escalate: colors.critical,
      reassign: colors.high,
      "en route": colors.high,
      en_route: colors.high,
      "on site": colors.medium,
      on_site: colors.medium,
      "log incident": colors.success,
      "simulate incident": colors.secondary,
    }),
    [colors]
  );
  const key = String(variant || label || "").toLowerCase();
  const backgroundColor = variantColors[key] || colors.secondary;

  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor },
        pressed && !disabled && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}>
      <Text style={[styles.label, textStyle]}>{label}</Text>
    </Pressable>
  );
}

function createStyles() {
  return StyleSheet.create({
    button: {
      alignItems: "center",
      borderRadius: 10,
      borderWidth: 1,
      borderColor: "rgba(255,255,255,0.16)",
      justifyContent: "center",
      minHeight: 50,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.md,
    },
    pressed: {
      opacity: 0.9,
    },
    disabled: {
      opacity: 0.5,
    },
    label: {
      ...typography.subtitle,
      color: "#FFFFFF",
      fontSize: 16,
      fontWeight: "700",
    },
  });
}
