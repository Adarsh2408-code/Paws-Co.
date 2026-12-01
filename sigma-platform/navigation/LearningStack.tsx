import { createNativeStackNavigator } from "@react-navigation/native-stack";
import LearningScreen from "../features/learning/screens/LearningScreen";
import NotificationsScreen from "../features/learning/screens/NotificationsScreen";
import LearningCatalogScreen from "../features/learning/screens/LearningCatalogScreen";
import LearningCourseDetailsScreen from "../features/learning/screens/LearningCourseDetailsScreen";
import LearningLessonPlayerScreen from "../features/learning/screens/LearningLessonPlayerScreen";
import LearningHistoryScreen from "../features/learning/screens/LearningHistoryScreen";
import LearningPlansScreen from "../features/learning/screens/LearningPlansScreen";
import LearningCreatorStudioScreen from "../features/learning/screens/LearningCreatorStudioScreen";
import LearningDraftsScreen from "../features/learning/screens/LearningDraftsScreen";
import LearningAnalyticsScreen from "../features/learning/screens/LearningAnalyticsScreen";
import LearningCourseManageScreen from "../features/learning/screens/LearningCourseManageScreen";
import type { LearningStackParamList } from "./types";

const Stack = createNativeStackNavigator<LearningStackParamList>();

export default function LearningStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="LearningHome" component={LearningScreen} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} />
      <Stack.Screen name="LearningCatalog" component={LearningCatalogScreen} />
      <Stack.Screen name="LearningCourseDetails" component={LearningCourseDetailsScreen} />
      <Stack.Screen name="LearningLessonPlayer" component={LearningLessonPlayerScreen} />
      <Stack.Screen name="LearningHistory" component={LearningHistoryScreen} />
      <Stack.Screen name="LearningPlans" component={LearningPlansScreen} />
      <Stack.Screen name="LearningCreatorStudio" component={LearningCreatorStudioScreen} />
      <Stack.Screen name="LearningDrafts" component={LearningDraftsScreen} />
      <Stack.Screen name="LearningAnalytics" component={LearningAnalyticsScreen} />
      <Stack.Screen name="LearningCourseManage" component={LearningCourseManageScreen} />
    </Stack.Navigator>
  );
}
