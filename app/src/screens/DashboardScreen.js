import React, { useMemo } from "react";
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";

import ActionButton from "../components/ActionButton";
import AppHeader from "../components/AppHeader";
import BottomActionBar from "../components/BottomActionBar";
import IncidentCard from "../components/IncidentCard";
import StatCard from "../components/StatCard";
import { useAuth } from "../state/AuthContext";
import { useIncidents } from "../state/IncidentsContext";
import { useAppTheme } from "../theme/AppThemeContext";
import spacing from "../theme/spacing";
import typography from "../theme/typography";

export default function DashboardScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { currentUser } = useAuth();
  const { incidents, isLoadingIncidents, incidentsError } = useIncidents();
  const operatorName = String(currentUser?.name || "").trim() || "Operator";
  const greeting = getTimeGreeting();
  const kpiCounts = useMemo(() => {
    let active = 0;
    let critical = 0;
    let escalated = 0;
    let resolved = 0;

    incidents.forEach((incident) => {
      const statusKey = String(incident.status || "").toLowerCase().replace(/\s+/g, "_");
      const closed = statusKey === "resolved" || statusKey === "cancelled";

      if (!closed) active += 1;
      if (!closed && String(incident.severity || "").toLowerCase() === "critical") critical += 1;
      if (Number(incident.escalationLevel || 0) > 0) escalated += 1;
      if (statusKey === "resolved") resolved += 1;
    });

    return { active, critical, escalated, resolved };
  }, [incidents]);
  const kpis = useMemo(
    () => [
      { title: "Active Incidents", value: kpiCounts.active, accentColor: colors.primary },
      { title: "Critical Incidents", value: kpiCounts.critical, accentColor: colors.critical },
      { title: "Escalated Cases", value: kpiCounts.escalated, accentColor: colors.high },
      { title: "Resolved Incidents", value: kpiCounts.resolved, accentColor: colors.success },
    ],
    [kpiCounts, colors]
  );
  const recentIncidents = useMemo(() => (isLoadingIncidents ? [] : incidents.slice(0, 3)), [incidents, isLoadingIncidents]);
  const todayLabel = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    month: "short",
    day: "numeric",
  });

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {incidentsError ? <Text style={styles.errorText}>{incidentsError}</Text> : null}
          <AppHeader
            title={`${greeting}, ${operatorName}!`}
            titleStyle={styles.pageHeaderTitle}
            subtitle={todayLabel}
          />
          <View style={styles.liveRow}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>Live Monitoring</Text>
          </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Overview</Text>
          <View style={styles.kpiGrid}>
            {kpis.map((item) => (
              <StatCard
                key={item.title}
                title={item.title}
                value={item.value}
                accentColor={item.accentColor}
                style={styles.statCard}
              />
            ))}
          </View>
        </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Recent Incidents</Text>
            <View style={styles.incidents}>
              {recentIncidents.map((incident) => (
                <IncidentCard key={incident.id || incident._id} incident={incident} />
              ))}
              {isLoadingIncidents ? (
                <Text style={styles.mutedInfo}>Loading incidents...</Text>
              ) : incidents.length === 0 ? (
                <Text style={styles.mutedInfo}>No incidents available.</Text>
              ) : null}
            </View>
          </View>

        </ScrollView>
        <BottomActionBar>
          <ActionButton
            label="Log Incident"
            variant="log incident"
            style={styles.actionFull}
            onPress={() => router.push({ pathname: "/incident/create", params: { mode: "log" } })}
          />
        </BottomActionBar>
      </View>
    </SafeAreaView>
  );
}

function getTimeGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good Morning";
  if (hour < 18) return "Good Afternoon";
  return "Good Evening";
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
    liveRow: {
      alignItems: "center",
      flexDirection: "row",
      gap: spacing.sm,
      marginBottom: spacing.lg,
    },
    liveDot: {
      backgroundColor: colors.success,
      borderRadius: 5,
      height: 10,
      width: 10,
    },
    liveText: {
      ...typography.caption,
      color: colors.success,
      fontWeight: "700",
      letterSpacing: 0.3,
    },
    section: {
      marginBottom: spacing.xl,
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
    kpiGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: spacing.md,
    },
    statCard: {
      width: "48%",
    },
    actionFull: {
      width: "100%",
    },
    incidents: {
      gap: spacing.md,
    },
    mutedInfo: {
      ...typography.caption,
      color: colors.mutedText,
    },
    errorText: {
      ...typography.caption,
      color: colors.critical,
      marginBottom: spacing.sm,
    },
  });
}
