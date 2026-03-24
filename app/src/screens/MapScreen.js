import React, { useMemo, useState } from "react";
import { Image, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";

import AppHeader from "../components/AppHeader";
import { useAuth } from "../state/AuthContext";
import { useIncidents } from "../state/IncidentsContext";
import { useAppTheme } from "../theme/AppThemeContext";
import spacing from "../theme/spacing";
import typography from "../theme/typography";

function toLabel(value = "") {
  return String(value)
    .split(" ")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function severityColor(severity = "", colors) {
  const key = String(severity).toLowerCase();
  if (key === "critical") return colors.critical;
  if (key === "high") return colors.high;
  if (key === "medium") return colors.medium;
  return colors.low;
}

function incidentVisual(type = "") {
  const key = String(type || "").toLowerCase();
  if (key.includes("fire")) {
    return { icon: "fire-truck", tint: "#C2410C", tintSoft: "#FFEDD5" };
  }
  if (key.includes("medical")) {
    return { icon: "ambulance", tint: "#15803D", tintSoft: "#DCFCE7" };
  }
  if (key.includes("security")) {
    return { icon: "shield-account", tint: "#4338CA", tintSoft: "#E0E7FF" };
  }
  return { icon: "map-marker-alert-outline", tint: "#0E7490", tintSoft: "#CFFAFE" };
}

function severityPill(severity = "") {
  const key = String(severity || "").toLowerCase();
  if (key === "critical") return { bg: "#FEE2E2", text: "#B91C1C" };
  if (key === "high") return { bg: "#FFEDD5", text: "#C2410C" };
  if (key === "medium") return { bg: "#FEF9C3", text: "#A16207" };
  return { bg: "#DCFCE7", text: "#166534" };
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

function isTeamOrSelfIncident(incident, unitId, unitType) {
  const status = String(incident?.status || "").toLowerCase();
  if (status === "resolved" || status === "cancelled") return false;

  const assigned = String(incident?.assignedUnit || "").toUpperCase();
  const me = String(unitId || "").toUpperCase();
  if (assigned && assigned === me) return true;

  if (unitType === "fire" && assigned.startsWith("FIRE-")) return true;
  if (unitType === "medical" && assigned.startsWith("AMB-")) return true;
  if (unitType === "security" && assigned.startsWith("SEC-")) return true;
  if (unitType === "maintenance" && assigned.startsWith("MNT-")) return true;

  return matchesUnitType(incident?.type, unitType);
}

export default function MapScreenFallback({ scope = "all" }) {
  const { colors, isDark } = useAppTheme();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);
  const { currentUser } = useAuth();
  const rawApiKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY || "";
  const googleMapsApiKey = String(rawApiKey).replace(/^['"]|['"]$/g, "").trim();
  const [imageFailed, setImageFailed] = useState(false);
  const [selectedTypeFilter, setSelectedTypeFilter] = useState("all");
  const [selectedSeverityFilter, setSelectedSeverityFilter] = useState("all");
  const { incidents } = useIncidents();
  const unitId = currentUser?.unitId || "";
  const unitType = getResponderUnitType(unitId);
  const scopedIncidents = useMemo(() => {
    if (String(scope || "").toLowerCase() !== "team") return incidents;
    return incidents.filter((incident) => isTeamOrSelfIncident(incident, unitId, unitType));
  }, [incidents, scope, unitId, unitType]);
  const markers = useMemo(
    () =>
      scopedIncidents
        .filter((incident) => incident?.location && typeof incident.location.lat === "number" && typeof incident.location.lng === "number")
        .map((incident) => ({
          id: incident.id,
          type: incident.type,
          severity: incident.severity,
          status: incident.status,
          locationName: incident.locationName,
          lat: incident.location.lat,
          lng: incident.location.lng,
        })),
    [scopedIncidents]
  );
  const severityFilters = ["all", "critical", "high", "medium", "low"];
  const typeFilters = useMemo(() => {
    const unique = [];
    markers.forEach((item) => {
      const key = String(item.type || "").toLowerCase().trim();
      if (key && !unique.includes(key)) unique.push(key);
    });
    return ["all", ...unique];
  }, [markers]);
  const filteredMarkers = useMemo(
    () =>
      markers.filter((item) => {
        const typeKey = String(item.type || "").toLowerCase().trim();
        const severityKey = String(item.severity || "").toLowerCase().trim();
        const typeMatches = selectedTypeFilter === "all" || typeKey === selectedTypeFilter;
        const severityMatches = selectedSeverityFilter === "all" || severityKey === selectedSeverityFilter;
        return typeMatches && severityMatches;
      }),
    [markers, selectedSeverityFilter, selectedTypeFilter]
  );
  const mapImageUrl = useMemo(() => {
    if (!googleMapsApiKey) return null;

    const markerParams = filteredMarkers
      .slice(0, 10)
      .map((marker) => `markers=color:red%7C${marker.lat},${marker.lng}`)
      .join("&");

    const base = "https://maps.googleapis.com/maps/api/staticmap?size=1200x700&scale=2&maptype=roadmap&center=12.9716,77.5946&zoom=12";
    return markerParams ? `${base}&${markerParams}&key=${googleMapsApiKey}` : `${base}&key=${googleMapsApiKey}`;
  }, [filteredMarkers, googleMapsApiKey]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer} showsVerticalScrollIndicator={false}>
        <AppHeader
          title="Live Map"
          subtitle="Google fallback map view"
          badgeText={`${filteredMarkers.length}/${markers.length} pins`}
        />
        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>Incident Markers</Text>
          <Text style={styles.filterLabel}>Type</Text>
          <View style={styles.filterRow}>
            {typeFilters.map((typeValue) => {
              const selected = selectedTypeFilter === typeValue;
              return (
                <Pressable
                  key={typeValue}
                  onPress={() => setSelectedTypeFilter(typeValue)}
                  style={[styles.filterChip, selected && styles.filterChipSelected]}>
                  <Text style={[styles.filterChipText, selected && styles.filterChipTextSelected]}>
                    {typeValue === "all" ? "All" : toLabel(typeValue)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={styles.filterLabel}>Severity</Text>
          <View style={styles.filterRow}>
            {severityFilters.map((severityValue) => {
              const selected = selectedSeverityFilter === severityValue;
              return (
                <Pressable
                  key={severityValue}
                  onPress={() => setSelectedSeverityFilter(severityValue)}
                  style={[styles.filterChip, selected && styles.filterChipSelected]}>
                  <Text style={[styles.filterChipText, selected && styles.filterChipTextSelected]}>
                    {severityValue === "all" ? "All" : toLabel(severityValue)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {!googleMapsApiKey ? (
            <Text style={styles.summaryText}>
              Set `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` to show Google map image.
            </Text>
          ) : null}
          {mapImageUrl ? (
            <Image
              source={{ uri: mapImageUrl }}
              style={styles.mapImage}
              resizeMode="cover"
              onError={() => setImageFailed(true)}
              onLoad={() => setImageFailed(false)}
            />
          ) : null}
          {imageFailed ? (
            <Text style={styles.errorText}>
              Failed to load map image. Check API key, billing, and Maps Static API.
            </Text>
          ) : null}
          <Text style={styles.summaryText}>Showing {filteredMarkers.length} mappable incident(s)</Text>
          {filteredMarkers.length > 0 ? (
            <View style={styles.listWrap}>
              <Text style={styles.listTitle}>Filtered Incidents</Text>
              {filteredMarkers.slice(0, 8).map((item) => {
                const visual = incidentVisual(item.type);
                const severityVisual = severityPill(item.severity);
                return (
                  <View key={item.id} style={styles.listItem}>
                    <View style={styles.listContent}>
                      <View style={styles.titleRow}>
                        <View style={[styles.inlineIconWrap, { backgroundColor: visual.tintSoft }]}>
                          <MaterialCommunityIcons name={visual.icon} size={14} color={visual.tint} />
                        </View>
                        <Text style={styles.listItemTitle}>{toLabel(item.type)}</Text>
                      </View>
                      <View style={styles.badgeRow}>
                        <View style={[styles.badge, { backgroundColor: severityVisual.bg }]}>
                          <Text style={[styles.badgeText, { color: severityVisual.text }]}>{toLabel(item.severity)}</Text>
                        </View>
                        <View style={styles.badgeNeutral}>
                          <Text style={styles.badgeNeutralText}>{toLabel(item.status)}</Text>
                        </View>
                      </View>
                      <Text style={styles.listItemMeta}>{item.locationName}</Text>
                    </View>
                    <View style={[styles.listDot, { backgroundColor: severityColor(item.severity, colors) }]} />
                  </View>
                );
              })}
            </View>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function createStyles(colors, isDark) {
  return StyleSheet.create({
    safeArea: {
      backgroundColor: colors.background,
      flex: 1,
    },
    container: {
      flex: 1,
    },
    contentContainer: {
      padding: spacing.lg,
      paddingBottom: spacing.xl,
    },
    summaryCard: {
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderRadius: 16,
      borderWidth: 1,
      padding: spacing.lg,
    },
    summaryTitle: {
      ...typography.subtitle,
      color: colors.text,
      marginBottom: spacing.sm,
    },
    filterLabel: {
      ...typography.caption,
      color: colors.mutedText,
      fontWeight: "700",
      marginBottom: spacing.xs,
    },
    filterRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: spacing.sm,
      marginBottom: spacing.sm,
    },
    filterChip: {
      backgroundColor: colors.background,
      borderColor: colors.border,
      borderRadius: 999,
      borderWidth: 1,
      paddingHorizontal: spacing.sm,
      paddingVertical: 6,
    },
    filterChipSelected: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    filterChipText: {
      ...typography.caption,
      color: colors.text,
      fontWeight: "700",
    },
    filterChipTextSelected: {
      color: "#FFFFFF",
    },
    summaryText: {
      ...typography.body,
      color: colors.mutedText,
      marginTop: spacing.xs,
    },
    errorText: {
      ...typography.caption,
      color: colors.critical,
      marginTop: spacing.sm,
    },
    mapImage: {
      borderRadius: 12,
      height: 240,
      marginTop: spacing.md,
      width: "100%",
    },
    listWrap: {
      marginTop: spacing.md,
    },
    listTitle: {
      ...typography.subtitle,
      color: colors.text,
      marginBottom: spacing.sm,
    },
    listItem: {
      alignItems: "center",
      backgroundColor: isDark ? colors.tertiary : "#F8FBFF",
      borderColor: colors.border,
      borderRadius: 14,
      borderWidth: 1,
      flexDirection: "row",
      gap: spacing.sm,
      marginBottom: spacing.sm,
      padding: spacing.md,
    },
    listContent: {
      flex: 1,
    },
    titleRow: {
      alignItems: "center",
      flexDirection: "row",
      gap: spacing.xs,
      marginBottom: 4,
    },
    inlineIconWrap: {
      alignItems: "center",
      borderRadius: 999,
      height: 20,
      justifyContent: "center",
      width: 20,
    },
    listItemTitle: {
      ...typography.body,
      color: colors.text,
      fontWeight: "700",
    },
    badgeRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: spacing.xs,
      marginBottom: 4,
    },
    badge: {
      borderRadius: 999,
      paddingHorizontal: spacing.sm,
      paddingVertical: 4,
    },
    badgeText: {
      ...typography.caption,
      fontWeight: "700",
    },
    badgeNeutral: {
      backgroundColor: colors.tertiary,
      borderRadius: 999,
      paddingHorizontal: spacing.sm,
      paddingVertical: 4,
    },
    badgeNeutralText: {
      ...typography.caption,
      color: colors.mutedText,
      fontWeight: "700",
    },
    listItemMeta: {
      ...typography.caption,
      color: colors.mutedText,
    },
    listDot: {
      borderRadius: 5,
      height: 10,
      width: 10,
    },
  });
}
