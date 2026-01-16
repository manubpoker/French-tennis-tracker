import React from "react";
import { ScrollView, View, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRoute, RouteProp } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";

import { ThemedText } from "@/components/ThemedText";
import { StatCard } from "@/components/StatCard";
import { LoadingState } from "@/components/LoadingState";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import { Match, formatScore } from "@shared/types/tennis";

type RouteType = RouteProp<{ MatchDetail: { matchId: string } }, "MatchDetail">;

function PlayerHeader({
  name,
  ranking,
  isFrench,
  isWinner,
  score,
}: {
  name: string;
  ranking: number;
  isFrench: boolean;
  isWinner?: boolean;
  score?: string;
}) {
  const { theme } = useTheme();

  return (
    <View style={styles.playerHeader}>
      <View style={styles.playerInfo}>
        {isFrench ? (
          <View style={[styles.flagBadge, { backgroundColor: theme.primary }]}>
            <ThemedText style={styles.flagText}>FR</ThemedText>
          </View>
        ) : null}
        <View>
          <ThemedText
            type="h3"
            style={[isWinner === false && styles.loserText]}
          >
            {name}
          </ThemedText>
          <ThemedText style={[styles.ranking, { color: theme.textSecondary }]}>
            ATP #{ranking}
          </ThemedText>
        </View>
      </View>
      {score ? (
        <ThemedText
          type="h2"
          style={[
            styles.scoreText,
            isWinner === false && styles.loserText,
          ]}
        >
          {score}
        </ThemedText>
      ) : null}
    </View>
  );
}

function StatRow({
  label,
  value1,
  value2,
  highlight1,
  highlight2,
}: {
  label: string;
  value1: string | number;
  value2: string | number;
  highlight1?: boolean;
  highlight2?: boolean;
}) {
  const { theme } = useTheme();

  return (
    <View style={styles.statRow}>
      <ThemedText
        style={[
          styles.statValue,
          highlight1 && { color: theme.primary, fontWeight: "700" },
        ]}
      >
        {value1}
      </ThemedText>
      <ThemedText style={[styles.statLabel, { color: theme.textSecondary }]}>
        {label}
      </ThemedText>
      <ThemedText
        style={[
          styles.statValue,
          highlight2 && { color: theme.primary, fontWeight: "700" },
        ]}
      >
        {value2}
      </ThemedText>
    </View>
  );
}

export default function MatchDetailScreen() {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const route = useRoute<RouteType>();
  const { matchId } = route.params;

  const { data: match, isLoading } = useQuery<Match>({
    queryKey: ["/api/matches", matchId],
  });

  if (isLoading || !match) {
    return (
      <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
        <LoadingState count={4} />
      </View>
    );
  }

  const isLive = match.status === "live";
  const isCompleted = match.status === "completed";
  const score = match.score ? formatScore(match.score) : "";

  const getSurfaceColor = (surface: string) => {
    switch (surface) {
      case "Clay":
        return "#D97706";
      case "Grass":
        return "#16A34A";
      case "Hard":
        return "#2563EB";
      default:
        return theme.textTertiary;
    }
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.backgroundRoot }]}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + Spacing.xl },
      ]}
    >
      <View
        style={[
          styles.matchHeader,
          { backgroundColor: theme.backgroundDefault },
        ]}
      >
        <View style={styles.tournamentRow}>
          <ThemedText type="h4">{match.tournamentName}</ThemedText>
          <View
            style={[
              styles.surfaceBadge,
              { backgroundColor: getSurfaceColor(match.surface) },
            ]}
          >
            <ThemedText style={styles.surfaceText}>{match.surface}</ThemedText>
          </View>
        </View>
        <ThemedText style={[styles.round, { color: theme.textSecondary }]}>
          {match.round}
        </ThemedText>

        {isLive ? (
          <View style={[styles.liveIndicator, { backgroundColor: theme.live }]}>
            <ThemedText style={styles.liveText}>LIVE</ThemedText>
          </View>
        ) : null}
      </View>

      <View style={styles.playersSection}>
        <PlayerHeader
          name={match.player1.name}
          ranking={match.player1.ranking}
          isFrench={match.player1.isFrench}
          isWinner={isCompleted ? match.player1.isWinner : undefined}
          score={isCompleted || isLive ? score.split(" ")[0] : undefined}
        />
        <View style={[styles.divider, { backgroundColor: theme.border }]} />
        <PlayerHeader
          name={match.player2.name}
          ranking={match.player2.ranking}
          isFrench={match.player2.isFrench}
          isWinner={isCompleted ? match.player2.isWinner : undefined}
        />
      </View>

      {match.score ? (
        <View style={styles.section}>
          <ThemedText type="h4" style={styles.sectionTitle}>
            Set-by-Set Score
          </ThemedText>
          <View style={styles.setsContainer}>
            {match.score.sets.map((set, index) => (
              <View
                key={index}
                style={[
                  styles.setCard,
                  { backgroundColor: theme.backgroundDefault },
                ]}
              >
                <ThemedText style={[styles.setLabel, { color: theme.textTertiary }]}>
                  Set {index + 1}
                </ThemedText>
                <ThemedText type="h3" style={styles.setScore}>
                  {set.player1Games} - {set.player2Games}
                </ThemedText>
                {set.tiebreak ? (
                  <ThemedText style={[styles.tiebreak, { color: theme.textSecondary }]}>
                    TB: {set.tiebreak.player1Points}-{set.tiebreak.player2Points}
                  </ThemedText>
                ) : null}
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {match.liveStats ? (
        <View style={styles.section}>
          <ThemedText type="h4" style={styles.sectionTitle}>
            Match Statistics
          </ThemedText>
          <View
            style={[
              styles.statsCard,
              { backgroundColor: theme.backgroundDefault },
            ]}
          >
            <StatRow
              label="Aces"
              value1={match.liveStats.aces.player1}
              value2={match.liveStats.aces.player2}
              highlight1={match.liveStats.aces.player1 > match.liveStats.aces.player2}
              highlight2={match.liveStats.aces.player2 > match.liveStats.aces.player1}
            />
            <StatRow
              label="Double Faults"
              value1={match.liveStats.doubleFaults.player1}
              value2={match.liveStats.doubleFaults.player2}
            />
            <StatRow
              label="1st Serve %"
              value1={`${match.liveStats.firstServePercentage.player1}%`}
              value2={`${match.liveStats.firstServePercentage.player2}%`}
              highlight1={
                match.liveStats.firstServePercentage.player1 >
                match.liveStats.firstServePercentage.player2
              }
              highlight2={
                match.liveStats.firstServePercentage.player2 >
                match.liveStats.firstServePercentage.player1
              }
            />
            <StatRow
              label="Winners"
              value1={match.liveStats.winners.player1}
              value2={match.liveStats.winners.player2}
              highlight1={match.liveStats.winners.player1 > match.liveStats.winners.player2}
              highlight2={match.liveStats.winners.player2 > match.liveStats.winners.player1}
            />
            <StatRow
              label="Unforced Errors"
              value1={match.liveStats.unforcedErrors.player1}
              value2={match.liveStats.unforcedErrors.player2}
            />
            <StatRow
              label="Break Points"
              value1={match.liveStats.breakPointsConverted.player1}
              value2={match.liveStats.breakPointsConverted.player2}
            />
          </View>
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
  matchHeader: {
    padding: Spacing.xl,
    marginHorizontal: Spacing.lg,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.xl,
  },
  tournamentRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.xs,
  },
  surfaceBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.xs,
  },
  surfaceText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "600",
  },
  round: {
    fontSize: 14,
  },
  liveIndicator: {
    position: "absolute",
    top: Spacing.md,
    right: Spacing.md,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.xs,
  },
  liveText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
  playersSection: {
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.xl,
  },
  playerHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: Spacing.lg,
  },
  playerInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  flagBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  flagText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
  ranking: {
    fontSize: 13,
    marginTop: 2,
  },
  scoreText: {
    fontVariant: ["tabular-nums"],
  },
  loserText: {
    opacity: 0.5,
  },
  divider: {
    height: 1,
  },
  section: {
    marginBottom: Spacing.xl,
    paddingHorizontal: Spacing.lg,
  },
  sectionTitle: {
    marginBottom: Spacing.md,
  },
  setsContainer: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  setCard: {
    flex: 1,
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    alignItems: "center",
  },
  setLabel: {
    fontSize: 11,
    fontWeight: "500",
    textTransform: "uppercase",
    marginBottom: Spacing.xs,
  },
  setScore: {
    fontVariant: ["tabular-nums"],
  },
  tiebreak: {
    fontSize: 12,
    marginTop: Spacing.xs,
  },
  statsCard: {
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
  },
  statRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: Spacing.md,
  },
  statValue: {
    fontSize: 16,
    fontWeight: "600",
    width: 60,
    textAlign: "center",
    fontVariant: ["tabular-nums"],
  },
  statLabel: {
    fontSize: 14,
    flex: 1,
    textAlign: "center",
  },
});
