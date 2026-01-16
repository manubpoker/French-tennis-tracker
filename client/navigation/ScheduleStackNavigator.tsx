import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import ScheduleScreen from "@/screens/ScheduleScreen";
import MatchDetailScreen from "@/screens/MatchDetailScreen";
import { useScreenOptions } from "@/hooks/useScreenOptions";

export type ScheduleStackParamList = {
  ScheduleList: undefined;
  MatchDetail: { matchId: string };
};

const Stack = createNativeStackNavigator<ScheduleStackParamList>();

export default function ScheduleStackNavigator() {
  const screenOptions = useScreenOptions();

  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen
        name="ScheduleList"
        component={ScheduleScreen}
        options={{
          headerTitle: "Schedule",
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
