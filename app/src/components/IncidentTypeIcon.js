import React, { useMemo } from "react";
import { MaterialCommunityIcons } from "@expo/vector-icons";

import { useAppTheme } from "../theme/AppThemeContext";

export function getIncidentTypeVisual(type = "", colors) {
  const key = String(type || "").toLowerCase();

  if (key.includes("fire")) {
    return { icon: "fire-truck", tint: colors.high };
  }
  if (key.includes("medical")) {
    return { icon: "ambulance", tint: colors.success };
  }
  if (key.includes("security")) {
    return { icon: "shield-account", tint: colors.primary };
  }
  if (key.includes("water")) {
    return { icon: "water", tint: colors.secondary };
  }
  if (key.includes("power")) {
    return { icon: "flash", tint: colors.medium };
  }
  return { icon: "alert-circle-outline", tint: colors.mutedText };
}

export default function IncidentTypeIcon({ type, size = 18, style }) {
  const { colors } = useAppTheme();
  const visual = useMemo(() => getIncidentTypeVisual(type, colors), [type, colors]);

  return <MaterialCommunityIcons name={visual.icon} size={size} color={visual.tint} style={style} />;
}
