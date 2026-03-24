import React, { useMemo } from "react";
import { StyleSheet, View } from "react-native";

import { useAppTheme } from "../theme/AppThemeContext";
import spacing from "../theme/spacing";

export default function BottomActionBar({ children, style }) {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return <View style={[styles.container, style]}>{children}</View>;
}

function createStyles(colors) {
  return StyleSheet.create({
    container: {
      backgroundColor: colors.background,
      borderTopColor: colors.border,
      borderTopWidth: 1,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.md,
    },
  });
}

