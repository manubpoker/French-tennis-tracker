import React, { useState } from "react";
import { StyleSheet, View, Pressable } from "react-native";
import { Image } from "expo-image";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { Feather } from "@expo/vector-icons";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import { Player, getRankingTier, getFormIndicator } from "@shared/types/tennis";
import { getFullAssetUrl } from "@/lib/assets";

interface PlayerCardProps {
  player: Player;
  onPress: () => void;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function PlayerCard({ player, onPress }: PlayerCardProps) {
  const { theme } = useTheme();
  const scale = useSharedValue(1);
  const [imageError, setImageError] = useState(false);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.98, { damping: 15, stiffness: 150 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 15, stiffness: 150 });
  };

  const rankingTier = getRankingTier(player.ranking);
  const rankColor =
    rankingTier === "top10"
      ? theme.rankGold
      : rankingTier === "top50"
      ? theme.rankSilver
      : theme.rankBronze;

  const formIndicator = getFormIndicator(player.recentMatches, player.id);
  const rankChange = player.previousRanking ? player.previousRanking - player.ranking : 0;
  const fullImageUrl = getFullAssetUrl(player.imageUrl);
  const hasValidImage = fullImageUrl && !imageError;

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[
        styles.card,
        {
          backgroundColor: theme.backgroundDefault,
          borderColor: theme.cardBorder,
        },
        animatedStyle,
      ]}
    >
      <View style={styles.leftSection}>
        {hasValidImage ? (
          <View style={styles.imageContainer}>
            <Image
              source={{ uri: fullImageUrl }}
              style={styles.playerImage}
              contentFit="cover"
              onError={() => setImageError(true)}
            />
            <View style={[styles.rankOverlay, { backgroundColor: rankColor }]}>
              <ThemedText style={styles.rankOverlayText}>{player.ranking}</ThemedText>
            </View>
          </View>
        ) : (
          <View style={[styles.rankBadge, { backgroundColor: rankColor }]}>
            <ThemedText style={styles.rankText}>{player.ranking}</ThemedText>
          </View>
        )}
        <View style={styles.playerInfo}>
          <View style={styles.nameRow}>
            <ThemedText type="h4" style={styles.name}>
              {player.lastName}
            </ThemedText>
            <ThemedText style={[styles.firstName, { color: theme.textSecondary }]}>
              {player.firstName}
            </ThemedText>
          </View>
          <View style={styles.statsRow}>
            <View style={styles.formContainer}>
              {formIndicator.split("").map((result, index) => (
                <View
                  key={index}
                  style={[
                    styles.formDot,
                    {
                      backgroundColor:
                        result === "W" ? theme.success : theme.secondary,
                    },
                  ]}
                />
              ))}
            </View>
            {rankChange !== 0 ? (
              <View style={styles.rankChangeContainer}>
                <Feather
                  name={rankChange > 0 ? "arrow-up" : "arrow-down"}
                  size={12}
                  color={rankChange > 0 ? theme.success : theme.secondary}
                />
                <ThemedText
                  style={[
                    styles.rankChange,
                    { color: rankChange > 0 ? theme.success : theme.secondary },
                  ]}
                >
                  {Math.abs(rankChange)}
                </ThemedText>
              </View>
            ) : null}
          </View>
        </View>
      </View>
      <View style={styles.rightSection}>
        <ThemedText style={[styles.points, { color: theme.textSecondary }]}>
          {player.points.toLocaleString()} pts
        </ThemedText>
        <Feather name="chevron-right" size={20} color={theme.textTertiary} />
      </View>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    marginBottom: Spacing.md,
  },
  leftSection: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  imageContainer: {
    width: 52,
    height: 52,
    marginRight: Spacing.md,
    position: "relative",
  },
  playerImage: {
    width: 52,
    height: 52,
    borderRadius: BorderRadius.full,
  },
  rankOverlay: {
    position: "absolute",
    bottom: -4,
    right: -4,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },
  rankOverlayText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "700",
  },
  rankBadge: {
    width: 52,
    height: 52,
    borderRadius: BorderRadius.full,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  rankText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "700",
  },
  playerInfo: {
    flex: 1,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: Spacing.xs,
  },
  name: {
    fontSize: 18,
  },
  firstName: {
    fontSize: 14,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: Spacing.xs,
    gap: Spacing.md,
  },
  formContainer: {
    flexDirection: "row",
    gap: 3,
  },
  formDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  rankChangeContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  rankChange: {
    fontSize: 12,
    fontWeight: "600",
  },
  rightSection: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  points: {
    fontSize: 14,
  },
});
