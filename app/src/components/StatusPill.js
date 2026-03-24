import React, { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";

import { useAppTheme } from "../theme/AppThemeContext";
import spacing from "../theme/spacing";
import typography from "../theme/typography";

const displayLabel = {
  open: "Open",
  acknowledged: "Acknowledged",
  accepted: "Accepted",
  assigned: "Assigned",
  "en route": "En Route",
  "on site": "On Site",
  resolved: "Resolved",
  cancelled: "Cancelled",
  escalated: "Escalated",
};

export default function StatusPill({ status = "open", style }) {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(), []);
  const normalized = String(status).toLowerCase();
  const aliases = {
    dispatched: "assigned",
    responding: "en route",
    active: "on site",
    en_route: "en route",
    on_site: "on site",
  };
  const statusStyles = {
    open: { bg: "#E5E7EB", text: "#374151" },
    acknowledged: { bg: "#DCFCE7", text: colors.success },
    accepted: { bg: "#DCFCE7", text: colors.success },
    assigned: { bg: "#DBEAFE", text: colors.primary },
    "en route": { bg: "#FFEDD5", text: colors.high },
    "on site": { bg: "#FEF3C7", text: "#92400E" },
    resolved: { bg: "#DCFCE7", text: colors.success },
    cancelled: { bg: "#F3F4F6", text: "#4B5563" },
    escalated: { bg: "#FEE2E2", text: colors.critical },
  };
  const key = aliases[normalized] || normalized;
  const tone = statusStyles[key] || { bg: "#F3F4F6", text: colors.text };
  const label = displayLabel[key] || status;

  return (
    <View style={[styles.pill, { backgroundColor: tone.bg }, style]}>
      <Text style={[styles.text, { color: tone.text }]}>{label}</Text>
    </View>
  );
}

function createStyles() {
  return StyleSheet.create({
    pill: {
      alignSelf: "flex-start",
      borderRadius: 999,
      minWidth: 86,
      paddingHorizontal: spacing.sm,
      paddingVertical: spacing.xs,
    },
    text: {
      ...typography.caption,
      fontWeight: "600",
      textAlign: "center",
    },
  });
}
