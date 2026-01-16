import React, { useState } from "react";
import { View, StyleSheet, Switch, Pressable, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import { apiRequest } from "@/lib/query-client";
import { useDataSync } from "@/hooks/useDataSync";

interface SettingRowProps {
  icon: string;
  label: string;
  value?: string;
  onPress?: () => void;
  rightElement?: React.ReactNode;
}

function SettingRow({ icon, label, value, onPress, rightElement }: SettingRowProps) {
  const { theme } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [
        styles.settingRow,
        { backgroundColor: pressed && onPress ? theme.backgroundSecondary : "transparent" },
      ]}
    >
      <View style={styles.settingLeft}>
        <View style={[styles.iconContainer, { backgroundColor: theme.backgroundSecondary }]}>
          <Feather name={icon as any} size={18} color={theme.primary} />
        </View>
        <ThemedText style={styles.settingLabel}>{label}</ThemedText>
      </View>
      {rightElement ? (
        rightElement
      ) : value ? (
        <View style={styles.settingRight}>
          <ThemedText style={[styles.settingValue, { color: theme.textSecondary }]}>
            {value}
          </ThemedText>
          {onPress ? (
            <Feather name="chevron-right" size={18} color={theme.textTertiary} />
          ) : null}
        </View>
      ) : null}
    </Pressable>
  );
}

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme, isDark } = useTheme();
  const queryClient = useQueryClient();
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  
  const { isConnected, version, lastUpdated, refreshData } = useDataSync();

  const { data: status } = useQuery<{
    isSyncing: boolean;
    version: number;
    lastUpdated: string | null;
    lastError: string | null;
  }>({
    queryKey: ["/api/status"],
    refetchInterval: 5000,
  });

  const refreshMutation = useMutation({
    mutationFn: async () => {
      return await refreshData();
    },
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: ["/api/status"] });
    },
    onError: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    },
  });

  const handleNotificationToggle = async (value: boolean) => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setNotificationsEnabled(value);
  };

  const handleRefreshData = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    refreshMutation.mutate();
  };

  const formatLastRefresh = (dateString: string | null) => {
    if (!dateString) return "Never";
    const date = new Date(dateString);
    const now = new Date();
    const diffMinutes = Math.floor((now.getTime() - date.getTime()) / 60000);
    
    if (diffMinutes < 1) return "Just now";
    if (diffMinutes < 60) return `${diffMinutes}m ago`;
    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    return date.toLocaleDateString();
  };

  const isRefreshing = refreshMutation.isPending || status?.isSyncing;

  return (
    <KeyboardAwareScrollViewCompat
      style={[styles.container, { backgroundColor: theme.backgroundRoot }]}
      contentContainerStyle={{
        paddingTop: headerHeight + Spacing.xl,
        paddingBottom: tabBarHeight + Spacing.xl,
        paddingHorizontal: Spacing.lg,
      }}
      scrollIndicatorInsets={{ bottom: insets.bottom }}
    >
      <View style={[styles.section, { backgroundColor: theme.backgroundDefault }]}>
        <View style={styles.profileHeader}>
          <View style={[styles.avatar, { backgroundColor: theme.primary }]}>
            <Feather name="user" size={32} color="#FFFFFF" />
          </View>
          <View style={styles.profileInfo}>
            <ThemedText type="h3">Tennis Fan</ThemedText>
            <ThemedText style={[styles.profileSubtitle, { color: theme.textSecondary }]}>
              Tracking French players in ATP top 200
            </ThemedText>
          </View>
        </View>
      </View>

      <ThemedText style={[styles.sectionTitle, { color: theme.textSecondary }]}>
        DATA REFRESH
      </ThemedText>
      <View style={[styles.section, { backgroundColor: theme.backgroundDefault }]}>
        <View style={styles.refreshInfo}>
          <ThemedText style={[styles.refreshDescription, { color: theme.textSecondary }]}>
            Fetches real-time ATP rankings and match data using AI-powered web search. This may take 30-60 seconds.
          </ThemedText>
        </View>
        <View style={styles.refreshButtonContainer}>
          <Pressable
            onPress={handleRefreshData}
            disabled={isRefreshing}
            style={({ pressed }) => [
              styles.refreshButton,
              {
                backgroundColor: isRefreshing ? theme.backgroundSecondary : theme.primary,
                opacity: pressed && !isRefreshing ? 0.9 : 1,
                transform: [{ scale: pressed && !isRefreshing ? 0.98 : 1 }],
              },
            ]}
          >
            {isRefreshing ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Feather name="refresh-cw" size={20} color="#FFFFFF" />
            )}
            <ThemedText style={styles.refreshButtonText}>
              {isRefreshing ? "Researching..." : "Deep Research Refresh"}
            </ThemedText>
          </Pressable>
        </View>
        {refreshMutation.isError ? (
          <View style={[styles.errorBanner, { backgroundColor: theme.secondary }]}>
            <Feather name="alert-circle" size={16} color="#FFFFFF" />
            <ThemedText style={styles.errorText}>
              {refreshMutation.error instanceof Error 
                ? refreshMutation.error.message 
                : "Failed to refresh data"}
            </ThemedText>
          </View>
        ) : null}
        {refreshMutation.isSuccess ? (
          <View style={[styles.successBanner, { backgroundColor: theme.success }]}>
            <Feather name="check-circle" size={16} color="#FFFFFF" />
            <ThemedText style={styles.successText}>
              Data refreshed successfully
            </ThemedText>
          </View>
        ) : null}
      </View>

      <ThemedText style={[styles.sectionTitle, { color: theme.textSecondary }]}>
        PREFERENCES
      </ThemedText>
      <View style={[styles.section, { backgroundColor: theme.backgroundDefault }]}>
        <SettingRow
          icon="bell"
          label="Match Notifications"
          rightElement={
            <Switch
              value={notificationsEnabled}
              onValueChange={handleNotificationToggle}
              trackColor={{ false: theme.backgroundTertiary, true: theme.primary }}
              thumbColor="#FFFFFF"
            />
          }
        />
        <View style={[styles.divider, { backgroundColor: theme.border }]} />
        <SettingRow
          icon={isDark ? "moon" : "sun"}
          label="Appearance"
          value={isDark ? "Dark" : "Light"}
        />
      </View>

      <ThemedText style={[styles.sectionTitle, { color: theme.textSecondary }]}>
        DATA STATUS
      </ThemedText>
      <View style={[styles.section, { backgroundColor: theme.backgroundDefault }]}>
        <SettingRow 
          icon="clock" 
          label="Last Updated" 
          value={formatLastRefresh(status?.lastUpdated || null)} 
        />
        <View style={[styles.divider, { backgroundColor: theme.border }]} />
        <SettingRow 
          icon="wifi" 
          label="Real-time Sync" 
          value={isConnected ? "Connected" : "Disconnected"} 
        />
        <View style={[styles.divider, { backgroundColor: theme.border }]} />
        <SettingRow icon="database" label="Data Version" value={`v${status?.version || 0}`} />
        <View style={[styles.divider, { backgroundColor: theme.border }]} />
        <SettingRow icon="globe" label="Data Source" value="PostgreSQL + AI" />
      </View>

      <ThemedText style={[styles.sectionTitle, { color: theme.textSecondary }]}>
        ABOUT
      </ThemedText>
      <View style={[styles.section, { backgroundColor: theme.backgroundDefault }]}>
        <SettingRow icon="info" label="Version" value="1.0.0" />
        <View style={[styles.divider, { backgroundColor: theme.border }]} />
        <SettingRow icon="shield" label="Privacy Policy" onPress={() => {}} />
        <View style={[styles.divider, { backgroundColor: theme.border }]} />
        <SettingRow icon="file-text" label="Terms of Service" onPress={() => {}} />
      </View>

      <View style={styles.footer}>
        <ThemedText style={[styles.footerText, { color: theme.textTertiary }]}>
          French Tennis Tracker
        </ThemedText>
        <ThemedText style={[styles.footerText, { color: theme.textTertiary }]}>
          Real-time data via AI-powered web research
        </ThemedText>
      </View>
    </KeyboardAwareScrollViewCompat>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  section: {
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.xl,
    overflow: "hidden",
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 0.5,
    marginBottom: Spacing.sm,
    marginLeft: Spacing.xs,
  },
  profileHeader: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.xl,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.lg,
  },
  profileInfo: {
    flex: 1,
  },
  profileSubtitle: {
    fontSize: 14,
    marginTop: 4,
  },
  refreshInfo: {
    padding: Spacing.lg,
    paddingBottom: 0,
  },
  refreshDescription: {
    fontSize: 14,
    lineHeight: 20,
  },
  refreshButtonContainer: {
    padding: Spacing.lg,
  },
  refreshButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.lg,
    borderRadius: BorderRadius.md,
  },
  refreshButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    padding: Spacing.md,
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
    borderRadius: BorderRadius.sm,
  },
  errorText: {
    color: "#FFFFFF",
    fontSize: 14,
    flex: 1,
  },
  successBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    padding: Spacing.md,
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
    borderRadius: BorderRadius.sm,
  },
  successText: {
    color: "#FFFFFF",
    fontSize: 14,
  },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    minHeight: 56,
  },
  settingLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  iconContainer: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  settingLabel: {
    fontSize: 16,
  },
  settingRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  settingValue: {
    fontSize: 15,
  },
  divider: {
    height: 1,
    marginLeft: 60,
  },
  footer: {
    alignItems: "center",
    paddingVertical: Spacing.xl,
  },
  footerText: {
    fontSize: 12,
    marginBottom: 4,
  },
});
