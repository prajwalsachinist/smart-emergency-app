import React, { useMemo, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { Pressable, SafeAreaView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";

import ActionButton from "../components/ActionButton";
import BottomActionBar from "../components/BottomActionBar";
import colors from "../theme/colors";
import spacing from "../theme/spacing";
import typography from "../theme/typography";

export default function RoleSelectScreen() {
  const router = useRouter();
  const [selectedRole, setSelectedRole] = useState(null);

  const continueLabel = useMemo(() => {
    if (selectedRole === "operator") return "Continue as Operator";
    if (selectedRole === "responder") return "Continue as Responder";
    return "Continue";
  }, [selectedRole]);

  const onContinue = () => {
    if (!selectedRole) return;
    router.push(selectedRole === "operator" ? "/(operator)" : "/(responder)");
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.top}>
          <View style={styles.kicker}>
            <Ionicons name="shield-checkmark" size={14} color={colors.primary} />
            <Text style={styles.kickerText}>CONTROL CENTER DEMO</Text>
          </View>
          <Text style={styles.title}>Choose Your Role</Text>
          <Text style={styles.subtitle}>
            Pick how you want to access the system. You can switch roles later.
          </Text>
        </View>

        <View style={styles.middle}>
          <RoleCard
            title="Operator"
            description="Monitor incidents, assign units, and coordinate response."
            icon="speedometer"
            points={["Manage live incidents", "Track units and escalation"]}
            selected={selectedRole === "operator"}
            onPress={() => setSelectedRole("operator")}
          />
          <RoleCard
            title="Responder"
            description="Receive dispatches, update status, and resolve incidents."
            icon="medkit"
            points={["View assigned incident", "Update field status quickly"]}
            selected={selectedRole === "responder"}
            onPress={() => setSelectedRole("responder")}
          />
        </View>
      </View>
      <BottomActionBar style={styles.bottomPanel}>
        <Text style={styles.selectedHint}>
          {selectedRole ? `Selected: ${selectedRole === "operator" ? "Operator" : "Responder"}` : "No role selected"}
        </Text>
        <ActionButton
          label={continueLabel}
          variant="simulate incident"
          disabled={!selectedRole}
          onPress={onContinue}
        />
      </BottomActionBar>
    </SafeAreaView>
  );
}

function RoleCard({ title, description, selected, onPress, icon, points }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.roleCard,
        selected && styles.roleCardSelected,
        pressed && styles.roleCardPressed,
      ]}>
      <View style={styles.roleHeader}>
        <View style={styles.roleHeaderLeft}>
          <View style={[styles.roleIconWrap, selected && styles.roleIconWrapSelected]}>
            <Ionicons name={icon} size={18} color={selected ? "#FFFFFF" : colors.primary} />
          </View>
          <Text style={styles.roleTitle}>{title}</Text>
        </View>
        <Ionicons
          name={selected ? "checkmark-circle" : "ellipse-outline"}
          size={20}
          color={selected ? colors.primary : colors.mutedText}
        />
      </View>
      <Text style={styles.roleDescription}>{description}</Text>
      <View style={styles.pointsWrap}>
        {points.map((point) => (
          <View key={point} style={styles.pointRow}>
            <Ionicons name="checkmark" size={14} color={colors.success} />
            <Text style={styles.pointText}>{point}</Text>
          </View>
        ))}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: colors.background,
    flex: 1,
  },
  container: {
    flex: 1,
    padding: spacing.xl,
  },
  top: {
    marginTop: spacing.lg,
  },
  kicker: {
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: "#DBEAFE",
    borderRadius: 999,
    flexDirection: "row",
    gap: spacing.xs,
    marginBottom: spacing.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  kickerText: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: "700",
    letterSpacing: 0.4,
  },
  title: {
    ...typography.title,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  subtitle: {
    ...typography.body,
    color: colors.mutedText,
    lineHeight: 20,
  },
  middle: {
    gap: spacing.lg,
  },
  roleCard: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderRadius: 14,
    borderWidth: 1,
    minHeight: 148,
    padding: spacing.lg,
    elevation: 1,
  },
  roleCardSelected: {
    borderColor: colors.primary,
    borderWidth: 2,
  },
  roleCardPressed: {
    opacity: 0.9,
  },
  roleHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: spacing.sm,
  },
  roleHeaderLeft: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
  },
  roleIconWrap: {
    alignItems: "center",
    backgroundColor: "#DBEAFE",
    borderRadius: 20,
    height: 32,
    justifyContent: "center",
    width: 32,
  },
  roleIconWrapSelected: {
    backgroundColor: colors.primary,
  },
  roleTitle: {
    ...typography.subtitle,
    color: colors.text,
  },
  roleDescription: {
    ...typography.body,
    color: colors.mutedText,
    marginBottom: spacing.sm,
  },
  pointsWrap: {
    gap: spacing.xs,
  },
  pointRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.xs,
  },
  pointText: {
    ...typography.caption,
    color: colors.text,
  },
  bottomPanel: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderRadius: 14,
    borderWidth: 1,
    padding: spacing.md,
  },
  selectedHint: {
    ...typography.caption,
    color: colors.mutedText,
    marginBottom: spacing.sm,
  },
});
