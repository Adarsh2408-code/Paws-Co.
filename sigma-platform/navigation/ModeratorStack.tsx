import { createNativeStackNavigator } from "@react-navigation/native-stack";
import ModeratorContentScreen from "../features/moderator/screens/ModeratorContentScreen";
import ModeratorHomeScreen from "../features/moderator/screens/ModeratorHomeScreen";
import ModeratorLogsScreen from "../features/moderator/screens/ModeratorLogsScreen";
import ModeratorQueueScreen from "../features/moderator/screens/ModeratorQueueScreen";
import ModeratorSettingsScreen from "../features/moderator/screens/ModeratorSettingsScreen";
import ModeratorUsersScreen from "../features/moderator/screens/ModeratorUsersScreen";
import type { ModeratorStackParamList } from "./types";

const Stack = createNativeStackNavigator<ModeratorStackParamList>();

export default function ModeratorStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="ModeratorHome" component={ModeratorHomeScreen} />
      <Stack.Screen name="ModeratorQueue" component={ModeratorQueueScreen} />
      <Stack.Screen name="ModeratorContent" component={ModeratorContentScreen} />
      <Stack.Screen name="ModeratorUsers" component={ModeratorUsersScreen} />
      <Stack.Screen name="ModeratorLogs" component={ModeratorLogsScreen} />
      <Stack.Screen name="ModeratorSettings" component={ModeratorSettingsScreen} />
    </Stack.Navigator>
  );
}
