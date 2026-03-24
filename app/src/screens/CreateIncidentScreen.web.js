import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";

import ActionButton from "../components/ActionButton";
import AppHeader from "../components/AppHeader";
import BottomActionBar from "../components/BottomActionBar";
import { loadGoogleMaps } from "../services/googleMapsWeb";
import { createIncident } from "../services/api";
import { useIncidents } from "../state/IncidentsContext";
import { useAppTheme } from "../theme/AppThemeContext";
import spacing from "../theme/spacing";
import typography from "../theme/typography";

const TYPES = ["fire", "medical", "security breach", "water leakage", "power failure"];
const SEVERITIES = ["critical", "high", "medium", "low"];

function inferSeverity(type) {
  const key = String(type || "").toLowerCase();
  if (key.includes("fire")) return "critical";
  if (key.includes("medical")) return "high";
  if (key.includes("security")) return "medium";
  if (key.includes("power")) return "high";
  if (key.includes("water")) return "medium";
  return "low";
}

async function searchWithNominatim(query) {
  const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
    query
  )}&limit=5`;
  const response = await fetch(url);
  const data = await response.json();
  if (!Array.isArray(data)) return [];

  return data
    .map((item) => ({
      place_id: item.place_id,
      display_name: item.display_name,
      lat: Number(item.lat),
      lon: Number(item.lon),
    }))
    .filter((item) => Number.isFinite(item.lat) && Number.isFinite(item.lon));
}

export default function CreateIncidentScreenWeb() {
  const { colors, isDark } = useAppTheme();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);
  const params = useLocalSearchParams();
  const rawApiKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY || "";
  const googleMapsApiKey = String(rawApiKey).replace(/^['"]|['"]$/g, "").trim();
  const router = useRouter();
  const { refreshIncidents } = useIncidents();

  const presetType = Array.isArray(params.type) ? params.type[0] : params.type;
  const mode = Array.isArray(params.mode) ? params.mode[0] : params.mode;

  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const geocoderRef = useRef(null);

  const [type, setType] = useState("fire");
  const [severity, setSeverity] = useState("critical");
  const [locationQuery, setLocationQuery] = useState("");
  const [locationName, setLocationName] = useState("");
  const [location, setLocation] = useState(null);
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingMap, setIsLoadingMap] = useState(true);
  const [mapError, setMapError] = useState(null);

  useEffect(() => {
    if (!presetType) return;
    const normalized = String(presetType).toLowerCase();
    if (TYPES.includes(normalized)) {
      setType(normalized);
      return;
    }
    const aliases = {
      "fire alarms": "fire",
      "medical emergencies": "medical",
      "security breaches": "security breach",
      "power failures": "power failure",
    };
    if (aliases[normalized]) {
      setType(aliases[normalized]);
    }
  }, [presetType]);

  useEffect(() => {
    setSeverity(inferSeverity(type));
  }, [type]);

  useEffect(() => {
    let cancelled = false;

    async function initMap() {
      if (!googleMapsApiKey) {
        setMapError("Set EXPO_PUBLIC_GOOGLE_MAPS_API_KEY to load map.");
        setIsLoadingMap(false);
        return;
      }

      try {
        setMapError(null);
        setIsLoadingMap(true);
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
          mapRef.current.addListener("click", (event) => {
            const lat = event?.latLng?.lat?.();
            const lng = event?.latLng?.lng?.();
            if (typeof lat !== "number" || typeof lng !== "number") return;
            setLocation({ lat, lng });
            setLocationName((prev) => prev || `Pinned location (${lat.toFixed(5)}, ${lng.toFixed(5)})`);
          });
        }
        if (!geocoderRef.current) {
          geocoderRef.current = new maps.Geocoder();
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
  }, [googleMapsApiKey]);

  const searchLocationOnGoogleMap = async () => {
    const query = locationQuery.trim();
    if (query.length < 3) {
      Alert.alert("Location search", "Enter at least 3 characters to search.");
      return;
    }

    if (!geocoderRef.current) {
      Alert.alert("Map not ready", "Wait for map to load, then try again.");
      return;
    }

    try {
      setIsSearching(true);
      setSearchResults([]);
      const response = await geocoderRef.current.geocode({ address: query });
      const results = Array.isArray(response?.results) ? response.results : [];
      const normalized = results.slice(0, 5).map((item) => {
        const lat = item?.geometry?.location?.lat?.();
        const lng = item?.geometry?.location?.lng?.();
        return {
          place_id: item.place_id,
          display_name: item.formatted_address,
          lat,
          lon: lng,
        };
      });
      setSearchResults(normalized.filter((item) => typeof item.lat === "number" && typeof item.lon === "number"));
    } catch (error) {
      try {
        const fallbackResults = await searchWithNominatim(query);
        setSearchResults(fallbackResults);

        if (fallbackResults.length === 0) {
          Alert.alert("Search failed", "No matching place found.");
        } else {
          Alert.alert(
            "Using fallback search",
            "Google Geocoding API is disabled for your key, so OpenStreetMap search was used."
          );
        }
      } catch {
        setSearchResults([]);
        const message = String(error?.message || "");
        if (message.toLowerCase().includes("not activated")) {
          Alert.alert(
            "Google Geocoding not enabled",
            "Enable Geocoding API in Google Cloud Console for this API key, or use map click to set location."
          );
        } else {
          Alert.alert("Search failed", "Could not find matching place.");
        }
      }
    } finally {
      setIsSearching(false);
    }
  };

  const onSelectResult = (item) => {
    const lat = Number(item.lat);
    const lng = Number(item.lon);
    if (Number.isNaN(lat) || Number.isNaN(lng)) return;
    setLocation({ lat, lng });
    setLocationName(item.display_name || "");
    setLocationQuery(item.display_name || "");
    setSearchResults([]);

    const map = mapRef.current;
    const maps = window.google?.maps;
    if (map && maps) {
      map.panTo({ lat, lng });
      map.setZoom(16);
    }
  };

  const onSubmit = async () => {
    if (!type || !severity || !locationName || !location) {
      Alert.alert("Missing data", "Select incident type and location.");
      return;
    }

    try {
      setIsSubmitting(true);
      const created = await createIncident({
        type,
        severity,
        locationName,
        location: {
          lat: location.lat,
          lng: location.lng,
        },
      });
      await refreshIncidents();
      const id = created?.incidentId || created?._id;
      if (id) {
        router.push({ pathname: "/incident/[id]", params: { id } });
      } else {
        router.push("/(operator)/incidents");
      }
    } catch (error) {
      Alert.alert("Create failed", error?.message || "Could not create incident.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const canSubmit = !!(type && severity && locationName && location);

  useEffect(() => {
    const maps = window.google?.maps;
    const map = mapRef.current;
    if (!maps || !map || !location) return;

    if (!markerRef.current) {
      markerRef.current = new maps.Marker({
        map,
        position: { lat: location.lat, lng: location.lng },
      });
    } else {
      markerRef.current.setPosition({ lat: location.lat, lng: location.lng });
    }
  }, [location]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <AppHeader
            title={mode === "simulate" ? "Simulate Incident" : "Create Incident"}
            subtitle="Capture type, severity, and exact map location"
          />

        <Text style={styles.label}>Incident Type</Text>
        <View style={styles.chips}>
          {TYPES.map((item) => (
            <Pressable
              key={item}
              style={[styles.chip, type === item && styles.chipSelected]}
              onPress={() => setType(item)}>
              <Text style={[styles.chipText, type === item && styles.chipTextSelected]}>{item}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.label}>Severity</Text>
        <View style={styles.chips}>
          {SEVERITIES.map((item) => (
            <Pressable
              key={item}
              style={[styles.chip, severity === item && styles.chipSelected]}
              onPress={() => setSeverity(item)}>
              <Text style={[styles.chipText, severity === item && styles.chipTextSelected]}>{item}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.label}>Search Location</Text>
        <TextInput
          style={styles.input}
          placeholder="Search area/building/address"
          placeholderTextColor={colors.mutedText}
          value={locationQuery}
          onChangeText={setLocationQuery}
        />
        <Pressable
          style={[styles.searchButton, isSearching && styles.searchButtonDisabled]}
          onPress={searchLocationOnGoogleMap}
          disabled={isSearching}>
          <Text style={styles.searchButtonText}>{isSearching ? "Searching..." : "Search on map"}</Text>
        </Pressable>

        {isSearching ? (
          <View style={styles.loadingRow}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={styles.loadingText}>Searching location...</Text>
          </View>
        ) : null}

        {searchResults.length > 0 ? (
          <View style={styles.resultsBox}>
            {searchResults.map((item) => (
              <Pressable key={`${item.place_id}`} style={styles.resultRow} onPress={() => onSelectResult(item)}>
                <Text style={styles.resultText}>{item.display_name}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}

        <Text style={styles.label}>Selected Location Name</Text>
        <TextInput
          style={styles.input}
          placeholder="Selected location"
          placeholderTextColor={colors.mutedText}
          value={locationName}
          onChangeText={setLocationName}
        />

        <Text style={styles.label}>Select Location on Map (Required)</Text>
        <View ref={mapContainerRef} style={styles.webMap} />
        {isLoadingMap ? (
          <View style={styles.loadingRow}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={styles.loadingText}>Loading map...</Text>
          </View>
        ) : null}
        {mapError ? <Text style={styles.errorText}>{mapError}</Text> : null}

        {location ? (
          <Text style={styles.coordsText}>
            Lat: {location.lat.toFixed(6)} | Lng: {location.lng.toFixed(6)}
          </Text>
        ) : null}

        </ScrollView>
        <BottomActionBar>
          <ActionButton
            label={isSubmitting ? "Submitting..." : mode === "simulate" ? "Simulate Incident" : "Create Incident"}
            variant="simulate incident"
            onPress={onSubmit}
            disabled={isSubmitting || !canSubmit}
          />
        </BottomActionBar>
      </View>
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
    content: {
      padding: spacing.lg,
      paddingBottom: spacing.md,
    },
    label: {
      ...typography.caption,
      color: colors.mutedText,
      marginBottom: spacing.xs,
      marginTop: spacing.md,
    },
    chips: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: spacing.sm,
    },
    chip: {
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderRadius: 999,
      borderWidth: 1,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
    },
    chipSelected: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    chipText: {
      ...typography.caption,
      color: colors.text,
      fontWeight: "600",
    },
    chipTextSelected: {
      color: "#FFFFFF",
    },
    input: {
      ...typography.body,
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderRadius: 12,
      borderWidth: 1,
      color: colors.text,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.md,
    },
    searchButton: {
      alignItems: "center",
      alignSelf: "flex-start",
      backgroundColor: colors.primary,
      borderRadius: 10,
      marginTop: spacing.sm,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
    },
    searchButtonDisabled: {
      opacity: 0.7,
    },
    searchButtonText: {
      ...typography.caption,
      color: "#FFFFFF",
      fontWeight: "700",
    },
    loadingRow: {
      alignItems: "center",
      flexDirection: "row",
      gap: spacing.sm,
      marginTop: spacing.sm,
    },
    loadingText: {
      ...typography.caption,
      color: colors.mutedText,
    },
    resultsBox: {
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderRadius: 12,
      borderWidth: 1,
      marginTop: spacing.sm,
      overflow: "hidden",
    },
    resultRow: {
      borderBottomColor: colors.border,
      borderBottomWidth: 1,
      padding: spacing.md,
    },
    resultText: {
      ...typography.caption,
      color: colors.text,
    },
    webMap: {
      borderRadius: 12,
      height: 300,
      marginTop: spacing.md,
      overflow: "hidden",
      width: "100%",
      borderColor: colors.border,
      borderWidth: isDark ? 1 : 0,
    },
    errorText: {
      ...typography.caption,
      color: colors.critical,
      marginTop: spacing.sm,
    },
    coordsText: {
      ...typography.caption,
      color: colors.text,
      marginBottom: spacing.md,
      marginTop: spacing.md,
    },
  });
}
