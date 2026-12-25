import { createNativeStackNavigator } from "@react-navigation/native-stack";
import EditProfileScreen from "../features/profile/screens/EditProfileScreen";
import RoleDashboardScreen from "../features/profile/screens/RoleDashboardScreen";
import SettingsCategoryScreen from "../features/profile/screens/SettingsCategoryScreen";
import ProfileScreen from "../features/profile/screens/ProfileScreen";
import SettingsDetailScreen from "../features/profile/screens/SettingsDetailScreen";
import SettingsScreen from "../features/profile/screens/SettingsScreen";
import BusinessProfileScreen from "../features/profile/screens/BusinessProfileScreen";
import type { ProfileStackParamList } from "./types";

const Stack = createNativeStackNavigator<ProfileStackParamList>();

export default function ProfileStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="ProfileHome" component={ProfileScreen} />
      <Stack.Screen name="BusinessProfile" component={BusinessProfileScreen} />
      <Stack.Screen name="RoleDashboard" component={RoleDashboardScreen} />
      <Stack.Screen name="EditProfile" component={EditProfileScreen} />
      <Stack.Screen name="Settings" component={SettingsScreen} />
      <Stack.Screen name="SettingsCategory" component={SettingsCategoryScreen} />
      <Stack.Screen name="SettingsDetail" component={SettingsDetailScreen} />
    </Stack.Navigator>
  );
}
