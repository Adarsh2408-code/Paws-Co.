import { createNativeStackNavigator } from "@react-navigation/native-stack";
import EditProfileScreen from "../features/profile/screens/EditProfileScreen";
import RoleDashboardScreen from "../features/profile/screens/RoleDashboardScreen";
import SettingsCategoryScreen from "../features/profile/screens/SettingsCategoryScreen";
import ProfileScreen from "../features/profile/screens/ProfileScreen";
import SettingsDetailScreen from "../features/profile/screens/SettingsDetailScreen";
import SettingsScreen from "../features/profile/screens/SettingsScreen";
import BusinessProfileScreen from "../features/profile/screens/BusinessProfileScreen";
import UserProfileScreen from "../features/discover/screens/UserProfileScreen";
import ConnectionRequestsScreen from "../features/social/screens/ConnectionRequestsScreen";
import ProfileInsightsScreen from "../features/social/screens/ProfileInsightsScreen";
import NetworkSearchScreen from "../features/social/screens/NetworkSearchScreen";
import ProfilePeopleListScreen from "../features/social/screens/ProfilePeopleListScreen";
import PostDetailsScreen from "../features/feed/screens/PostDetailsScreen";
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
      <Stack.Screen name="ConnectionRequests" component={ConnectionRequestsScreen} />
      <Stack.Screen name="ProfileInsights" component={ProfileInsightsScreen} />
      <Stack.Screen name="NetworkSearch" component={NetworkSearchScreen} />
      <Stack.Screen name="ProfilePeopleList" component={ProfilePeopleListScreen} />
      <Stack.Screen name="UserProfile" component={UserProfileScreen} />
      <Stack.Screen name="PostDetails" component={PostDetailsScreen} />
    </Stack.Navigator>
  );
}
