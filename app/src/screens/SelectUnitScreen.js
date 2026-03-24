import React, { useMemo } from "react";
import { SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useRouter } from "expo-router";

import BottomActionBar from "../components/BottomActionBar";
import demoUsers from "../data/demoUsers";
import { useAuth } from "../state/AuthContext";
import { useAppTheme } from "../theme/AppThemeContext";
import spacing from "../theme/spacing";
import typography from "../theme/typography";

export default function SelectUnitScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { login, currentUser } = useAuth();
  const responderUsers = demoUsers.filter((user) => user.role === "responder");

  const onSelectUnit = (user) => {
    login(user);
    router.replace("/(responder)");
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <Text style={styles.title}>Choose Responder Unit</Text>
          <Text style={styles.subtitle}>Select which unit this app instance should act as.</Text>

          <View style={styles.list}>
            {responderUsers.map((user) => {
              const isCurrent = currentUser?.id === user.id;
              return (
                <TouchableOpacity key={user.id} style={[styles.card, isCurrent && styles.cardActive]} onPress={() => onSelectUnit(user)}>
                  <Text style={styles.cardTitle}>{user.name}</Text>
                  <Text style={styles.cardMeta}>
                    {user.unitId} • {user.unitType}
                  </Text>
                  {isCurrent ? <Text style={styles.activeText}>Current</Text> : null}
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>

        <BottomActionBar>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Text style={styles.backText}>Back</Text>
          </TouchableOpacity>
        </BottomActionBar>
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
    title: {
      ...typography.title,
      color: colors.text,
      marginBottom: spacing.xs,
    },
    subtitle: {
      ...typography.body,
      color: colors.mutedText,
      marginBottom: spacing.lg,
    },
    list: {
      gap: spacing.sm,
    },
    card: {
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderRadius: 12,
      borderWidth: 1,
      padding: spacing.md,
    },
    cardActive: {
      borderColor: colors.primary,
      borderWidth: 2,
    },
    cardTitle: {
      ...typography.body,
      color: colors.text,
      fontWeight: "700",
      marginBottom: spacing.xs,
    },
    cardMeta: {
      ...typography.caption,
      color: colors.mutedText,
    },
    activeText: {
      ...typography.caption,
      color: colors.primary,
      fontWeight: "700",
      marginTop: spacing.xs,
    },
  backButton: {
    alignItems: "center",
    borderColor: colors.border,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: spacing.md,
  },
    backText: {
      ...typography.subtitle,
      color: colors.text,
    },
  });
}
