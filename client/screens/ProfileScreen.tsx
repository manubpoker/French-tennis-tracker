import React, { useState } from "react";
import { View, StyleSheet, Switch, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { ThemedText } from "@/components/ThemedText";
import { Button } from "@/components/Button";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";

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
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);

  const handleNotificationToggle = async (value: boolean) => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setNotificationsEnabled(value);
  };

  const handleRefreshData = async () => {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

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
        DATA
      </ThemedText>
      <View style={[styles.section, { backgroundColor: theme.backgroundDefault }]}>
        <SettingRow icon="refresh-cw" label="Last Updated" value="Just now" />
        <View style={[styles.divider, { backgroundColor: theme.border }]} />
        <SettingRow icon="database" label="Data Source" value="ChatGPT Deep Research" />
      </View>

      <View style={styles.buttonContainer}>
        <Button onPress={handleRefreshData}>
          Refresh Tennis Data
        </Button>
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
          Powered by AI-driven research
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
  buttonContainer: {
    marginBottom: Spacing.xl,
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
