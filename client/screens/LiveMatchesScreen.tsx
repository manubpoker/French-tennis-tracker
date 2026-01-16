import React, { useState, useEffect } from "react";
import { FlatList, View, StyleSheet, RefreshControl } from "react-native";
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
import { Spacing } from "@/constants/theme";
import { LiveStackParamList } from "@/navigation/LiveStackNavigator";
import { Match } from "@shared/types/tennis";

type NavigationProp = NativeStackNavigationProp<LiveStackParamList>;

export default function LiveMatchesScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const [refreshing, setRefreshing] = useState(false);

  const { data: liveMatches, isLoading, refetch } = useQuery<Match[]>({
    queryKey: ["/api/matches/live"],
    refetchInterval: 30000,
  });

  const handleRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const handleMatchPress = (matchId: string) => {
    navigation.navigate("MatchDetail", { matchId });
  };

  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
        <View style={{ height: headerHeight + Spacing.xl }} />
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
      data={liveMatches}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={
        liveMatches && liveMatches.length > 0 ? (
          <View style={styles.header}>
            <ThemedText style={[styles.subtitle, { color: theme.textSecondary }]}>
              Auto-refreshes every 30 seconds
            </ThemedText>
          </View>
        ) : null
      }
      renderItem={({ item }) => (
        <MatchCard match={item} onPress={() => handleMatchPress(item.id)} />
      )}
      ListEmptyComponent={
        <EmptyState
          image={require("../../assets/images/empty-live.png")}
          title="No live matches"
          subtitle="When French players are competing, their matches will appear here"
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
  header: {
    marginBottom: Spacing.lg,
  },
  subtitle: {
    fontSize: 13,
  },
});
