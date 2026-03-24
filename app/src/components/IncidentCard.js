import React, { useMemo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import spacing from "../theme/spacing";
import { useAppTheme } from "../theme/AppThemeContext";
import typography from "../theme/typography";
import IncidentTypeIcon from "./IncidentTypeIcon";
import SeverityBadge from "./SeverityBadge";
import StatusPill from "./StatusPill";

function toTitle(value = "") {
  return String(value)
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export default function IncidentCard({ incident, onPress, style }) {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  if (!incident) {
    return null;
  }

  const Container = onPress ? Pressable : View;
  const containerProps = onPress
    ? {
        onPress,
        style: ({ pressed }) => [styles.card, pressed && styles.pressed, style],
      }
    : { style: [styles.card, style] };

  return (
    <Container {...containerProps}>
      <View style={styles.topRow}>
        <SeverityBadge severity={incident.severity} />
        <StatusPill status={incident.status} />
      </View>

      <View style={styles.typeRow}>
        <IncidentTypeIcon type={incident.type} style={styles.typeIcon} />
        <Text style={styles.type}>{toTitle(incident.type)}</Text>
      </View>
      <Text style={styles.location}>{incident.locationName}</Text>

      <View style={styles.metaRow}>
        <Text style={styles.metaLabel}>Reported</Text>
        <Text style={styles.metaValue}>{incident.reportedTime}</Text>
      </View>
      <View style={styles.metaRow}>
        <Text style={styles.metaLabel}>Assigned Unit</Text>
        <Text style={styles.metaValue}>{incident.assignedUnit}</Text>
      </View>
      <View style={styles.metaRow}>
        <Text style={styles.metaLabel}>ETA</Text>
        <Text style={styles.metaValue}>{incident.eta}</Text>
      </View>
    </Container>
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
      padding: spacing.lg,
    },
    pressed: {
      opacity: 0.88,
    },
    topRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginBottom: spacing.md,
    },
    type: {
      ...typography.subtitle,
      color: colors.text,
      marginBottom: spacing.xs,
    },
    typeRow: {
      alignItems: "center",
      flexDirection: "row",
      marginBottom: spacing.xs,
    },
    typeIcon: {
      marginRight: spacing.sm,
    },
    location: {
      ...typography.body,
      color: colors.mutedText,
      marginBottom: spacing.md,
    },
    metaRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginTop: spacing.xs,
    },
    metaLabel: {
      ...typography.caption,
      color: colors.mutedText,
    },
    metaValue: {
      ...typography.body,
      color: colors.text,
      fontWeight: "600",
    },
  });
}
