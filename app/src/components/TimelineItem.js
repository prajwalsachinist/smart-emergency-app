import React, { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";

import { useAppTheme } from "../theme/AppThemeContext";
import spacing from "../theme/spacing";
import typography from "../theme/typography";

export default function TimelineItem({ label, time, icon, dotColor, style }) {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const markerColor = dotColor || colors.primary;

  return (
    <View style={[styles.row, style]}>
      <View style={styles.markerWrap}>
        {icon ? <Text style={styles.icon}>{icon}</Text> : <View style={[styles.dot, { backgroundColor: markerColor }]} />}
      </View>

      <View style={styles.content}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.time}>{time}</Text>
      </View>
    </View>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
    row: {
      alignItems: "flex-start",
      flexDirection: "row",
      gap: spacing.md,
      paddingVertical: spacing.sm,
    },
    markerWrap: {
      alignItems: "center",
      justifyContent: "center",
      minHeight: 20,
      width: 18,
    },
    dot: {
      borderRadius: 5,
      height: 10,
      width: 10,
    },
    icon: {
      fontSize: 14,
      lineHeight: 18,
    },
    content: {
      flex: 1,
    },
    label: {
      ...typography.body,
      color: colors.text,
      fontWeight: "600",
    },
    time: {
      ...typography.caption,
      color: colors.mutedText,
      marginTop: spacing.xs,
    },
  });
}
