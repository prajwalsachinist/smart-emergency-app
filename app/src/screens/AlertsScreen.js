import React, { useCallback, useEffect, useMemo, useState } from "react";
import { FlatList, Platform, Pressable, SafeAreaView, StyleSheet, Text, View } from "react-native";

import AppHeader from "../components/AppHeader";
import { getNotifications } from "../services/api";
import { connectSocket } from "../services/socket";
import { useAuth } from "../state/AuthContext";
import { useIncidents } from "../state/IncidentsContext";
import { useAppTheme } from "../theme/AppThemeContext";
import spacing from "../theme/spacing";
import typography from "../theme/typography";

const inMemoryReadStore = {};

export default function AlertsScreen() {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { currentUser } = useAuth();
  const { incidents } = useIncidents();
  const role = currentUser?.role === "operator" ? "operator" : currentUser?.role === "responder" ? "responder" : "all";
  const unitId = currentUser?.unitId || null;
  const readStoreKey = `alerts.read.${role}`;

  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [readIds, setReadIds] = useState([]);
  const readIdSet = useMemo(() => new Set(readIds), [readIds]);
  const responderIncidentIds = useMemo(() => {
    if (role !== "responder") return new Set();
    return new Set(
      incidents
        .filter((incident) => String(incident.assignedUnit || "").toUpperCase() === String(unitId || "").toUpperCase())
        .map((incident) => String(incident.incidentId || incident.id || ""))
        .filter(Boolean)
    );
  }, [incidents, role, unitId]);

  const loadAlerts = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getNotifications(role, 100, role === "responder" ? unitId : null);
      let normalized = Array.isArray(data) ? data.map(normalizeNotification) : [];
      if (role === "responder") {
        normalized = normalized.filter((item) => item.incidentId && responderIncidentIds.has(String(item.incidentId)));
      }
      setAlerts(normalized);
    } catch (loadError) {
      setError(loadError?.message || "Failed to load alerts");
      setAlerts([]);
    } finally {
      setLoading(false);
    }
  }, [role, unitId, responderIncidentIds]);

  useEffect(() => {
    setReadIds(getPersistedReadIds(readStoreKey));
  }, [readStoreKey]);

  useEffect(() => {
    loadAlerts();
  }, [loadAlerts]);

  useEffect(() => {
    const socket = connectSocket();
    const refresh = () => {
      loadAlerts();
    };

    socket.on("notificationCreated", refresh);
    socket.on("incidentUpdated", refresh);
    socket.on("incidentEscalated", refresh);
    socket.on("incidentResolved", refresh);

    return () => {
      socket.off("notificationCreated", refresh);
      socket.off("incidentUpdated", refresh);
      socket.off("incidentEscalated", refresh);
      socket.off("incidentResolved", refresh);
    };
  }, [loadAlerts]);

  useEffect(() => {
    const serverReadIds = alerts.filter((alert) => alert.acknowledged).map((alert) => alert.id);
    if (serverReadIds.length === 0) {
      return;
    }
    setReadIds((prev) => {
      const merged = Array.from(new Set([...prev, ...serverReadIds]));
      if (merged.length === prev.length) {
        return prev;
      }
      setPersistedReadIds(readStoreKey, merged);
      return merged;
    });
  }, [alerts, readStoreKey]);

  const isRead = useCallback((alert) => alert.acknowledged || readIdSet.has(alert.id), [readIdSet]);
  const unreadCount = useMemo(() => alerts.filter((alert) => !isRead(alert)).length, [alerts, isRead]);

  const markRead = useCallback((alertId) => {
    setReadIds((prev) => {
      if (prev.includes(alertId)) {
        return prev;
      }
      const next = [...prev, alertId];
      setPersistedReadIds(readStoreKey, next);
      return next;
    });
  }, [readStoreKey]);
  const keyExtractor = useCallback((item) => item.id, []);
  const renderItem = useCallback(
    ({ item }) => (
      <AlertItem
        alert={item}
        colors={colors}
        isRead={isRead(item)}
        onPress={() => markRead(item.id)}
        styles={styles}
      />
    ),
    [colors, isRead, markRead, styles]
  );
  const separator = useCallback(() => <View style={styles.separator} />, [styles]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <FlatList
        contentContainerStyle={styles.content}
        data={alerts}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        showsVerticalScrollIndicator={false}
        refreshing={loading}
        onRefresh={loadAlerts}
        ListHeaderComponent={
          <AppHeader
            title="Alerts"
            subtitle="Live system notifications"
            badgeText={`${unreadCount} unread`}
          />
        }
        ItemSeparatorComponent={separator}
        ListEmptyComponent={
          <Text style={styles.emptyText}>{loading ? "Loading alerts..." : error || "No alerts available."}</Text>
        }
      />
    </SafeAreaView>
  );
}

function AlertItem({ alert, colors, isRead, onPress, styles }) {
  return (
    <Pressable onPress={onPress} style={styles.alertCard}>
      <View style={styles.row}>
        <View style={[styles.severityDot, { backgroundColor: severityColor(alert.severity, colors) }]} />
        <View style={styles.messageWrap}>
          <Text style={styles.message}>{alert.message}</Text>
          <Text style={styles.time}>{alert.time}</Text>
        </View>
        {!isRead ? <View style={styles.unreadDot} /> : null}
      </View>
    </Pressable>
  );
}

function normalizeNotification(notification) {
  const id = notification?._id || notification?.id || `${Date.now()}-${Math.random()}`;
  const message = notification?.message || notification?.title || "Alert update";
  const createdAt = notification?.createdAt;
  const acknowledged = Boolean(notification?.acknowledged || notification?.read || notification?.isRead);
  const incidentId = notification?.incidentId ? String(notification.incidentId) : null;

  return {
    id: String(id),
    message: String(message),
    time: formatTime(createdAt),
    severity: inferSeverity(message),
    acknowledged,
    incidentId,
  };
}

function getPersistedReadIds(key) {
  try {
    if (Platform.OS === "web" && typeof globalThis.localStorage !== "undefined") {
      const raw = globalThis.localStorage.getItem(key);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.map(String) : [];
    }
    return Array.isArray(inMemoryReadStore[key]) ? inMemoryReadStore[key] : [];
  } catch {
    return [];
  }
}

function setPersistedReadIds(key, ids) {
  const normalized = Array.from(new Set((Array.isArray(ids) ? ids : []).map(String)));
  inMemoryReadStore[key] = normalized;
  try {
    if (Platform.OS === "web" && typeof globalThis.localStorage !== "undefined") {
      globalThis.localStorage.setItem(key, JSON.stringify(normalized));
    }
  } catch {
    // Ignore persistence failures and keep in-memory state.
  }
}

function formatTime(value) {
  if (!value) return "Now";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Now";
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function inferSeverity(message = "") {
  const key = String(message).toLowerCase();
  if (key.includes("critical")) return "critical";
  if (key.includes("escalat")) return "high";
  if (key.includes("security")) return "medium";
  if (key.includes("resolved") || key.includes("withdrawn") || key.includes("cancelled")) return "low";
  return "medium";
}

function severityColor(severity, colors) {
  const key = String(severity).toLowerCase();
  if (key === "critical") return colors.critical;
  if (key === "high") return colors.high;
  if (key === "medium") return colors.medium;
  return colors.low;
}

function createStyles(colors) {
  return StyleSheet.create({
    safeArea: {
      backgroundColor: colors.background,
      flex: 1,
    },
    content: {
      flexGrow: 1,
      padding: spacing.lg,
      paddingBottom: spacing.xl,
    },
    alertCard: {
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderRadius: 14,
      borderWidth: 1,
      elevation: 1,
      padding: spacing.md,
    },
    row: {
      alignItems: "flex-start",
      flexDirection: "row",
    },
    severityDot: {
      borderRadius: 6,
      height: 12,
      marginTop: spacing.xs,
      width: 12,
    },
    messageWrap: {
      flex: 1,
      marginLeft: spacing.md,
      marginRight: spacing.sm,
    },
    message: {
      ...typography.body,
      color: colors.text,
      fontWeight: "600",
    },
    time: {
      ...typography.caption,
      color: colors.mutedText,
      marginTop: spacing.xs,
    },
    unreadDot: {
      backgroundColor: colors.primary,
      borderRadius: 5,
      height: 10,
      marginTop: spacing.xs,
      width: 10,
    },
    separator: {
      height: spacing.sm,
    },
    emptyText: {
      ...typography.body,
      color: colors.mutedText,
      marginTop: spacing.md,
    },
  });
}
