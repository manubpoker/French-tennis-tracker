import React, { useState } from "react";
import { ScrollView, View, StyleSheet, Pressable, Linking } from "react-native";
import { Image } from "expo-image";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRoute, RouteProp, useNavigation } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { Feather } from "@expo/vector-icons";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";

import { ThemedText } from "@/components/ThemedText";
import { StatCard } from "@/components/StatCard";
import { MatchCard } from "@/components/MatchCard";
import { LoadingState } from "@/components/LoadingState";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import { PlayersStackParamList } from "@/navigation/PlayersStackNavigator";
import { Player, getRankingTier } from "@shared/types/tennis";
import { getFullAssetUrl, formatTwitterHandle, getTwitterUrl, getInstagramUrl } from "@/lib/assets";

type RouteType = RouteProp<PlayersStackParamList, "PlayerDetail">;
type NavigationProp = NativeStackNavigationProp<PlayersStackParamList>;

export default function PlayerDetailScreen() {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const route = useRoute<RouteType>();
  const navigation = useNavigation<NavigationProp>();
  const { playerId } = route.params;
  const [imageError, setImageError] = useState(false);

  const { data: player, isLoading } = useQuery<Player>({
    queryKey: ["/api/players", playerId],
  });

  if (isLoading || !player) {
    return (
      <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
        <LoadingState count={4} />
      </View>
    );
  }

  const rankingTier = getRankingTier(player.ranking);
  const rankColor =
    rankingTier === "top10"
      ? theme.rankGold
      : rankingTier === "top50"
      ? theme.rankSilver
      : theme.rankBronze;

  const stats = player.statistics || {
    ytdWins: 0,
    ytdLosses: 0,
    ytdTitles: 0,
    careerWins: 0,
    careerLosses: 0,
    careerTitles: 0,
    careerHighRanking: player.ranking,
    careerHighRankingDate: "",
    currentStreak: { type: "W" as const, count: 0 },
  };

  const winRate = stats.ytdWins + stats.ytdLosses > 0
    ? Math.round((stats.ytdWins / (stats.ytdWins + stats.ytdLosses)) * 100)
    : 0;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.backgroundRoot }]}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + Spacing.xl },
      ]}
    >
      <View style={[styles.header, { backgroundColor: theme.backgroundDefault }]}>
        {player.imageUrl && !imageError ? (
          <View style={styles.imageContainer}>
            <Image
              source={{ uri: getFullAssetUrl(player.imageUrl) }}
              style={styles.playerImage}
              contentFit="cover"
              onError={() => setImageError(true)}
            />
            <View style={[styles.rankOverlay, { backgroundColor: rankColor }]}>
              <ThemedText style={styles.rankOverlayNumber}>{player.ranking}</ThemedText>
              <ThemedText style={styles.rankOverlayLabel}>ATP</ThemedText>
            </View>
          </View>
        ) : (
          <View style={[styles.rankBadge, { backgroundColor: rankColor }]}>
            <ThemedText style={styles.rankNumber}>{player.ranking}</ThemedText>
            <ThemedText style={styles.rankLabel}>ATP</ThemedText>
          </View>
        )}
        <View style={styles.headerInfo}>
          <ThemedText type="h2">{player.name}</ThemedText>
          <View style={styles.flagRow}>
            <View style={[styles.flagBadge, { backgroundColor: theme.primary }]}>
              <ThemedText style={styles.flagText}>FRA</ThemedText>
            </View>
            {(player.age || player.height || player.plays) ? (
              <ThemedText style={[styles.details, { color: theme.textSecondary }]}>
                {[
                  player.age ? `Age ${player.age}` : null,
                  player.height,
                  player.plays,
                ].filter(Boolean).join(" | ")}
              </ThemedText>
            ) : null}
          </View>
          <ThemedText style={[styles.points, { color: theme.textSecondary }]}>
            {player.points.toLocaleString()} ranking points
          </ThemedText>
          {(player.twitterHandle || player.instagramHandle) ? (
            <View style={styles.socialLinks}>
              {player.twitterHandle ? (
                <Pressable
                  style={[styles.socialButton, { backgroundColor: theme.backgroundElevated }]}
                  onPress={() => Linking.openURL(getTwitterUrl(player.twitterHandle))}
                >
                  <Feather name="twitter" size={16} color={theme.textDefault} />
                  <ThemedText style={[styles.socialText, { color: theme.textDefault }]}>
                    {formatTwitterHandle(player.twitterHandle)}
                  </ThemedText>
                </Pressable>
              ) : null}
              {player.instagramHandle ? (
                <Pressable
                  style={[styles.socialButton, { backgroundColor: theme.backgroundElevated }]}
                  onPress={() => Linking.openURL(getInstagramUrl(player.instagramHandle))}
                >
                  <Feather name="instagram" size={16} color={theme.textDefault} />
                  <ThemedText style={[styles.socialText, { color: theme.textDefault }]}>
                    @{player.instagramHandle}
                  </ThemedText>
                </Pressable>
              ) : null}
            </View>
          ) : null}
        </View>
      </View>

      <View style={styles.section}>
        <ThemedText type="h4" style={styles.sectionTitle}>
          2025 Season
        </ThemedText>
        <View style={styles.statsGrid}>
          <StatCard
            label="Wins"
            value={stats.ytdWins}
            subtitle={`${winRate}% win rate`}
            highlight
          />
          <StatCard label="Losses" value={stats.ytdLosses} />
          <StatCard label="Titles" value={stats.ytdTitles} />
        </View>
      </View>

      <View style={styles.section}>
        <ThemedText type="h4" style={styles.sectionTitle}>
          Career Highlights
        </ThemedText>
        <View style={styles.statsGrid}>
          <StatCard
            label="Best Ranking"
            value={stats.careerHighRanking}
            subtitle={stats.careerHighRankingDate || "Current"}
          />
          <StatCard
            label="Career Titles"
            value={stats.careerTitles}
          />
        </View>
        <View style={[styles.statsGrid, { marginTop: Spacing.md }]}>
          <StatCard
            label="Career Wins"
            value={stats.careerWins}
          />
          <StatCard
            label="Career Losses"
            value={stats.careerLosses}
          />
        </View>
      </View>

      {(player.recentMatches?.length ?? 0) > 0 ? (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <ThemedText type="h4" style={styles.sectionTitle}>
              Recent Matches
            </ThemedText>
            <View
              style={[
                styles.streakBadge,
                {
                  backgroundColor:
                    stats.currentStreak.type === "W"
                      ? theme.success
                      : theme.secondary,
                },
              ]}
            >
              <ThemedText style={styles.streakText}>
                {stats.currentStreak.type}
                {stats.currentStreak.count}
              </ThemedText>
            </View>
          </View>
          {player.recentMatches.slice(0, 5).map((match) => (
            <MatchCard
              key={match.id}
              match={match}
              onPress={() => {}}
              showLiveIndicator={false}
            />
          ))}
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingTop: Spacing.lg,
  },
  header: {
    flexDirection: "row",
    padding: Spacing.xl,
    marginHorizontal: Spacing.lg,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.xl,
  },
  imageContainer: {
    width: 80,
    height: 80,
    marginRight: Spacing.lg,
    position: "relative",
  },
  playerImage: {
    width: 80,
    height: 80,
    borderRadius: BorderRadius.md,
  },
  rankOverlay: {
    position: "absolute",
    bottom: -6,
    right: -6,
    minWidth: 32,
    height: 32,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },
  rankOverlayNumber: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  rankOverlayLabel: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 8,
    fontWeight: "600",
  },
  rankBadge: {
    width: 80,
    height: 80,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.lg,
  },
  rankNumber: {
    color: "#FFFFFF",
    fontSize: 28,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  rankLabel: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 11,
    fontWeight: "600",
  },
  headerInfo: {
    flex: 1,
    justifyContent: "center",
  },
  flagRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: Spacing.xs,
    gap: Spacing.sm,
  },
  flagBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  flagText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
  details: {
    fontSize: 13,
  },
  points: {
    fontSize: 14,
    marginTop: Spacing.xs,
  },
  socialLinks: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  socialButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
    borderRadius: BorderRadius.sm,
  },
  socialText: {
    fontSize: 12,
    fontWeight: "500",
  },
  section: {
    marginBottom: Spacing.xl,
    paddingHorizontal: Spacing.lg,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    marginBottom: Spacing.md,
  },
  statsGrid: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  streakBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.xs,
  },
  streakText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
});
