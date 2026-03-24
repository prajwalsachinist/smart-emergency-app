import React, { useEffect, useMemo, useState } from "react";
import { Image, SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View, Animated } from "react-native";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";

import demoUsers from "../data/demoUsers";
import { getUnits } from "../services/api";
import { useAuth } from "../state/AuthContext";
import { useIncidents } from "../state/IncidentsContext";
import { useAppTheme } from "../theme/AppThemeContext";
import spacing from "../theme/spacing";
import typography from "../theme/typography";

const appLogo = require("../../../assets/images/app-logo.png");

export default function DemoLoginScreen() {
  const router = useRouter();
  const { login } = useAuth();
  const { incidents } = useIncidents();
  const { colors, isDark } = useAppTheme();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);
  const [apiUnits, setApiUnits] = useState([]);
  const operatorUsers = useMemo(() => demoUsers.filter((user) => user.role === "operator"), []);
  const responderUsers = useMemo(() => {
    const staticResponders = demoUsers.filter((user) => user.role === "responder");
    const byUnit = new Map();

    staticResponders.forEach((user) => {
      const key = String(user.unitId || "").toUpperCase();
      if (key) byUnit.set(key, user);
    });

    apiUnits.forEach((unit) => {
      const unitId = String(unit?.unitId || "").toUpperCase();
      if (!unitId || byUnit.has(unitId)) return;
      const normalizedType = normalizeUnitType(unit?.type || inferUnitTypeFromUnitId(unitId));
      byUnit.set(unitId, {
        id: `resp-${unitId.toLowerCase()}`,
        name: `${toLabel(normalizedType)} Responder ${unitId}`,
        role: "responder",
        unitId,
        unitType: normalizedType,
      });
    });

    incidents.forEach((incident) => {
      const unitId = String(incident?.assignedUnit || "").toUpperCase();
      if (!unitId || byUnit.has(unitId)) return;
      const inferredType = normalizeUnitType(inferUnitTypeFromUnitId(unitId));
      byUnit.set(unitId, {
        id: `resp-${unitId.toLowerCase()}`,
        name: `${toLabel(inferredType)} Responder ${unitId}`,
        role: "responder",
        unitId,
        unitType: inferredType,
      });
    });

    return Array.from(byUnit.values());
  }, [apiUnits, incidents]);

  useEffect(() => {
    let active = true;
    const loadUnits = async () => {
      try {
        const units = await getUnits();
        if (!active) return;
        setApiUnits(Array.isArray(units) ? units : []);
      } catch {
        if (!active) return;
        setApiUnits([]);
      }
    };
    loadUnits();
    return () => {
      active = false;
    };
  }, []);

  const onLogin = (user) => {
    login(user);
    router.replace(user.role === "operator" ? "/(operator)" : "/(responder)");
  };

  const getUnitConfig = (unitType, role) => {
    if (role === "operator") {
      return {
        icon: "headset",
        tint: "#0E7490",
        tintSoft: "#CFFAFE",
        label: "Operator",
      };
    }
    if (unitType === "fire") {
      return {
        icon: "fire-truck",
        tint: "#C2410C",
        tintSoft: "#FFEDD5",
        label: "Fire Department",
      };
    }
    if (unitType === "medical" || unitType === "ambulance") {
      return {
        icon: "ambulance",
        tint: "#15803D",
        tintSoft: "#DCFCE7",
        label: "Ambulance Service",
      };
    }
    if (unitType === "maintenance") {
      return {
        icon: "tools",
        tint: "#0E7490",
        tintSoft: "#CFFAFE",
        label: "Maintenance",
      };
    }
    return {
      icon: "shield-account",
      tint: "#4338CA",
      tintSoft: "#E0E7FF",
      label: "Security",
    };
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer} showsVerticalScrollIndicator={false}>
        {/* Hero Header */}
        <View style={styles.heroSection}>
          <View style={styles.heroGradient}>
            <Image source={appLogo} style={styles.brandLogo} resizeMode="contain" />
            <Text style={styles.brandName}>SwiftAid</Text>
            <Text style={styles.brandSubheader}>Smart Emergency Response System</Text>
            <View style={styles.demoTag}>
              <MaterialCommunityIcons name="alert" size={12} color="#FFFFFF" />
              <Text style={styles.demoTagText}>DEMO MODE</Text>
            </View>
          </View>
        </View>

        {/* Welcome Section */}
        <View style={styles.welcomeSection}>
          <Text style={styles.welcomeTitle}>Welcome Back!</Text>
          <Text style={styles.welcomeSubtitle}>Select your role to access the control center</Text>
        </View>

        {/* Operators Section */}
        {operatorUsers.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <MaterialCommunityIcons name="clipboard-edit" size={18} color={colors.primary} />
              <Text style={styles.sectionTitle}>Incident Loggers</Text>
            </View>
            <Text style={styles.sectionDescription}>Create and log emergency incidents</Text>
            {operatorUsers.map((user) => {
              const unitConfig = getUnitConfig(null, user.role);
              return (
                <LoginCard
                  key={user.id}
                  user={user}
                  unitConfig={unitConfig}
                  onPress={() => onLogin(user)}
                  colors={colors}
                  styles={styles}
                />
              );
            })}
          </View>
        )}

        {/* Responders Section */}
        {responderUsers.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <MaterialCommunityIcons name="ambulance" size={18} color={colors.primary} />
              <Text style={styles.sectionTitle}>Responders</Text>
            </View>
            <Text style={styles.sectionDescription}>Accept, manage, and resolve assigned incidents</Text>
            {responderUsers.map((user) => {
              const unitConfig = getUnitConfig(user.unitType, user.role);
              return (
                <LoginCard
                  key={user.id}
                  user={user}
                  unitConfig={unitConfig}
                  onPress={() => onLogin(user)}
                  colors={colors}
                  styles={styles}
                  isResponder={true}
                />
              );
            })}
          </View>
        )}

        {/* Footer Info */}
        <View style={styles.footerInfo}>
          <MaterialCommunityIcons name="lock" size={14} color={colors.mutedText} />
          <Text style={styles.footerText}>Demo credentials - No authentication required</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function LoginCard({ user, unitConfig, onPress, colors, styles, isResponder }) {
  const [scaleAnim] = React.useState(new Animated.Value(1));
  const [opacityAnim] = React.useState(new Animated.Value(1));

  const handlePressIn = () => {
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 0.96,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 0.8,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handlePressOut = () => {
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start();
  };

  return (
    <Animated.View 
      style={{ 
        transform: [{ scale: scaleAnim }],
        opacity: opacityAnim,
      }}
    >
      <TouchableOpacity
        style={styles.card}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={1}
      >
        <View style={[styles.iconWrap, { backgroundColor: unitConfig.tintSoft }]}>
          <MaterialCommunityIcons name={unitConfig.icon} size={26} color={unitConfig.tint} />
        </View>
        <View style={styles.cardTextWrap}>
          <Text style={styles.cardTitle}>{user.name}</Text>
          <View style={styles.cardMeta}>
            <Text style={styles.cardMetaText}>{isResponder ? user.unitId : user.id.toUpperCase()}</Text>
            {isResponder && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{unitConfig.label}</Text>
              </View>
            )}
          </View>
        </View>
        <MaterialCommunityIcons name="arrow-right" size={22} color={colors.primary} />
      </TouchableOpacity>
    </Animated.View>
  );
}

function toLabel(value = "") {
  return String(value || "")
    .split(" ")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function normalizeUnitType(type = "") {
  const key = String(type || "").toLowerCase();
  if (key === "ambulance") return "medical";
  return key || "security";
}

function inferUnitTypeFromUnitId(unitId = "") {
  const normalized = String(unitId || "").toUpperCase();
  if (normalized.startsWith("FIRE-")) return "fire";
  if (normalized.startsWith("AMB-")) return "medical";
  if (normalized.startsWith("SEC-")) return "security";
  if (normalized.startsWith("MNT-")) return "maintenance";
  return "security";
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
      paddingBottom: spacing.xl + spacing.md,
    },

    // Hero Section
    heroSection: {
      backgroundColor: isDark ? colors.card : colors.primary,
      paddingVertical: spacing.xl * 1.5,
      paddingHorizontal: spacing.lg,
      alignItems: "center",
      borderBottomWidth: 1,
      borderColor: isDark ? colors.border : colors.primary,
    },
    heroGradient: {
      alignItems: "center",
      width: "100%",
    },
    brandLogo: {
      height: 80,
      marginBottom: spacing.md,
      width: 80,
    },
    brandName: {
      ...typography.title,
      color: isDark ? colors.text : "#FFFFFF",
      fontSize: 36,
      fontWeight: "800",
      marginBottom: spacing.xs,
      letterSpacing: -0.5,
    },
    brandSubheader: {
      ...typography.body,
      color: isDark ? colors.mutedText : "rgba(255,255,255,0.85)",
      fontSize: 14,
      textAlign: "center",
      marginBottom: spacing.md,
      fontWeight: "500",
    },
    demoTag: {
      backgroundColor: isDark ? "rgba(239, 68, 68, 0.15)" : "rgba(255,255,255,0.2)",
      borderRadius: 20,
      flexDirection: "row",
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.xs,
      alignItems: "center",
      gap: spacing.xs,
    },
    demoTagText: {
      ...typography.caption,
      color: isDark ? "#EF4444" : "#FFFFFF",
      fontWeight: "600",
      fontSize: 11,
      letterSpacing: 0.5,
    },

    // Welcome Section
    welcomeSection: {
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.lg,
      backgroundColor: isDark ? "transparent" : colors.card,
      borderBottomWidth: isDark ? 0 : 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
    },
    welcomeTitle: {
      ...typography.title,
      color: colors.text,
      fontSize: 24,
      fontWeight: "700",
      marginBottom: spacing.xs,
      textAlign: "center",
    },
    welcomeSubtitle: {
      ...typography.body,
      color: colors.mutedText,
      fontSize: 14,
      textAlign: "center",
    },

    // Sections
    section: {
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.lg,
      borderBottomWidth: 1,
      borderColor: isDark ? colors.border : "transparent",
    },
    sectionHeader: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: spacing.xs,
      gap: spacing.sm,
    },
    sectionTitle: {
      ...typography.subtitle,
      color: colors.text,
      fontSize: 16,
      fontWeight: "700",
      flex: 1,
    },
    sectionDescription: {
      ...typography.caption,
      color: colors.mutedText,
      fontSize: 12,
      marginBottom: spacing.md,
      fontWeight: "500",
    },

    // Login Cards
    card: {
      alignItems: "center",
      backgroundColor: colors.card,
      borderColor: isDark ? colors.border : "transparent",
      borderRadius: 18,
      borderWidth: 1,
      flexDirection: "row",
      marginBottom: spacing.md,
      padding: spacing.lg,
      gap: spacing.md,
      shadowColor: isDark ? "transparent" : colors.text,
      shadowOffset: isDark ? { width: 0, height: 0 } : { width: 0, height: 4 },
      shadowOpacity: isDark ? 0 : 0.08,
      shadowRadius: isDark ? 0 : 8,
      elevation: isDark ? 0 : 3,
    },
    iconWrap: {
      alignItems: "center",
      borderRadius: 16,
      height: 56,
      justifyContent: "center",
      width: 56,
    },
    cardTextWrap: {
      flex: 1,
      justifyContent: "center",
    },
    cardTitle: {
      ...typography.body,
      color: colors.text,
      fontWeight: "700",
      fontSize: 15,
      marginBottom: spacing.xs,
      letterSpacing: -0.3,
    },
    cardMeta: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.xs,
      flexWrap: "wrap",
    },
    cardMetaText: {
      ...typography.caption,
      color: colors.mutedText,
      fontSize: 11,
      fontWeight: "600",
      textTransform: "uppercase",
      letterSpacing: 0.5,
    },
    badge: {
      backgroundColor: isDark ? "rgba(99, 102, 241, 0.15)" : "rgba(99, 102, 241, 0.12)",
      borderRadius: 6,
      paddingHorizontal: spacing.sm + 2,
      paddingVertical: 5,
      borderWidth: 0.5,
      borderColor: isDark ? "rgba(99, 102, 241, 0.25)" : "rgba(99, 102, 241, 0.2)",
    },
    badgeText: {
      ...typography.caption,
      color: colors.primary,
      fontSize: 11,
      fontWeight: "700",
      letterSpacing: 0.3,
    },

    // Footer
    footerInfo: {
      alignItems: "center",
      flexDirection: "row",
      gap: spacing.xs,
      justifyContent: "center",
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.xl,
    },
    footerText: {
      ...typography.caption,
      color: colors.mutedText,
      fontSize: 12,
    },
  });
}
