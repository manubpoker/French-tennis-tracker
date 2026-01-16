import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import LiveMatchesScreen from "@/screens/LiveMatchesScreen";
import MatchDetailScreen from "@/screens/MatchDetailScreen";
import { useScreenOptions } from "@/hooks/useScreenOptions";

export type LiveStackParamList = {
  LiveMatches: undefined;
  MatchDetail: { matchId: string };
};

const Stack = createNativeStackNavigator<LiveStackParamList>();

export default function LiveStackNavigator() {
  const screenOptions = useScreenOptions();

  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen
        name="LiveMatches"
        component={LiveMatchesScreen}
        options={{
          headerTitle: "Live Now",
        }}
      />
      <Stack.Screen
        name="MatchDetail"
        component={MatchDetailScreen}
        options={{
          headerTitle: "Match",
          headerTransparent: false,
        }}
      />
    </Stack.Navigator>
  );
}
