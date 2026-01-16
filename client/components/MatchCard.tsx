import React, { useEffect } from "react";
import { StyleSheet, View, Pressable } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withRepeat,
  withTiming,
  Easing,
} from "react-native-reanimated";
import { Feather } from "@expo/vector-icons";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import { Match, formatScore } from "@shared/types/tennis";

interface MatchCardProps {
  match: Match;
  onPress: () => void;
  showLiveIndicator?: boolean;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function LiveIndicator() {
  const { theme } = useTheme();
  const opacity = useSharedValue(1);

  useEffect(() => {
    opacity.value = withRepeat(
      withTiming(0.4, { duration: 800, easing: Easing.inOut(Easing.ease) }),
      -1,
      true
    );
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <View style={styles.liveContainer}>
      <Animated.View
        style={[styles.liveDot, { backgroundColor: theme.live }, animatedStyle]}
      />
      <ThemedText style={[styles.liveText, { color: theme.live }]}>
        LIVE
      </ThemedText>
    </View>
  );
}

function PlayerRow({
  name,
  countryCode,
  ranking,
  isFrench,
  isWinner,
  score,
  isServing,
}: {
  name: string;
  countryCode: string;
  ranking: number;
  isFrench: boolean;
  isWinner?: boolean;
  score?: string;
  isServing?: boolean;
}) {
  const { theme } = useTheme();

  return (
    <View style={styles.playerRow}>
      <View style={styles.playerInfo}>
        {isFrench ? (
          <View style={[styles.flagBadge, { backgroundColor: theme.primary }]}>
            <ThemedText style={styles.flagText}>FR</ThemedText>
          </View>
        ) : null}
        <ThemedText
          style={[
            styles.playerName,
            isWinner && styles.winnerName,
            !isWinner && isWinner !== undefined && styles.loserName,
          ]}
        >
          {name}
        </ThemedText>
        {isServing ? (
          <View style={[styles.servingDot, { backgroundColor: theme.success }]} />
        ) : null}
      </View>
      <View style={styles.scoreSection}>
        <ThemedText style={[styles.ranking, { color: theme.textTertiary }]}>
          ({ranking})
        </ThemedText>
        {score ? (
          <ThemedText
            style={[
              styles.score,
              isWinner && styles.winnerScore,
              !isWinner && isWinner !== undefined && styles.loserScore,
            ]}
          >
            {score}
          </ThemedText>
        ) : null}
      </View>
    </View>
  );
}

export function MatchCard({ match, onPress, showLiveIndicator = true }: MatchCardProps) {
  const { theme } = useTheme();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.98, { damping: 15, stiffness: 150 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 15, stiffness: 150 });
  };

  const isLive = match.status === "live";
  const isCompleted = match.status === "completed";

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

  const formatMatchDate = (dateString: string) => {
    const date = new Date(dateString);
    if (isLive) return "";
    if (isCompleted) {
      return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    }
    return date.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
  };

  const getScoreDisplay = () => {
    if (!match.score) return { p1: "", p2: "" };
    return {
      p1: formatScore(match.score),
      p2: "",
    };
  };

  const scoreDisplay = getScoreDisplay();

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[
        styles.card,
        {
          backgroundColor: theme.backgroundDefault,
          borderColor: isLive ? theme.live : theme.cardBorder,
          borderWidth: isLive ? 2 : 1,
        },
        animatedStyle,
      ]}
    >
      <View style={styles.header}>
        <View style={styles.tournamentInfo}>
          <ThemedText style={[styles.tournament, { color: theme.textSecondary }]}>
            {match.tournamentName}
          </ThemedText>
          <View style={[styles.surfaceBadge, { backgroundColor: getSurfaceColor(match.surface) }]}>
            <ThemedText style={styles.surfaceText}>{match.surface}</ThemedText>
          </View>
        </View>
        <View style={styles.headerRight}>
          {isLive && showLiveIndicator ? (
            <LiveIndicator />
          ) : (
            <ThemedText style={[styles.time, { color: theme.textTertiary }]}>
              {formatMatchDate(match.date)}
            </ThemedText>
          )}
        </View>
      </View>

      <View style={styles.matchContent}>
        <PlayerRow
          name={match.player1.name}
          countryCode={match.player1.countryCode}
          ranking={match.player1.ranking}
          isFrench={match.player1.isFrench}
          isWinner={isCompleted ? match.player1.isWinner : undefined}
          score={isCompleted || isLive ? scoreDisplay.p1 : undefined}
          isServing={isLive && match.score?.currentGame?.server === "player1"}
        />
        <PlayerRow
          name={match.player2.name}
          countryCode={match.player2.countryCode}
          ranking={match.player2.ranking}
          isFrench={match.player2.isFrench}
          isWinner={isCompleted ? match.player2.isWinner : undefined}
          isServing={isLive && match.score?.currentGame?.server === "player2"}
        />
      </View>

      <View style={styles.footer}>
        <ThemedText style={[styles.round, { color: theme.textTertiary }]}>
          {match.round}
        </ThemedText>
        <Feather name="chevron-right" size={18} color={theme.textTertiary} />
      </View>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  tournamentInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    flex: 1,
  },
  tournament: {
    fontSize: 13,
    fontWeight: "500",
  },
  surfaceBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.xs,
  },
  surfaceText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "600",
  },
  headerRight: {
    alignItems: "flex-end",
  },
  liveContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  liveText: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  time: {
    fontSize: 13,
  },
  matchContent: {
    gap: Spacing.sm,
  },
  playerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  playerInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    flex: 1,
  },
  flagBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  flagText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "700",
  },
  playerName: {
    fontSize: 16,
    fontWeight: "500",
  },
  winnerName: {
    fontWeight: "700",
  },
  loserName: {
    opacity: 0.6,
  },
  servingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  scoreSection: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  ranking: {
    fontSize: 13,
  },
  score: {
    fontSize: 16,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },
  winnerScore: {
    fontWeight: "700",
  },
  loserScore: {
    opacity: 0.6,
  },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: Spacing.md,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: "rgba(0,0,0,0.05)",
  },
  round: {
    fontSize: 12,
  },
});
