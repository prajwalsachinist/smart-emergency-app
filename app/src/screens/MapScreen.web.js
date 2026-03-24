import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";

import AppHeader from "../components/AppHeader";
import { loadGoogleMaps } from "../services/googleMapsWeb";
import { useAuth } from "../state/AuthContext";
import { useIncidents } from "../state/IncidentsContext";
import { useAppTheme } from "../theme/AppThemeContext";
import spacing from "../theme/spacing";
import typography from "../theme/typography";

function severityColor(severity = "") {
  const key = String(severity || "").toLowerCase();
  if (key === "critical") return "#DC2626";
  if (key === "high") return "#EA580C";
  if (key === "medium") return "#CA8A04";
  return "#16A34A";
}

function incidentIcon(type = "") {
  const key = String(type || "").toLowerCase();
  if (key.includes("fire")) return "F";
  if (key.includes("medical")) return "M";
  if (key.includes("security")) return "S";
  if (key.includes("water")) return "W";
  if (key.includes("power")) return "P";
  return "!";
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

function toLabel(value = "") {
  return String(value)
    .split(" ")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function tooltipSeverityTone(severity = "") {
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

function buildInfoWindowContent(item) {
  const title = escapeHtml(toLabel(item.type));
  const severity = escapeHtml(toLabel(item.severity || "unknown"));
  const status = escapeHtml(toLabel(item.status || "active"));
  const location = escapeHtml(item.locationName || "Unknown location");
  const severityTone = tooltipSeverityTone(item.severity);

  return `
    <div style="font-family:Montserrat,sans-serif;padding:10px 10px 8px;border-radius:12px;background:#FFFFFF;box-shadow:0 8px 24px rgba(15,23,42,0.12);">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">
        <div style="font-size:14px;font-weight:700;color:#0F172A;line-height:1.3;">${title}</div>
        <span style="display:inline-block;width:10px;height:10px;border-radius:999px;background:${severityColor(item.severity)};"></span>
      </div>
      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:8px;">
        <span style="font-size:11px;font-weight:700;padding:4px 10px;border-radius:999px;background:${severityTone.bg};color:${severityTone.text};">${severity}</span>
        <span style="font-size:11px;font-weight:700;padding:4px 10px;border-radius:999px;background:#E2E8F0;color:#334155;">${status}</span>
      </div>
      <div style="font-size:12px;line-height:1.45;color:#475569;">${location}</div>
    </div>
  `;
}

function buildPinIcon(maps, item, selected = false) {
  return {
    path: "M 0 0 C -3 -16 -11 -18 -11 -28 A 11 11 0 1 1 11 -28 C 11 -18 3 -16 0 0 Z",
    fillColor: severityColor(item.severity),
    fillOpacity: 1,
    strokeWeight: 0,
    scale: selected ? 1.6 : 1.2,
    anchor: new maps.Point(0, 0),
    labelOrigin: new maps.Point(0, -28),
  };
}

export default function MapScreenWeb({ scope = "all" }) {
  const { colors, isDark } = useAppTheme();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);
  const { currentUser } = useAuth();
  const rawApiKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY || "";
  const googleMapsApiKey = String(rawApiKey).replace(/^['\"]|['\"]$/g, "").trim();
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef([]);
  const [selectedMarkerId, setSelectedMarkerId] = useState(null);
  const [isLoadingMap, setIsLoadingMap] = useState(true);
  const [mapError, setMapError] = useState(null);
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
        .filter(
          (incident) =>
            incident?.location &&
            typeof incident.location.lat === "number" &&
            typeof incident.location.lng === "number"
        )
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
      if (key && !unique.includes(key)) {
        unique.push(key);
      }
    });
    return ["all", ...unique];
  }, [markers]);

  const filteredMarkers = useMemo(() => {
    return markers.filter((item) => {
      const typeKey = String(item.type || "").toLowerCase().trim();
      const severityKey = String(item.severity || "").toLowerCase().trim();
      const typeMatches = selectedTypeFilter === "all" || typeKey === selectedTypeFilter;
      const severityMatches = selectedSeverityFilter === "all" || severityKey === selectedSeverityFilter;
      return typeMatches && severityMatches;
    });
  }, [markers, selectedTypeFilter, selectedSeverityFilter]);
  useEffect(() => {
    if (!selectedMarkerId) return;
    const stillExists = filteredMarkers.some((item) => item.id === selectedMarkerId);
    if (!stillExists) {
      setSelectedMarkerId(null);
    }
  }, [filteredMarkers, selectedMarkerId]);

  useFocusEffect(
    useCallback(() => {
      return () => {
        setSelectedMarkerId(null);
      };
    }, [])
  );

  useEffect(() => {
    let cancelled = false;

    async function initMap() {
      if (!googleMapsApiKey) {
        setMapError("Set EXPO_PUBLIC_GOOGLE_MAPS_API_KEY to load map.");
        setIsLoadingMap(false);
        return;
      }

      try {
        setIsLoadingMap(true);
        setMapError(null);

        const maps = await loadGoogleMaps(googleMapsApiKey);
        if (cancelled || !mapContainerRef.current) return;

        if (!mapRef.current) {
          mapRef.current = new maps.Map(mapContainerRef.current, {
            center: { lat: 12.9716, lng: 77.5946 },
            zoom: 12,
            mapTypeControl: false,
            streetViewControl: false,
            fullscreenControl: false,
          });
        }

        markersRef.current.forEach((entry) => entry.marker.setMap(null));
        markersRef.current = [];

        const bounds = new maps.LatLngBounds();

        filteredMarkers.forEach((item) => {
          const marker = new maps.Marker({
            position: { lat: item.lat, lng: item.lng },
            map: mapRef.current,
            title: `${item.type} • ${item.severity} • ${item.status}`,
            icon: buildPinIcon(maps, item, false),
            label: {
              text: incidentIcon(item.type),
              color: "#FFFFFF",
              fontSize: "15px",
              fontWeight: "700",
            },
          });

          const infoWindow = new maps.InfoWindow({ content: buildInfoWindowContent(item) });
          marker.addListener("click", () => {
            setSelectedMarkerId((prev) => (prev === item.id ? null : item.id));
          });

          markersRef.current.push({
            id: item.id,
            marker,
            infoWindow,
            data: item,
          });
          bounds.extend(marker.getPosition());
        });

        if (filteredMarkers.length > 0) {
          mapRef.current.fitBounds(bounds, 60);
        }
      } catch (error) {
        if (!cancelled) {
          setMapError(error?.message || "Failed to load Google Maps JavaScript API");
        }
      } finally {
        if (!cancelled) {
          setIsLoadingMap(false);
        }
      }
    }

    initMap();

    return () => {
      cancelled = true;
    };
  }, [filteredMarkers, googleMapsApiKey]);

  useEffect(() => {
    if (!window.google?.maps || !mapRef.current) return;
    const maps = window.google.maps;

    markersRef.current.forEach((entry) => {
      entry.infoWindow.close();
    });

    markersRef.current.forEach((entry) => {
      entry.marker.setIcon(buildPinIcon(maps, entry.data, entry.id === selectedMarkerId));
    });

    const selected = markersRef.current.find((entry) => entry.id === selectedMarkerId);
    if (selected) {
      mapRef.current.panTo({ lat: selected.data.lat, lng: selected.data.lng });
      selected.infoWindow.open({ anchor: selected.marker, map: mapRef.current });
    }
  }, [selectedMarkerId]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <AppHeader
          title="Live Map"
          subtitle="Incident markers and field visibility"
          badgeText={`${filteredMarkers.length}/${markers.length} pins`}
        />
        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>Incident Pins</Text>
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
          <View ref={mapContainerRef} style={styles.webMap} />
          {isLoadingMap ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator size="small" color={colors.primary} />
              <Text style={styles.summaryText}>Loading map...</Text>
            </View>
          ) : null}
          {mapError ? <Text style={styles.errorText}>{mapError}</Text> : null}
          <View style={styles.legendRow}>
            <LegendItem label="Critical" color={colors.critical} styles={styles} />
            <LegendItem label="High" color={colors.high} styles={styles} />
            <LegendItem label="Medium" color={colors.medium} styles={styles} />
            <LegendItem label="Low" color={colors.low} styles={styles} />
          </View>
          <Text style={styles.summaryText}>Showing {filteredMarkers.length} incident pin(s)</Text>
          {filteredMarkers.length > 0 ? (
            <View style={styles.listWrap}>
              <Text style={styles.listTitle}>Incidents</Text>
              {filteredMarkers.map((item) => {
                const selected = selectedMarkerId === item.id;
                const visual = incidentVisual(item.type);
                const severityVisual = severityPill(item.severity);
                return (
                  <Pressable
                    key={item.id}
                    style={[styles.listItem, selected && styles.listItemSelected]}
                    onPress={() => setSelectedMarkerId((prev) => (prev === item.id ? null : item.id))}>
                    <View style={styles.listContent}>
                      <View style={styles.titleRow}>
                        <View style={[styles.inlineIconWrap, { backgroundColor: visual.tintSoft }]}>
                          <MaterialCommunityIcons name={visual.icon} size={14} color={visual.tint} />
                        </View>
                        <Text style={[styles.listItemTitle, selected && styles.listItemTitleSelected]}>
                          {toLabel(item.type)}
                        </Text>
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
                    <MaterialCommunityIcons
                      name={selected ? "map-marker-check" : "map-marker-outline"}
                      size={18}
                      color={selected ? colors.primary : colors.mutedText}
                    />
                  </Pressable>
                );
              })}
            </View>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function LegendItem({ label, color, styles }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <Text style={styles.legendText}>{label}</Text>
    </View>
  );
}

function createStyles(colors, isDark) {
  return StyleSheet.create({
    safeArea: {
      backgroundColor: colors.background,
      flex: 1,
    },
    container: {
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
    webMap: {
      borderRadius: 12,
      height: 360,
      marginTop: spacing.md,
      overflow: "hidden",
      width: "100%",
    },
    legendRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: spacing.md,
      marginTop: spacing.sm,
    },
    legendItem: {
      alignItems: "center",
      flexDirection: "row",
      gap: spacing.xs,
    },
    legendDot: {
      borderRadius: 4,
      height: 8,
      width: 8,
    },
    legendText: {
      ...typography.caption,
      color: colors.mutedText,
      fontWeight: "700",
    },
    loadingRow: {
      alignItems: "center",
      flexDirection: "row",
      gap: spacing.sm,
      marginTop: spacing.md,
    },
    errorText: {
      ...typography.caption,
      color: colors.critical,
      marginTop: spacing.sm,
    },
    listWrap: {
      marginTop: spacing.lg,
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
    listItemSelected: {
      borderColor: colors.primary,
      borderWidth: 2,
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
    listItemTitleSelected: {
      color: colors.primary,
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
  });
}
