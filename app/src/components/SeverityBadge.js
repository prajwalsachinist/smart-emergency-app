import React, { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";

import { useAppTheme } from "../theme/AppThemeContext";
import spacing from "../theme/spacing";
import typography from "../theme/typography";

export default function SeverityBadge({ severity = "low", style }) {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(), []);
  const key = String(severity).toLowerCase();
  const severityStyles = {
    critical: { bg: "#FEE2E2", text: colors.critical },
    high: { bg: "#FFEDD5", text: colors.high },
    medium: { bg: "#FEF9C3", text: "#A16207" },
    low: { bg: "#DCFCE7", text: colors.low },
  };
  const tone = severityStyles[key] || { bg: "#F3F4F6", text: colors.text };

  return (
    <View style={[styles.badge, { backgroundColor: tone.bg }, style]}>
      <Text style={[styles.label, { color: tone.text }]}>{key.toUpperCase()}</Text>
    </View>
  );
}

function createStyles() {
  return StyleSheet.create({
    badge: {
      alignSelf: "flex-start",
      borderRadius: 999,
      minWidth: 78,
      paddingHorizontal: spacing.sm,
      paddingVertical: spacing.xs,
    },
    label: {
      ...typography.caption,
      fontWeight: "700",
      letterSpacing: 0.4,
      textAlign: "center",
    },
  });
}
