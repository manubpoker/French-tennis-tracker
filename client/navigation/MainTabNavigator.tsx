import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { Platform, StyleSheet, View } from "react-native";
import { useQuery } from "@tanstack/react-query";

import PlayersStackNavigator from "@/navigation/PlayersStackNavigator";
import LiveStackNavigator from "@/navigation/LiveStackNavigator";
import ScheduleStackNavigator from "@/navigation/ScheduleStackNavigator";
import ProfileStackNavigator from "@/navigation/ProfileStackNavigator";
import { useTheme } from "@/hooks/useTheme";
import { Colors } from "@/constants/theme";
import type { Match } from "@shared/types/tennis";

export type MainTabParamList = {
  PlayersTab: undefined;
  LiveTab: undefined;
  ScheduleTab: undefined;
  ProfileTab: undefined;
};

const Tab = createBottomTabNavigator<MainTabParamList>();

function LiveIndicator() {
  const { theme } = useTheme();
  const { data: liveMatches } = useQuery<Match[]>({
    queryKey: ["/api/matches/live"],
  });

  const hasLiveMatches = liveMatches && liveMatches.length > 0;

  if (!hasLiveMatches) {
    return null;
  }

  return (
    <View
      style={[
        styles.liveIndicator,
        { backgroundColor: theme.live },
      ]}
    />
  );
}

export default function MainTabNavigator() {
  const { theme, isDark } = useTheme();

  return (
    <Tab.Navigator
      initialRouteName="ScheduleTab"
      screenOptions={{
        tabBarActiveTintColor: theme.tabIconSelected,
        tabBarInactiveTintColor: theme.tabIconDefault,
        tabBarStyle: {
          position: "absolute",
          backgroundColor: Platform.select({
            ios: "transparent",
            android: theme.backgroundRoot,
          }),
          borderTopWidth: 0,
          elevation: 0,
        },
        tabBarBackground: () =>
          Platform.OS === "ios" ? (
            <BlurView
              intensity={100}
              tint={isDark ? "dark" : "light"}
              style={StyleSheet.absoluteFill}
            />
          ) : null,
        headerShown: false,
      }}
    >
      <Tab.Screen
        name="PlayersTab"
        component={PlayersStackNavigator}
        options={{
          title: "Players",
          tabBarIcon: ({ color, size }) => (
            <Feather name="users" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="LiveTab"
        component={LiveStackNavigator}
        options={{
          title: "Live",
          tabBarIcon: ({ color, size }) => (
            <View>
              <Feather name="radio" size={size} color={color} />
              <LiveIndicator />
            </View>
          ),
        }}
      />
      <Tab.Screen
        name="ScheduleTab"
        component={ScheduleStackNavigator}
        options={{
          title: "Schedule",
          tabBarIcon: ({ color, size }) => (
            <Feather name="calendar" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={ProfileStackNavigator}
        options={{
          title: "Profile",
          tabBarIcon: ({ color, size }) => (
            <Feather name="user" size={size} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  liveIndicator: {
    position: "absolute",
    top: -2,
    right: -2,
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
