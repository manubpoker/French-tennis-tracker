import React, { useState, useMemo } from "react";
import { FlatList, View, StyleSheet, RefreshControl } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useQuery } from "@tanstack/react-query";

import { PlayerCard } from "@/components/PlayerCard";
import { SearchBar } from "@/components/SearchBar";
import { LoadingState } from "@/components/LoadingState";
import { EmptyState } from "@/components/EmptyState";
import { useTheme } from "@/hooks/useTheme";
import { Spacing } from "@/constants/theme";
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

  const { data: players, isLoading, refetch } = useQuery<Player[]>({
    queryKey: ["/api/players"],
  });

  const filteredPlayers = useMemo(() => {
    if (!players) return [];
    if (!searchQuery.trim()) return players;
    const query = searchQuery.toLowerCase();
    return players.filter(
      (player) =>
        player.name.toLowerCase().includes(query) ||
        player.firstName.toLowerCase().includes(query) ||
        player.lastName.toLowerCase().includes(query)
    );
  }, [players, searchQuery]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const handlePlayerPress = (playerId: string) => {
    navigation.navigate("PlayerDetail", { playerId });
  };

  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
        <View style={{ height: headerHeight + Spacing.xl }} />
        <View style={styles.searchContainer}>
          <SearchBar
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search French players..."
          />
        </View>
        <LoadingState count={6} />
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
        <View style={styles.searchContainer}>
          <SearchBar
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search French players..."
          />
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
              : "French players in the ATP top 200 will appear here"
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
    paddingHorizontal: Spacing.lg,
  },
});
