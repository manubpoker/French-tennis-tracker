import React, { useState, useMemo } from "react";
import { FlatList, View, StyleSheet, RefreshControl, Pressable, Linking } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useQuery } from "@tanstack/react-query";
import { Feather } from "@expo/vector-icons";

import { MatchCard } from "@/components/MatchCard";
import { LoadingState } from "@/components/LoadingState";
import { EmptyState } from "@/components/EmptyState";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import { ScheduleStackParamList } from "@/navigation/ScheduleStackNavigator";
import { Match, Article } from "@shared/types/tennis";

type NavigationProp = NativeStackNavigationProp<ScheduleStackParamList>;

type FilterOption = "today" | "week" | "month";

function ArticleItem({ article }: { article: Article }) {
  const { theme } = useTheme();

  const handlePress = () => {
    if (article.url) {
      Linking.openURL(article.url);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  return (
    <Pressable
      onPress={handlePress}
      style={[styles.articleItem, { backgroundColor: theme.backgroundElevated }]}
    >
      <View style={styles.articleContent}>
        <View style={styles.articleHeader}>
          <ThemedText style={[styles.articleSource, { color: theme.primary }]}>
            {article.source}
          </ThemedText>
          <ThemedText style={[styles.articleDate, { color: theme.textTertiary }]}>
            {formatDate(article.publishedAt)}
          </ThemedText>
        </View>
        <ThemedText style={styles.articleTitle} numberOfLines={2}>
          {article.title}
        </ThemedText>
        {article.snippet ? (
          <ThemedText 
            style={[styles.articleSnippet, { color: theme.textSecondary }]} 
            numberOfLines={2}
          >
            {article.snippet}
          </ThemedText>
        ) : null}
      </View>
      <Feather name="external-link" size={16} color={theme.textTertiary} />
    </Pressable>
  );
}

function MatchWithArticles({ 
  match, 
  onMatchPress 
}: { 
  match: Match; 
  onMatchPress: (id: string) => void;
}) {
  const { theme } = useTheme();
  const [showArticles, setShowArticles] = useState(false);
  const hasArticles = match.articles && match.articles.length > 0;

  return (
    <View style={styles.matchWithArticles}>
      <MatchCard match={match} onPress={() => onMatchPress(match.id)} />
      {hasArticles ? (
        <View style={styles.articlesSection}>
          <Pressable
            onPress={() => setShowArticles(!showArticles)}
            style={[styles.articlesToggle, { backgroundColor: theme.backgroundDefault }]}
          >
            <View style={styles.articlesToggleLeft}>
              <Feather name="file-text" size={14} color={theme.textSecondary} />
              <ThemedText style={[styles.articlesToggleText, { color: theme.textSecondary }]}>
                {match.articles!.length} article{match.articles!.length > 1 ? 's' : ''}
              </ThemedText>
            </View>
            <Feather 
              name={showArticles ? "chevron-up" : "chevron-down"} 
              size={16} 
              color={theme.textTertiary} 
            />
          </Pressable>
          {showArticles ? (
            <View style={styles.articlesList}>
              {match.articles!.map((article, index) => (
                <ArticleItem key={`${match.id}-article-${index}`} article={article} />
              ))}
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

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
            <MatchWithArticles
              key={match.id}
              match={match}
              onMatchPress={handleMatchPress}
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
  matchWithArticles: {
    marginBottom: Spacing.sm,
  },
  articlesSection: {
    marginTop: -Spacing.sm,
    marginBottom: Spacing.md,
  },
  articlesToggle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
    marginHorizontal: Spacing.xs,
  },
  articlesToggleLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  articlesToggleText: {
    fontSize: 13,
    fontWeight: "500",
  },
  articlesList: {
    marginTop: Spacing.sm,
    gap: Spacing.sm,
    paddingHorizontal: Spacing.xs,
  },
  articleItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
    gap: Spacing.md,
  },
  articleContent: {
    flex: 1,
  },
  articleHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginBottom: 4,
  },
  articleSource: {
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  articleDate: {
    fontSize: 11,
  },
  articleTitle: {
    fontSize: 14,
    fontWeight: "600",
    lineHeight: 18,
    marginBottom: 4,
  },
  articleSnippet: {
    fontSize: 12,
    lineHeight: 16,
  },
});
