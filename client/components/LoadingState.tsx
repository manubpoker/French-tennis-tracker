import React, { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  Easing,
} from "react-native-reanimated";

import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";

function SkeletonCard() {
  const { theme } = useTheme();
  const opacity = useSharedValue(0.3);

  useEffect(() => {
    opacity.value = withRepeat(
      withTiming(0.7, { duration: 1000, easing: Easing.inOut(Easing.ease) }),
      -1,
      true
    );
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        styles.skeletonCard,
        { backgroundColor: theme.backgroundSecondary },
        animatedStyle,
      ]}
    >
      <View style={styles.skeletonRow}>
        <View
          style={[
            styles.skeletonCircle,
            { backgroundColor: theme.backgroundTertiary },
          ]}
        />
        <View style={styles.skeletonContent}>
          <View
            style={[
              styles.skeletonLine,
              { backgroundColor: theme.backgroundTertiary, width: "60%" },
            ]}
          />
          <View
            style={[
              styles.skeletonLineSmall,
              { backgroundColor: theme.backgroundTertiary, width: "40%" },
            ]}
          />
        </View>
      </View>
    </Animated.View>
  );
}

interface LoadingStateProps {
  count?: number;
}

export function LoadingState({ count = 5 }: LoadingStateProps) {
  return (
    <View style={styles.container}>
      {Array.from({ length: count }).map((_, index) => (
        <SkeletonCard key={index} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing.lg,
  },
  skeletonCard: {
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  skeletonRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  skeletonCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    marginRight: Spacing.md,
  },
  skeletonContent: {
    flex: 1,
    gap: Spacing.sm,
  },
  skeletonLine: {
    height: 18,
    borderRadius: 4,
  },
  skeletonLineSmall: {
    height: 14,
    borderRadius: 4,
  },
});
