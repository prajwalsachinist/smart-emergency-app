import React, { useMemo, useState } from "react";
import {
  Image,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRouter, useSegments } from "expo-router";

import { useAuth } from "../state/AuthContext";
import { useAppTheme } from "../theme/AppThemeContext";
import spacing from "../theme/spacing";
import typography from "../theme/typography";

const logoAsset = require("../../../assets/images/app-logo.png");
const HEADER_HEIGHT = 62;

export default function GlobalTopBar() {
  const router = useRouter();
  const navigation = useNavigation();
  const segments = useSegments();
  const { currentUser, logout } = useAuth();
  const { colors, isDark, mode, resolvedMode, toggleTheme } = useAppTheme();
  const [menuVisible, setMenuVisible] = useState(false);
  const headerTone = useMemo(
    () =>
      isDark
        ? {
          background: colors.card,
          border: colors.border,
          text: colors.text,
          subText: colors.mutedText,
          chipBg: colors.background,
          chipBorder: colors.border,
        }
        : {
          background: colors.primary,
          border: colors.secondary,
          text: "#FFFFFF",
          subText: "rgba(255,255,255,0.78)",
          chipBg: "rgba(255,255,255,0.10)",
          chipBorder: "rgba(255,255,255,0.25)",
        },
    [colors, isDark]
  );

  const styles = useMemo(() => createStyles(colors, headerTone), [colors, headerTone]);
  const userRole = currentUser?.role ? String(currentUser.role).toUpperCase() : "GUEST";
  const userName = currentUser?.name || "No active user";
  const userId = currentUser?.id || "-";
  const userInitials = getInitials(userName);

  const closeMenu = () => setMenuVisible(false);
  const toggleMenu = () => setMenuVisible((prev) => !prev);
  const isOperatorTabRoot =
    segments[0] === "(operator)" &&
    ["index", "incidents", "alerts", "map"].includes(String(segments[1] || "index")) &&
    segments.length <= 2;
  const isResponderTabRoot =
    segments[0] === "(responder)" &&
    ["index", "incidents", "map"].includes(String(segments[1] || "index")) &&
    segments.length <= 2;
  const showBackButton = !isOperatorTabRoot && !isResponderTabRoot && Boolean(navigation?.canGoBack?.());

  const onLogout = () => {
    closeMenu();
    logout();
    router.push("/login");
  };

  return (
    <>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.container}>
          <View style={styles.leftGroup}>
            {showBackButton ? (
              <Pressable onPress={() => router.back()} style={styles.backButton}>
                <Ionicons name="chevron-back" size={20} color={headerTone.text} />
              </Pressable>
            ) : null}
            <Image source={logoAsset} style={styles.logo} resizeMode="contain" />
            <View>
              <Text style={styles.brandTitle}>SwiftAid</Text>
              <Text style={styles.brandSubtitle}>Smart Emergency Response System</Text>
            </View>
          </View>
          <View style={styles.rightGroup}>
            <View style={styles.controlDivider} />
            <Pressable onPress={toggleTheme} style={styles.modePill}>
              <Ionicons name={isDark ? "moon" : "sunny"} size={18} color={headerTone.text} />
              <View style={styles.modeInnerDivider} />
            </Pressable>
            <View style={styles.controlDivider} />
            <Pressable onPress={toggleMenu} style={styles.iconButton}>
              <Ionicons name={menuVisible ? "close" : "menu"} size={22} color={headerTone.text} />
            </Pressable>
          </View>
        </View>
      </SafeAreaView>

      {menuVisible ? (
        <View style={styles.menuLayer} pointerEvents="box-none">
          <View style={styles.drawer}>
            <View style={styles.drawerHeader}>
              <Text style={styles.drawerTitle}>Profile</Text>
            </View>

            <View style={styles.userCard}>
              <View style={styles.userIdentityRow}>
                <View style={styles.userAvatar}>
                  <Text style={styles.userAvatarText}>{userInitials}</Text>
                </View>
                <View style={styles.userIdentityText}>
                  <Text style={styles.userName}>{userName}</Text>
                  <Text style={styles.userMeta}>
                    {userRole} • {userId}
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.drawerFooter} />
            {currentUser ? (
              <Pressable onPress={onLogout} style={styles.logoutButton}>
                <Ionicons name="log-out-outline" size={18} color="#FFFFFF" />
                <Text style={styles.logoutText}>Logout</Text>
              </Pressable>
            ) : null}
          </View>
          <Pressable onPress={closeMenu} style={styles.backdrop} />
        </View>
      ) : null}
    </>
  );
}

function getInitials(name = "") {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return `${parts[0].slice(0, 1)}${parts[1].slice(0, 1)}`.toUpperCase();
}

function createStyles(colors, headerTone) {
  return StyleSheet.create({
    safeArea: {
      backgroundColor: headerTone.background,
    },
    container: {
      alignItems: "center",
      backgroundColor: headerTone.background,
      borderBottomColor: headerTone.border,
      borderBottomWidth: 1,
      flexDirection: "row",
      height: HEADER_HEIGHT,
      justifyContent: "space-between",
      paddingHorizontal: spacing.md,
    },
    leftGroup: {
      alignItems: "center",
      flexDirection: "row",
      justifyContent: "center",
      flexShrink: 1,
      gap: spacing.sm,
    },
    backButton: {
      alignItems: "center",
      justifyContent: "center",
      height: 34,
      width: 30,
    },
    rightGroup: {
      alignItems: "center",
      justifyContent: "center",
      flexDirection: "row",
      gap: spacing.xs,
    },
    controlDivider: {
      backgroundColor: headerTone.chipBorder,
      height: 30,
      width: 1,
    },
    iconButton: {
      alignItems: "center",
      justifyContent: "center",
      borderColor: headerTone.chipBorder,
      borderWidth: 0,
      flexDirection: "row",
      gap: 6,
      paddingHorizontal: spacing.sm,
      paddingVertical: 5,
      height: 34,
    },
    logo: {
      borderRadius: 6,
      height: 50,
      width: 50,
    },
    brandTitle: {
      ...typography.body,
      color: headerTone.text,
      fontWeight: "700",
      fontSize: 16,
      letterSpacing: 0.5,
    },
    brandSubtitle: {
      ...typography.caption,
      color: headerTone.subText,
      fontSize: 10,
      width: 200,
      marginTop: 1,
    },
    modePill: {
      alignItems: "center",
      borderColor: headerTone.chipBorder,
      borderWidth: 0,
      flexDirection: "row",
      paddingHorizontal: spacing.sm,
      paddingVertical: 5,
      height: 34,
      justifyContent: "center",
    },
    modeInnerDivider: {
      backgroundColor: headerTone.chipBorder,
      height: 12,
      width: 0,
    },
    modeText: {
      ...typography.caption,
      color: headerTone.text,
      fontWeight: "700",
    },
    menuLayer: {
      left: 0,
      position: "absolute",
      right: 0,
      top: HEADER_HEIGHT,
      zIndex: 1000,
      elevation: 1000,
    },
    backdrop: {
      backgroundColor: "rgba(15, 23, 42, 0.35)",
      minHeight: 2000,
    },
    drawer: {
      alignSelf: "stretch",
      backgroundColor: colors.card,
      borderBottomLeftRadius: 0,
      borderBottomRightRadius: 0,
      borderLeftWidth: 0,
      borderTopColor: colors.border,
      borderTopWidth: 1,
      minHeight: 260,
      padding: spacing.md,
      width: "100%",
    },
    drawerHeader: {
      alignItems: "center",
      flexDirection: "row",
      justifyContent: "space-between",
      marginBottom: spacing.md,
    },
    drawerTitle: {
      ...typography.subtitle,
      color: colors.primary,
    },
    userCard: {
      backgroundColor: colors.background,
      borderColor: colors.border,
      borderRadius: 14,
      borderWidth: 1,
      marginBottom: spacing.md,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.md,
      minHeight: 120,
      justifyContent: "center",
    },
    userIdentityRow: {
      alignItems: "flex-start",
      flexDirection: "row",
    },
    userAvatar: {
      alignItems: "center",
      backgroundColor: colors.primary,
      borderRadius: 24,
      height: 48,
      justifyContent: "center",
      marginRight: spacing.sm,
      width: 48,
    },
    userAvatarText: {
      ...typography.body,
      color: "#FFFFFF",
      fontWeight: "700",
      letterSpacing: 0.4,
    },
    userIdentityText: {
      flex: 1,
    },
    userName: {
      ...typography.body,
      color: colors.text,
      fontWeight: "700",
      marginBottom: spacing.xs,
      fontSize: 18,
    },
    userMeta: {
      ...typography.caption,
      color: colors.mutedText,
      letterSpacing: 0.3,
      fontSize: 12,
    },
    drawerFooter: {
      flex: 1,
      minHeight: spacing.md,
    },
    logoutButton: {
      alignItems: "center",
      backgroundColor: "#DC2626",
      borderColor: "#B91C1C",
      borderWidth: 1,
      borderRadius: 12,
      flexDirection: "row",
      gap: spacing.sm,
      justifyContent: "center",
      marginTop: "auto",
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
    },
    logoutText: {
      ...typography.body,
      color: "#FFFFFF",
      fontWeight: "700",
    },
  });
}
