import React, { useMemo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import spacing from "../theme/spacing";
import { useAppTheme } from "../theme/AppThemeContext";
import typography from "../theme/typography";

export default function AppHeader({
  title,
  subtitle,
  subtitleNode,
  badgeText,
  actionLabel,
  onActionPress,
  style,
  titleStyle,
  subtitleStyle,
}) {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={[styles.container, style]}>
      <View style={styles.left}>
        <Text style={[styles.title, titleStyle]}>{title}</Text>
        {subtitleNode ? subtitleNode : subtitle ? <Text style={[styles.subtitle, subtitleStyle]}>{subtitle}</Text> : null}
      </View>
      <View style={styles.right}>
        {badgeText ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{badgeText}</Text>
          </View>
        ) : null}
        {actionLabel && onActionPress ? (
          <Pressable style={styles.actionButton} onPress={onActionPress}>
            <Text style={styles.actionText}>{actionLabel}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
    container: {
      alignItems: "center",
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderRadius: 14,
      borderWidth: 1,
      borderLeftColor: colors.secondary,
      borderLeftWidth: 4,
      flexDirection: "row",
      justifyContent: "space-between",
      marginBottom: spacing.lg,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.md,
    },
    left: {
      flex: 1,
      marginRight: spacing.sm,
    },
    right: {
      alignItems: "flex-end",
      gap: spacing.xs,
    },
    title: {
      ...typography.title,
      color: colors.text,
    },
    subtitle: {
      ...typography.caption,
      color: colors.mutedText,
      marginTop: spacing.xs,
    },
    badge: {
      backgroundColor: colors.background,
      borderRadius: 999,
      paddingHorizontal: spacing.sm,
      paddingVertical: spacing.xs,
    },
    badgeText: {
      ...typography.caption,
      color: colors.primary,
      fontWeight: "700",
    },
    actionButton: {
      backgroundColor: colors.background,
      borderColor: colors.border,
      borderRadius: 999,
      borderWidth: 1,
      paddingHorizontal: spacing.sm,
      paddingVertical: spacing.xs,
    },
    actionText: {
      ...typography.caption,
      color: colors.text,
      fontWeight: "700",
    },
  });
}
