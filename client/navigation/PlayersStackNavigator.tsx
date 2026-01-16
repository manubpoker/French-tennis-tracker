import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import PlayersListScreen from "@/screens/PlayersListScreen";
import PlayerDetailScreen from "@/screens/PlayerDetailScreen";
import { HeaderTitle } from "@/components/HeaderTitle";
import { useScreenOptions } from "@/hooks/useScreenOptions";

export type PlayersStackParamList = {
  PlayersList: undefined;
  PlayerDetail: { playerId: string };
};

const Stack = createNativeStackNavigator<PlayersStackParamList>();

export default function PlayersStackNavigator() {
  const screenOptions = useScreenOptions();

  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen
        name="PlayersList"
        component={PlayersListScreen}
        options={{
          headerTitle: () => <HeaderTitle title="French Tennis" />,
        }}
      />
      <Stack.Screen
        name="PlayerDetail"
        component={PlayerDetailScreen}
        options={{
          headerTitle: "Player",
          headerTransparent: false,
        }}
      />
    </Stack.Navigator>
  );
}
