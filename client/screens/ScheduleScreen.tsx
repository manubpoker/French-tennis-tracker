import React, { useState, useMemo } from "react";
import { FlatList, View, StyleSheet, RefreshControl, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useQuery } from "@tanstack/react-query";

import { MatchCard } from "@/components/MatchCard";
import { LoadingState } from "@/components/LoadingState";
import { EmptyState } from "@/components/EmptyState";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import { ScheduleStackParamList } from "@/navigation/ScheduleStackNavigator";
import { Match } from "@shared/types/tennis";

type NavigationProp = NativeStackNavigationProp<ScheduleStackParamList>;

type FilterOption = "today" | "week" | "month";

export default function ScheduleScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<FilterOption>("week");

  const { data: upcomingMatches, isLoading, refetch } = useQuery<Match[]>({
    queryKey: ["/api/matches/upcoming"],
  });

  const filteredMatches = useMemo(() => {
    if (!upcomingMatches) return [];
    const now = new Date();
    const filterDate = new Date();

    switch (filter) {
      case "today":
        filterDate.setDate(now.getDate() + 1);
        break;
      case "week":
        filterDate.setDate(now.getDate() + 7);
        break;
      case "month":
        filterDate.setMonth(now.getMonth() + 1);
        break;
    }

    return upcomingMatches.filter((match) => {
      const matchDate = new Date(match.date);
      return matchDate >= now && matchDate <= filterDate;
    });
  }, [upcomingMatches, filter]);

  const groupedMatches = useMemo(() => {
    const groups: { [date: string]: Match[] } = {};
    filteredMatches.forEach((match) => {
      const dateKey = new Date(match.date).toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
      });
      if (!groups[dateKey]) {
        groups[dateKey] = [];
      }
      groups[dateKey].push(match);
    });
    return Object.entries(groups);
  }, [filteredMatches]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const handleMatchPress = (matchId: string) => {
    navigation.navigate("MatchDetail", { matchId });
  };

  const FilterButton = ({
    option,
    label,
  }: {
    option: FilterOption;
    label: string;
  }) => (
    <Pressable
      onPress={() => setFilter(option)}
      style={[
        styles.filterButton,
        {
          backgroundColor:
            filter === option ? theme.primary : theme.backgroundDefault,
        },
      ]}
    >
      <ThemedText
        style={[
          styles.filterText,
          { color: filter === option ? "#FFFFFF" : theme.text },
        ]}
      >
        {label}
      </ThemedText>
    </Pressable>
  );

  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
        <View style={{ height: headerHeight + Spacing.xl }} />
        <View style={styles.filterContainer}>
          <FilterButton option="today" label="Today" />
          <FilterButton option="week" label="This Week" />
          <FilterButton option="month" label="This Month" />
        </View>
        <LoadingState count={4} />
      </View>
    );
  }

  return (
    <FlatList
      style={[styles.container, { backgroundColor: theme.backgroundRoot }]}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: headerHeight + Spacing.xl,
          paddingBottom: tabBarHeight + Spacing.xl,
        },
      ]}
      scrollIndicatorInsets={{ bottom: insets.bottom }}
      data={groupedMatches}
      keyExtractor={(item) => item[0]}
      ListHeaderComponent={
        <View style={styles.filterContainer}>
          <FilterButton option="today" label="Today" />
          <FilterButton option="week" label="This Week" />
          <FilterButton option="month" label="This Month" />
        </View>
      }
      renderItem={({ item }) => (
        <View style={styles.dateGroup}>
          <ThemedText style={[styles.dateHeader, { color: theme.textSecondary }]}>
            {item[0]}
          </ThemedText>
          {item[1].map((match) => (
            <MatchCard
              key={match.id}
              match={match}
              onPress={() => handleMatchPress(match.id)}
            />
          ))}
        </View>
      )}
      ListEmptyComponent={
        <EmptyState
          image={require("../../assets/images/empty-schedule.png")}
          title="No upcoming matches"
          subtitle="Scheduled matches featuring French players will appear here"
        />
      }
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
      }
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.lg,
    flexGrow: 1,
  },
  filterContainer: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
    paddingHorizontal: Spacing.lg,
  },
  filterButton: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
  },
  filterText: {
    fontSize: 14,
    fontWeight: "600",
  },
  dateGroup: {
    marginBottom: Spacing.lg,
  },
  dateHeader: {
    fontSize: 13,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: Spacing.md,
  },
});
