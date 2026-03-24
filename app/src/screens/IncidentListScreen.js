import React, { useMemo, useState } from "react";
import { FlatList, Pressable, SafeAreaView, StyleSheet, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";

import ActionButton from "../components/ActionButton";
import AppHeader from "../components/AppHeader";
import BottomActionBar from "../components/BottomActionBar";
import IncidentCard from "../components/IncidentCard";
import { useAuth } from "../state/AuthContext";
import { useIncidents } from "../state/IncidentsContext";
import { useAppTheme } from "../theme/AppThemeContext";
import spacing from "../theme/spacing";
import typography from "../theme/typography";

const SEVERITY_FILTERS = ["all", "low", "medium", "high", "critical"];

function normalizeValue(value) {
  return String(value || "").trim().toLowerCase();
}

function toLabel(value) {
  return String(value || "")
    .split(" ")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export default function IncidentListScreen({
  title = "Incidents",
  subtitle = "Monitor and inspect all logged incidents",
  scope = "all",
}) {
  const router = useRouter();
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { currentUser } = useAuth();
  const { incidents, isLoadingIncidents, incidentsError, refreshIncidents } = useIncidents();
  const [searchText, setSearchText] = useState("");
  const [selectedTypeFilter, setSelectedTypeFilter] = useState("all");
  const [selectedSeverityFilter, setSelectedSeverityFilter] = useState("all");
  const canCreateIncident = currentUser?.role === "operator";
  const incidentTypeFilters = useMemo(() => {
    const uniqueTypes = [];
    incidents.forEach((incident) => {
      const type = normalizeValue(incident.type);
      if (type && !uniqueTypes.includes(type)) {
        uniqueTypes.push(type);
      }
    });
    return ["all", ...uniqueTypes];
  }, [incidents]);

  const filteredIncidents = useMemo(() => {
    let list = [...incidents];
    const normalizedScope = String(scope || "").toLowerCase();

    if (normalizedScope === "mine") {
      const unitId = String(currentUser?.unitId || "").toUpperCase();
      list = list.filter((incident) => {
        const status = String(incident.status || "").toLowerCase();
        const isClosed = status === "resolved" || status === "cancelled";
        const assignedUnit = String(incident.assignedUnit || "").toUpperCase();
        return !isClosed && assignedUnit === unitId;
      });
    }

    if (selectedTypeFilter !== "all") {
      list = list.filter((incident) => normalizeValue(incident.type) === selectedTypeFilter);
    }

    if (selectedSeverityFilter !== "all") {
      list = list.filter((incident) => normalizeValue(incident.severity) === selectedSeverityFilter);
    }

    const query = searchText.trim().toLowerCase();
    if (!query) {
      return list;
    }

    return list.filter((incident) =>
      [incident.type, incident.locationName, incident.id, incident.assignedUnit]
        .join(" ")
        .toLowerCase()
        .includes(query)
    );
  }, [incidents, searchText, selectedTypeFilter, selectedSeverityFilter, scope, currentUser?.unitId]);

  const openIncident = (id) => {
    router.push({
      pathname: "/incident/[id]",
      params: { id },
    });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <FlatList
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.content}
          data={filteredIncidents}
          onRefresh={refreshIncidents}
          keyExtractor={(item) => item.id}
          refreshing={isLoadingIncidents}
          ListHeaderComponent={
            <View>
              <AppHeader
                title={title}
                subtitle={subtitle}
              />
              {incidentsError ? <Text style={styles.errorText}>{incidentsError}</Text> : null}

              <TextInput
                placeholder="Search incidents, units, location..."
                placeholderTextColor={colors.mutedText}
                style={styles.searchInput}
                value={searchText}
                onChangeText={setSearchText}
              />

              <Text style={styles.filterSectionTitle}>Incident Type</Text>
              <View style={styles.filters}>
                {incidentTypeFilters.map((typeValue) => {
                  const selected = typeValue === selectedTypeFilter;
                  return (
                    <Pressable
                      key={typeValue}
                      onPress={() => setSelectedTypeFilter(typeValue)}
                      style={[styles.filterChip, selected && styles.filterChipSelected]}>
                      <Text style={[styles.filterText, selected && styles.filterTextSelected]}>
                        {typeValue === "all" ? "All" : toLabel(typeValue)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={styles.filterSectionTitle}>Severity</Text>
              <View style={styles.filters}>
                {SEVERITY_FILTERS.map((severityValue) => {
                  const selected = severityValue === selectedSeverityFilter;
                  return (
                    <Pressable
                      key={severityValue}
                      onPress={() => setSelectedSeverityFilter(severityValue)}
                      style={[styles.filterChip, selected && styles.filterChipSelected]}>
                      <Text style={[styles.filterText, selected && styles.filterTextSelected]}>
                        {severityValue === "all" ? "All" : toLabel(severityValue)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={styles.resultsText}>
                Showing {filteredIncidents.length} incident{filteredIncidents.length === 1 ? "" : "s"}
              </Text>
            </View>
          }
          ListEmptyComponent={
            <Text style={styles.emptyText}>
              {isLoadingIncidents ? "Loading incidents..." : "No incidents found for this filter."}
            </Text>
          }
          renderItem={({ item }) => <IncidentCard incident={item} onPress={() => openIncident(item.id)} />}
          showsVerticalScrollIndicator={false}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
        />

        {canCreateIncident ? (
          <BottomActionBar>
            <ActionButton
              label="Log Incident"
              variant="log incident"
              onPress={() => router.push({ pathname: "/incident/create", params: { mode: "log" } })}
            />
          </BottomActionBar>
        ) : null}
      </View>
    </SafeAreaView>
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
    searchInput: {
      ...typography.body,
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderRadius: 12,
      borderWidth: 1,
      color: colors.text,
      marginBottom: spacing.md,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.md,
    },
    filters: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: spacing.sm,
      marginBottom: spacing.md,
    },
    filterSectionTitle: {
      ...typography.caption,
      color: colors.mutedText,
      fontWeight: "700",
      letterSpacing: 0.2,
      marginBottom: spacing.sm,
    },
    filterChip: {
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderRadius: 999,
      borderWidth: 1,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
    },
    filterChipSelected: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    filterText: {
      ...typography.caption,
      color: colors.text,
      fontWeight: "600",
    },
    filterTextSelected: {
      color: "#FFFFFF",
    },
    separator: {
      height: spacing.md,
    },
    resultsText: {
      ...typography.caption,
      color: colors.mutedText,
      marginBottom: spacing.md,
    },
    emptyText: {
      ...typography.body,
      color: colors.mutedText,
      marginTop: spacing.sm,
    },
    errorText: {
      ...typography.caption,
      color: colors.critical,
      marginBottom: spacing.sm,
    },
  });
}
