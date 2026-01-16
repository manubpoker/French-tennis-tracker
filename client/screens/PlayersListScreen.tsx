import React, { useState, useMemo } from "react";
import { FlatList, View, StyleSheet, RefreshControl, Pressable, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useQuery } from "@tanstack/react-query";
import { Feather } from "@expo/vector-icons";

import { PlayerCard } from "@/components/PlayerCard";
import { SearchBar } from "@/components/SearchBar";
import { LoadingState } from "@/components/LoadingState";
import { EmptyState } from "@/components/EmptyState";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import { PlayersStackParamList } from "@/navigation/PlayersStackNavigator";
import { Player } from "@shared/types/tennis";

type NavigationProp = NativeStackNavigationProp<PlayersStackParamList>;

export default function PlayersListScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const [searchQuery, setSearchQuery] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const { data: players, isLoading, error, refetch, isFetching } = useQuery<Player[] | { status: string; message: string }>({
    queryKey: ["/api/players"],
    retry: 3,
    retryDelay: 5000,
    staleTime: 30 * 1000,
    refetchInterval: (query) => {
      const data = query.state.data;
      if (data && !Array.isArray(data) && data.status === "loading") {
        return 5000;
      }
      return false;
    },
  });

  const isDataLoading = !Array.isArray(players) && players?.status === "loading";
  const actualPlayers = Array.isArray(players) ? players : [];

  const filteredPlayers = useMemo(() => {
    if (!actualPlayers || actualPlayers.length === 0) return [];
    if (!searchQuery.trim()) return actualPlayers;
    const query = searchQuery.toLowerCase();
    return actualPlayers.filter(
      (player) =>
        player.name.toLowerCase().includes(query) ||
        player.firstName.toLowerCase().includes(query) ||
        player.lastName.toLowerCase().includes(query)
    );
  }, [actualPlayers, searchQuery]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const handlePlayerPress = (playerId: string) => {
    navigation.navigate("PlayerDetail", { playerId });
  };

  if (isLoading || isDataLoading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
        <View style={{ height: headerHeight + Spacing.xl }} />
        <View style={styles.loadingHeader}>
          <ActivityIndicator size="small" color={theme.primary} />
          <ThemedText style={[styles.loadingText, { color: theme.textSecondary }]}>
            {isDataLoading ? "AI is researching ATP data... (2-3 min)" : "Fetching real-time ATP data..."}
          </ThemedText>
        </View>
        <LoadingState count={6} />
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
        <View style={{ height: headerHeight + Spacing.xl }} />
        <View style={styles.errorContainer}>
          <View style={[styles.errorIcon, { backgroundColor: theme.secondary }]}>
            <Feather name="alert-circle" size={32} color="#FFFFFF" />
          </View>
          <ThemedText type="h3" style={styles.errorTitle}>
            Unable to Load Data
          </ThemedText>
          <ThemedText style={[styles.errorMessage, { color: theme.textSecondary }]}>
            {error instanceof Error ? error.message : "Failed to fetch tennis data"}
          </ThemedText>
          <Pressable
            onPress={() => refetch()}
            style={[styles.retryButton, { backgroundColor: theme.primary }]}
          >
            <Feather name="refresh-cw" size={18} color="#FFFFFF" />
            <ThemedText style={styles.retryText}>Try Again</ThemedText>
          </Pressable>
        </View>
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
      data={filteredPlayers}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={
        <View>
          <View style={styles.searchContainer}>
            <SearchBar
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search French players..."
            />
          </View>
          {isFetching && !refreshing ? (
            <View style={styles.fetchingIndicator}>
              <ActivityIndicator size="small" color={theme.primary} />
              <ThemedText style={[styles.fetchingText, { color: theme.textSecondary }]}>
                Updating...
              </ThemedText>
            </View>
          ) : null}
        </View>
      }
      renderItem={({ item }) => (
        <PlayerCard player={item} onPress={() => handlePlayerPress(item.id)} />
      )}
      ListEmptyComponent={
        <EmptyState
          image={require("../../assets/images/empty-players.png")}
          title="No players found"
          subtitle={
            searchQuery
              ? "Try adjusting your search"
              : "Go to Profile and tap 'Deep Research Refresh' to fetch ATP data"
          }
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
  },
  searchContainer: {
    marginBottom: Spacing.lg,
  },
  loadingHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.lg,
  },
  loadingText: {
    fontSize: 14,
  },
  fetchingIndicator: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  fetchingText: {
    fontSize: 13,
  },
  errorContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Spacing["2xl"],
  },
  errorIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.xl,
  },
  errorTitle: {
    textAlign: "center",
    marginBottom: Spacing.sm,
  },
  errorMessage: {
    textAlign: "center",
    fontSize: 15,
    marginBottom: Spacing.xl,
  },
  retryButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.xl,
    borderRadius: BorderRadius.md,
  },
  retryText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
  },
});
