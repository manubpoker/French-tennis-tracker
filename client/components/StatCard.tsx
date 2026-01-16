import React from "react";
import { StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";

interface StatCardProps {
  label: string;
  value: string | number;
  subtitle?: string;
  highlight?: boolean;
}

export function StatCard({ label, value, subtitle, highlight }: StatCardProps) {
  const { theme } = useTheme();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: highlight ? theme.primary : theme.backgroundDefault,
        },
      ]}
    >
      <ThemedText
        style={[
          styles.label,
          { color: highlight ? "rgba(255,255,255,0.8)" : theme.textTertiary },
        ]}
      >
        {label}
      </ThemedText>
      <ThemedText
        type="h2"
        style={[styles.value, { color: highlight ? "#FFFFFF" : theme.text }]}
      >
        {value}
      </ThemedText>
      {subtitle ? (
        <ThemedText
          style={[
            styles.subtitle,
            { color: highlight ? "rgba(255,255,255,0.7)" : theme.textSecondary },
          ]}
        >
          {subtitle}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 100,
  },
  label: {
    fontSize: 11,
    fontWeight: "500",
    letterSpacing: 0.5,
    textTransform: "uppercase",
    marginBottom: Spacing.xs,
  },
  value: {
    fontVariant: ["tabular-nums"],
  },
  subtitle: {
    fontSize: 12,
    marginTop: Spacing.xs,
  },
});
