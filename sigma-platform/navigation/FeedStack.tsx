import { createNativeStackNavigator } from "@react-navigation/native-stack";
import CreateCaptureScreen from "../features/create/screens/CreateCaptureScreen";
import CreateComposeScreen from "../features/create/screens/CreateComposeScreen";
import CreateScreen from "../features/create/screens/CreateScreen";
import StoryViewerScreen from "../features/feed/screens/StoryViewerScreen";
import ChatScreen from "../features/feed/screens/ChatScreen";
import GroupChatScreen from "../features/feed/screens/GroupChatScreen";
import ChatDetailsScreen from "../features/feed/screens/ChatDetailsScreen";
import CommentsThreadScreen from "../features/feed/screens/CommentsThreadScreen";
import HomeScreen from "../features/feed/screens/HomeScreen";
import InboxScreen from "../features/feed/screens/InboxScreen";
import NotificationsScreen from "../features/learning/screens/NotificationsScreen";
import NewGroupScreen from "../features/feed/screens/NewGroupScreen";
import PostDetailsScreen from "../features/feed/screens/PostDetailsScreen";
import PostAnalyticsScreen from "../features/feed/screens/PostAnalyticsScreen";
import ShareScreen from "../features/feed/screens/ShareScreen";
import StartConversationScreen from "../features/feed/screens/StartConversationScreen";
import UserProfileScreen from "../features/discover/screens/UserProfileScreen";
import ProfilePeopleListScreen from "../features/social/screens/ProfilePeopleListScreen";
import ConnectionRequestsScreen from "../features/social/screens/ConnectionRequestsScreen";
import NetworkSearchScreen from "../features/social/screens/NetworkSearchScreen";
import type { FeedStackParamList } from "./types";

const Stack = createNativeStackNavigator<FeedStackParamList>();

export default function FeedStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="HomeFeed" component={HomeScreen} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} />
      <Stack.Screen name="Inbox" component={InboxScreen} />
      <Stack.Screen name="StartConversation" component={StartConversationScreen} />
      <Stack.Screen name="NewGroup" component={NewGroupScreen} />
      <Stack.Screen name="Chat" component={ChatScreen} />
      <Stack.Screen name="GroupChat" component={GroupChatScreen} />
      <Stack.Screen name="ChatDetails" component={ChatDetailsScreen} />
      <Stack.Screen name="PostDetails" component={PostDetailsScreen} />
      <Stack.Screen name="PostAnalytics" component={PostAnalyticsScreen} />
      <Stack.Screen name="CommentsThread" component={CommentsThreadScreen} />
      <Stack.Screen name="Share" component={ShareScreen} />
      <Stack.Screen name="CreateHome" component={CreateScreen} />
      <Stack.Screen name="CreateCapture" component={CreateCaptureScreen} />
      <Stack.Screen name="CreateCompose" component={CreateComposeScreen} />
      <Stack.Screen name="StoryViewer" component={StoryViewerScreen} options={{ animation: "fade" }} />
      <Stack.Screen name="UserProfile" component={UserProfileScreen} />
      <Stack.Screen name="ProfilePeopleList" component={ProfilePeopleListScreen} />
      <Stack.Screen name="ConnectionRequests" component={ConnectionRequestsScreen} />
      <Stack.Screen name="NetworkSearch" component={NetworkSearchScreen} />
    </Stack.Navigator>
  );
}
