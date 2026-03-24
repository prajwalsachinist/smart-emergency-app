import React, { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";

import spacing from "../theme/spacing";
import { useAppTheme } from "../theme/AppThemeContext";
import typography from "../theme/typography";

export default function StatCard({ title, value, accentColor, style }) {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const accent = accentColor || colors.secondary;

  return (
    <View style={[styles.card, style]}>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.valueRow}>
        <View style={[styles.dot, { backgroundColor: accent }]} />
        <Text style={[styles.value, { color: accent }]}>{value}</Text>
      </View>
    </View>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
    card: {
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderRadius: 14,
      borderWidth: 1,
      elevation: 1,
      minHeight: 96,
      padding: spacing.lg,
    },
    title: {
      ...typography.caption,
      color: colors.mutedText,
      marginBottom: spacing.sm,
      textTransform: "uppercase",
      letterSpacing: 0.5,
    },
    valueRow: {
      alignItems: "center",
      flexDirection: "row",
      gap: spacing.sm,
    },
    dot: {
      borderRadius: 4,
      height: 8,
      width: 8,
    },
    value: {
      ...typography.title,
      color: colors.text,
    },
  });
}
