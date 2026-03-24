import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";

import ActionButton from "../components/ActionButton";
import AppHeader from "../components/AppHeader";
import BottomActionBar from "../components/BottomActionBar";
import IncidentTypeIcon from "../components/IncidentTypeIcon";
import StatusPill from "../components/StatusPill";
import TimelineItem from "../components/TimelineItem";
import mockUnits from "../data/mockUnits";
import { getIncidentById } from "../services/api";
import { connectSocket } from "../services/socket";
import { useAuth } from "../state/AuthContext";
import { useIncidents } from "../state/IncidentsContext";
import { useAppTheme } from "../theme/AppThemeContext";
import spacing from "../theme/spacing";
import typography from "../theme/typography";

export default function IncidentDetailScreen({ incidentId }) {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { currentUser } = useAuth();
  const { setIncidentStatus, escalateIncident } = useIncidents();
  const [incident, setIncident] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadIncident = useCallback(async () => {
    if (!incidentId) {
      setError("Missing incident id");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const data = await getIncidentById(incidentId);
      setIncident(normalizeIncidentData(data));
    } catch (e) {
      setError(e.message || "Failed to load incident");
      setIncident(null);
    } finally {
      setLoading(false);
    }
  }, [incidentId]);

  useEffect(() => {
    loadIncident();
  }, [loadIncident]);

  useEffect(() => {
    if (!incidentId) return undefined;
    const socket = connectSocket();
    const matchesCurrentIncident = (payload) => {
      const payloadId = payload?.incidentId || payload?._id || payload?.id;
      return String(payloadId) === String(incidentId);
    };

    const handleIncidentUpdate = (payload) => {
      if (matchesCurrentIncident(payload)) {
        loadIncident();
      }
    };

    socket.on("incidentUpdated", handleIncidentUpdate);
    socket.on("incidentResolved", handleIncidentUpdate);

    return () => {
      socket.off("incidentUpdated", handleIncidentUpdate);
      socket.off("incidentResolved", handleIncidentUpdate);
    };
  }, [incidentId, loadIncident]);

  const onAcknowledge = async () => {
    if (!incident) return;
    await setIncidentStatus(incident.id, "acknowledged", "Responder accepted assignment");
    Alert.alert("Acknowledged", "Incident status updated to Acknowledged.");
    await loadIncident();
  };

  const onEscalate = async () => {
    if (!incident) return;
    await escalateIncident(incident.id, {
      timelineLabel: "Incident escalated by operator",
      increaseSeverity: true,
    });
    Alert.alert("Escalated", "Escalation level and severity have been increased.");
    await loadIncident();
  };

  const onRequestBackup = async () => {
    if (!incident) return;
    await escalateIncident(incident.id, {
      timelineLabel: "Responder requested backup",
      increaseSeverity: false,
    });
    Alert.alert("Backup Requested", "Escalation level has been increased.");
    await loadIncident();
  };

  const onResolve = async () => {
    if (!incident) return;
    await setIncidentStatus(incident.id, "resolved", "Incident marked as resolved");
    Alert.alert("Resolved", "Incident has been resolved.");
    await loadIncident();
  };

  const onWithdraw = async () => {
    if (!incident) return;
    await setIncidentStatus(incident.id, "cancelled", "Incident withdrawn by operator");
    Alert.alert("Withdrawn", "Incident has been withdrawn.");
    await loadIncident();
  };

  const onEnRoute = async () => {
    if (!incident) return;
    await setIncidentStatus(incident.id, "en_route", "Responder marked status as En Route");
    Alert.alert("Status Updated", "You are marked as En Route.");
    await loadIncident();
  };

  const onOnSite = async () => {
    if (!incident) return;
    await setIncidentStatus(incident.id, "on_site", "Responder arrived on site");
    Alert.alert("Status Updated", "You are marked as On Site.");
    await loadIncident();
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.notFound}>
          <Text style={styles.notFoundText}>Loading incident...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error || !incident) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.notFound}>
          <Text style={styles.notFoundText}>{error || "Incident not found."}</Text>
        </View>
      </SafeAreaView>
    );
  }

  const assignedUnit = mockUnits.find((unit) => unit.id === incident.assignedUnit);
  const capacity = getUnitCapacity(assignedUnit);
  const role = String(currentUser?.role || "").toLowerCase();
  const statusKey = String(incident.status || "").toLowerCase().replace(/\s+/g, "_");
  const isClosed = statusKey === "resolved" || statusKey === "cancelled";
  const isOperator = role === "operator";
  const isResponder = role === "responder";
  const isAssignedResponder =
    isResponder &&
    String(currentUser?.unitId || "").toUpperCase() === String(incident.assignedUnit || "").toUpperCase();
  const showOperatorActions = isOperator && !isClosed;
  const showResponderActions = isAssignedResponder && !isClosed;

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <AppHeader
            title={`${toTitle(incident.type)} Incident`}
            subtitle={incident.locationName}
            badgeText={toTitle(incident.status)}
          />

        <View style={styles.metaCard}>
          <View style={styles.incidentTypeRow}>
            <IncidentTypeIcon type={incident.type} style={styles.incidentTypeIcon} />
            <Text style={styles.incidentTypeText}>{toTitle(incident.type)}</Text>
          </View>
          <Text style={styles.metaText}>Incident ID: {incident.id}</Text>
          <Text style={styles.metaText}>Severity: {toTitle(incident.severity)}</Text>
          <Text style={styles.metaText}>Reported: {incident.reportedTime}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Assigned Unit</Text>
          <View style={styles.card}>
            <DetailRow styles={styles} label="Unit Name" value={assignedUnit?.name || incident.assignedUnit || "Unassigned"} />
            <DetailRow styles={styles} label="Current State" value={toTitle(assignedUnit?.status || incident.status)} />
            <DetailRow styles={styles} label="ETA" value={incident.eta || "N/A"} />
            <DetailRow styles={styles} label="Capacity" value={capacity} last />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Live Status</Text>
          <View style={styles.card}>
            <View style={styles.liveStatusRow}>
              <Text style={styles.rowLabel}>Incident Status</Text>
              <StatusPill status={incident.status} />
            </View>
            <DetailRow styles={styles} label="Escalation Level" value={`Level ${incident.escalationLevel || 0}`} last />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Timeline</Text>
          <View style={styles.card}>
            {incident.timeline.map((entry, index) => (
              <TimelineItem
                key={`${incident.id}-${entry.time}-${index}`}
                label={entry.event}
                time={entry.time}
                dotColor={statusToColor(entry.status, colors)}
              />
            ))}
          </View>
        </View>

          {isOperator && isClosed ? (
            <Text style={styles.readOnlyText}>No operator actions for closed incidents.</Text>
          ) : null}
          {isResponder && !isAssignedResponder ? (
            <Text style={styles.readOnlyText}>Read-only: this incident is assigned to another unit.</Text>
          ) : null}
          {isResponder && isClosed ? (
            <Text style={styles.readOnlyText}>Incident is closed.</Text>
          ) : null}
        </ScrollView>

        {showOperatorActions || showResponderActions ? (
          <BottomActionBar>
            <View style={styles.actionsGrid}>
              {showOperatorActions ? (
                <>
                  <ActionButton
                    label="Escalate"
                    variant="escalate"
                    style={styles.actionHalf}
                    onPress={onEscalate}
                  />
                  <ActionButton
                    label="Withdraw"
                    variant="reassign"
                    style={styles.actionHalf}
                    onPress={onWithdraw}
                  />
                </>
              ) : null}
              {showResponderActions ? (
                <>
                  <ActionButton label="Accept" variant="accept" style={styles.actionHalf} onPress={onAcknowledge} />
                  <ActionButton label="En Route" style={styles.actionHalf} onPress={onEnRoute} />
                  <ActionButton label="On Site" style={styles.actionHalf} onPress={onOnSite} />
                  <ActionButton
                    label="Request Backup"
                    variant="escalate"
                    style={styles.actionHalf}
                    onPress={onRequestBackup}
                  />
                  <ActionButton label="Resolve" variant="resolve" onPress={onResolve} />
                </>
              ) : null}
            </View>
          </BottomActionBar>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

function normalizeIncidentData(incident) {
  const timeline = Array.isArray(incident.timeline) ? incident.timeline : [];
  return {
    ...incident,
    id: incident.incidentId || incident._id,
    status: toDisplayStatus(incident.status),
    reportedTime: formatTime(incident.createdAt),
    timeline: timeline.length
      ? timeline.map((item) => ({
          event: item.label || item.event || "Status updated",
          time: formatTime(item.timestamp),
          status: toDisplayStatus(item.status || incident.status),
        }))
      : [{ event: "Incident created", time: formatTime(incident.createdAt), status: toDisplayStatus(incident.status) }],
  };
}

function toDisplayStatus(status) {
  const key = String(status || "").toLowerCase();
  const map = {
    en_route: "en route",
    on_site: "on site",
  };
  return map[key] || key;
}

function formatTime(value) {
  if (!value) return "N/A";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "N/A";
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function getUnitCapacity(unit) {
  if (!unit) return "N/A";
  const type = String(unit.type).toLowerCase();
  if (type === "medical") return "2 patients";
  if (type === "fire") return "1500 L tank";
  if (type === "security") return "4 officers";
  if (type === "maintenance") return "1 repair team";
  if (type === "rescue") return "5 responders";
  return "Standard";
}

function toTitle(value = "") {
  return String(value)
    .replaceAll("_", " ")
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function statusToColor(status, colors) {
  const key = String(status).toLowerCase();
  if (key === "open" || key === "queued") return colors.high;
  if (key === "dispatched" || key === "responding" || key === "acknowledged" || key === "assigned" || key === "en route" || key === "en_route") {
    return colors.primary;
  }
  if (key === "cancelled") return colors.mutedText;
  if (key === "active" || key === "on site" || key === "on_site" || key === "monitoring" || key === "escalated") {
    return colors.critical;
  }
  return colors.success;
}

function DetailRow({ label, value, last = false, styles }) {
  return (
    <View style={[styles.row, last && styles.rowLast]}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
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
      paddingBottom: spacing.md,
    },
    metaCard: {
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderRadius: 14,
      borderWidth: 1,
      elevation: 1,
      marginBottom: spacing.lg,
      padding: spacing.lg,
    },
    metaText: {
      ...typography.caption,
      color: colors.mutedText,
      marginBottom: spacing.xs,
    },
    incidentTypeRow: {
      alignItems: "center",
      flexDirection: "row",
      marginBottom: spacing.sm,
    },
    incidentTypeIcon: {
      marginRight: spacing.sm,
    },
    incidentTypeText: {
      ...typography.subtitle,
      color: colors.text,
    },
    section: {
      marginBottom: spacing.lg,
    },
    sectionTitle: {
      ...typography.subtitle,
      color: colors.text,
      marginBottom: spacing.md,
    },
    card: {
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderRadius: 14,
      borderWidth: 1,
      elevation: 1,
      overflow: "hidden",
    },
    row: {
      borderBottomColor: colors.border,
      borderBottomWidth: 1,
      flexDirection: "row",
      justifyContent: "space-between",
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.md,
    },
    rowLast: {
      borderBottomWidth: 0,
    },
    rowLabel: {
      ...typography.body,
      color: colors.mutedText,
    },
    rowValue: {
      ...typography.body,
      color: colors.text,
      fontWeight: "700",
      marginLeft: spacing.md,
      textAlign: "right",
    },
    liveStatusRow: {
      alignItems: "center",
      borderBottomColor: colors.border,
      borderBottomWidth: 1,
      flexDirection: "row",
      justifyContent: "space-between",
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.md,
    },
    actionsGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: spacing.md,
    },
    actionHalf: {
      width: "48%",
    },
    notFound: {
      alignItems: "center",
      flex: 1,
      justifyContent: "center",
      padding: spacing.lg,
    },
    notFoundText: {
      ...typography.body,
      color: colors.mutedText,
      textAlign: "center",
    },
    readOnlyText: {
      ...typography.caption,
      color: colors.mutedText,
    },
  });
}
