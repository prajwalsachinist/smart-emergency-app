import React, { useMemo } from "react";
import { Alert, SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";

import ActionButton from "../components/ActionButton";
import AppHeader from "../components/AppHeader";
import IncidentCard from "../components/IncidentCard";
import IncidentTypeIcon from "../components/IncidentTypeIcon";
import SeverityBadge from "../components/SeverityBadge";
import StatusPill from "../components/StatusPill";
import { useAuth } from "../state/AuthContext";
import { useIncidents } from "../state/IncidentsContext";
import { useAppTheme } from "../theme/AppThemeContext";
import spacing from "../theme/spacing";
import typography from "../theme/typography";

export default function ResponderHomeScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { currentUser } = useAuth();
  const responderName = String(currentUser?.name || "").trim() || "Responder";
  const greeting = getTimeGreeting();
  const { incidents, setIncidentStatus, escalateIncident, isLoadingIncidents, incidentsError } = useIncidents();
  const unitId = currentUser?.unitId || "";
  const normalizedUnitId = String(unitId).toUpperCase();
  const unitType = getResponderUnitType(unitId);
  const incidentBuckets = useMemo(() => {
    let active = null;
    const awareness = [];

    incidents.forEach((incident) => {
      const status = String(incident.status || "").toLowerCase();
      if (status === "resolved" || status === "cancelled") return;

      const assigned = String(incident.assignedUnit || "").toUpperCase();
      if (assigned === normalizedUnitId) {
        if (!active) active = incident;
        return;
      }

      if (matchesUnitType(incident.type, unitType) && awareness.length < 3) {
        awareness.push(incident);
      }
    });

    return { activeIncident: active, awarenessIncidents: awareness };
  }, [incidents, normalizedUnitId, unitType]);
  const activeIncident = incidentBuckets.activeIncident;
  const awarenessIncidents = incidentBuckets.awarenessIncidents;

  const hasAssignment = Boolean(activeIncident);

  const onAccept = async () => {
    if (!activeIncident) return;
    try {
      await setIncidentStatus(activeIncident.id, "acknowledged", "Responder accepted assignment");
      Alert.alert("Accepted", "Incident assignment accepted.");
    } catch (error) {
      Alert.alert("Action failed", error?.message || "Could not update status.");
    }
  };

  const onEnRoute = async () => {
    if (!activeIncident) return;
    try {
      await setIncidentStatus(activeIncident.id, "en_route", "Responder marked status as En Route");
      Alert.alert("Status Updated", "You are marked as En Route.");
    } catch (error) {
      Alert.alert("Action failed", error?.message || "Could not update status.");
    }
  };

  const onOnSite = async () => {
    if (!activeIncident) return;
    try {
      await setIncidentStatus(activeIncident.id, "on_site", "Responder arrived on site");
      Alert.alert("Status Updated", "You are marked as On Site.");
    } catch (error) {
      Alert.alert("Action failed", error?.message || "Could not update status.");
    }
  };

  const onRequestBackup = async () => {
    if (!activeIncident) return;
    try {
      await escalateIncident(activeIncident.id, {
        timelineLabel: "Responder requested backup",
        increaseSeverity: false,
      });
      Alert.alert("Backup Requested", "Operator has been notified for backup support.");
    } catch (error) {
      Alert.alert("Action failed", error?.message || "Could not request backup.");
    }
  };

  const onResolve = async () => {
    if (!activeIncident) return;
    try {
      await setIncidentStatus(activeIncident.id, "resolved", "Incident resolved by responder");
      Alert.alert("Resolved", "Incident resolved. You are now available.");
    } catch (error) {
      Alert.alert("Action failed", error?.message || "Could not resolve incident.");
    }
  };

  const onSwitchUnit = () => {
    router.push("/select-unit");
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <AppHeader
            title={`${greeting}, ${responderName}!`}
            titleStyle={styles.pageHeaderTitle}
            subtitleNode={
              unitId ? (
                <Text style={styles.headerUnitLine}>
                  <Text style={styles.headerUnitLabel}>Unit </Text>
                  <Text style={styles.headerUnitValue}>{unitId}</Text>
                </Text>
              ) : (
                <Text style={styles.headerUnitLine}>No unit selected</Text>
              )
            }
            actionLabel="Switch Unit"
            onActionPress={onSwitchUnit}
          />
          {incidentsError ? <Text style={styles.errorText}>{incidentsError}</Text> : null}

          {isLoadingIncidents ? (
            <Text style={styles.infoText}>Loading assignment...</Text>
          ) : hasAssignment ? (
            <>
              <Text style={styles.sectionTitle}>Current Assignment</Text>
              <View style={styles.incidentCard}>
                <View style={styles.rowTop}>
                  <View style={styles.incidentTypeRow}>
                    <IncidentTypeIcon type={activeIncident.type} style={styles.incidentTypeIcon} />
                    <Text style={styles.incidentType}>{toTitle(activeIncident.type)}</Text>
                  </View>
                  <SeverityBadge severity={activeIncident.severity} />
                </View>

                <Text style={styles.location}>{activeIncident.locationName}</Text>

                <DetailRow styles={styles} label="ETA" value={activeIncident.eta} />
                <DetailRow styles={styles} label="Current Status" valueNode={<StatusPill status={activeIncident.status} />} />
              </View>

              <Text style={styles.sectionTitle}>Actions</Text>
              <View style={styles.actionsGrid}>
                <ActionButton label="Accept" variant="accept" style={styles.actionHalf} onPress={onAccept} />
                <ActionButton label="En Route" variant="en route" style={styles.actionHalf} onPress={onEnRoute} />
                <ActionButton label="On Site" variant="on site" style={styles.actionHalf} onPress={onOnSite} />
                <ActionButton
                  label="Request Backup"
                  variant="escalate"
                  style={styles.actionHalf}
                  onPress={onRequestBackup}
                />
                <ActionButton label="Resolve" variant="resolve" onPress={onResolve} />
              </View>
            </>
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyTitle}>No active assignment</Text>
              <Text style={styles.emptySubtitle}>You are currently available</Text>
            </View>
          )}
          {!isLoadingIncidents && awarenessIncidents.length > 0 ? (
            <View style={styles.awarenessSection}>
              <Text style={styles.sectionTitle}>Team Awareness</Text>
              <Text style={styles.awarenessSubtext}>
                Active {toTitle(unitType)} incidents assigned to other units.
              </Text>
              <View style={styles.awarenessList}>
                {awarenessIncidents.map((incident) => (
                  <IncidentCard key={incident.id} incident={incident} />
                ))}
              </View>
            </View>
          ) : null}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

function getResponderUnitType(unitId = "") {
  const normalized = String(unitId || "").toUpperCase();
  if (normalized.startsWith("FIRE-")) return "fire";
  if (normalized.startsWith("AMB-")) return "medical";
  if (normalized.startsWith("SEC-")) return "security";
  if (normalized.startsWith("MNT-")) return "maintenance";
  return "";
}

function matchesUnitType(incidentType = "", unitType = "") {
  const key = String(incidentType || "").toLowerCase();
  if (unitType === "fire") return key.includes("fire");
  if (unitType === "medical") return key.includes("medical");
  if (unitType === "security") return key.includes("security");
  if (unitType === "maintenance") return key.includes("maintenance") || key.includes("water") || key.includes("power");
  return false;
}

function toTitle(value = "") {
  return String(value)
    .replaceAll("_", " ")
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function getTimeGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good Morning";
  if (hour < 18) return "Good Afternoon";
  return "Good Evening";
}

function DetailRow({ label, value, valueNode, styles }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      {valueNode || <Text style={styles.detailValue}>{value}</Text>}
    </View>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
    safeArea: {
      backgroundColor: colors.background,
      flex: 1,
    },
    container: {
      flex: 1,
    },
    content: {
      padding: spacing.lg,
      paddingBottom: spacing.xl,
    },
    sectionTitle: {
      ...typography.subtitle,
      color: colors.text,
      marginBottom: spacing.md,
    },
    pageHeaderTitle: {
      fontSize: 18,
      marginBottom: spacing.xs,
    },
    headerUnitLine: {
      ...typography.caption,
      color: colors.mutedText,
      marginTop: spacing.xs,
    },
    headerUnitLabel: {
      color: colors.mutedText,
      fontWeight: "700",
      fontSize: 12,
    },
    headerUnitValue: {
      color: colors.text,
      fontWeight: "700",
      fontSize: 12,
    },
    incidentCard: {
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderRadius: 14,
      borderWidth: 1,
      elevation: 1,
      marginBottom: spacing.xl,
      padding: spacing.lg,
    },
    rowTop: {
      alignItems: "center",
      flexDirection: "row",
      justifyContent: "space-between",
      marginBottom: spacing.sm,
    },
    incidentType: {
      ...typography.subtitle,
      color: colors.text,
    },
    incidentTypeRow: {
      alignItems: "center",
      flexDirection: "row",
    },
    incidentTypeIcon: {
      marginRight: spacing.sm,
    },
    location: {
      ...typography.body,
      color: colors.mutedText,
      marginBottom: spacing.md,
    },
    detailRow: {
      alignItems: "center",
      flexDirection: "row",
      justifyContent: "space-between",
      marginTop: spacing.sm,
    },
    detailLabel: {
      ...typography.caption,
      color: colors.mutedText,
    },
    detailValue: {
      ...typography.body,
      color: colors.text,
      fontWeight: "600",
    },
    actionsGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: spacing.md,
    },
    actionHalf: {
      width: "48%",
    },
    awarenessSection: {
      marginTop: spacing.xl,
    },
    awarenessSubtext: {
      ...typography.caption,
      color: colors.mutedText,
      marginBottom: spacing.md,
    },
    awarenessList: {
      gap: spacing.md,
    },
    emptyState: {
      alignItems: "center",
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderRadius: 14,
      borderWidth: 1,
      elevation: 1,
      marginTop: spacing.xl,
      padding: spacing.xl,
    },
    emptyTitle: {
      ...typography.subtitle,
      color: colors.text,
      marginBottom: spacing.xs,
    },
    emptySubtitle: {
      ...typography.body,
      color: colors.mutedText,
    },
    infoText: {
      ...typography.body,
      color: colors.mutedText,
    },
    errorText: {
      ...typography.caption,
      color: colors.critical,
      marginBottom: spacing.sm,
    },
  });
}
