import { createNativeStackNavigator } from "@react-navigation/native-stack";
import DiscoverScreen from "../features/discover/screens/DiscoverScreen";
import PostDetailsScreen from "../features/feed/screens/PostDetailsScreen";
import SearchResultsScreen from "../features/discover/screens/SearchResultsScreen";
import UserProfileScreen from "../features/discover/screens/UserProfileScreen";
import ProfilePeopleListScreen from "../features/social/screens/ProfilePeopleListScreen";
import ConnectionRequestsScreen from "../features/social/screens/ConnectionRequestsScreen";
import NetworkSearchScreen from "../features/social/screens/NetworkSearchScreen";
import type { DiscoverStackParamList } from "./types";

const Stack = createNativeStackNavigator<DiscoverStackParamList>();

export default function DiscoverStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="DiscoverHome" component={DiscoverScreen} />
      <Stack.Screen name="SearchResults" component={SearchResultsScreen} />
      <Stack.Screen name="PostDetails" component={PostDetailsScreen} />
      <Stack.Screen name="UserProfile" component={UserProfileScreen} />
      <Stack.Screen name="ProfilePeopleList" component={ProfilePeopleListScreen} />
      <Stack.Screen name="ConnectionRequests" component={ConnectionRequestsScreen} />
      <Stack.Screen name="NetworkSearch" component={NetworkSearchScreen} />
    </Stack.Navigator>
  );
}
