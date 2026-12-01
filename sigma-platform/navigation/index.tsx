import { NavigationContainer } from "@react-navigation/native";
import { EngagementProvider } from "../features/engagement/EngagementContext";
import AuthStack from "./AuthStack";
import { AuthProvider, useAuth } from "./AuthContext";
import AdminStack from "./AdminStack";
import MainTabs from "./MainTabs";
import ModeratorTabs from "./ModeratorTabs";
import { ScreenLoader, ToastProvider } from "../features/shared/components";
import { View } from "react-native";

function Navigation() {
  const { isAuthenticated, isAdmin, isModerator, isLoading } = useAuth();

  if (isLoading) {
    return <ScreenLoader label="Preparing Sigma..." />;
  }

  return (
    <NavigationContainer>
      <View
        key={
          isAuthenticated
            ? (isAdmin ? "authed-admin" : isModerator ? "authed-moderator" : "authed-user")
            : "not-authed"
        }
        style={{ flex: 1 }}
      >
        {isAuthenticated ? (isAdmin ? <AdminStack /> : isModerator ? <ModeratorTabs /> : <MainTabs />) : <AuthStack />}
      </View>
    </NavigationContainer>
  );
}

export default function RootNavigator() {
  return (
    <AuthProvider>
      <ToastProvider>
        <EngagementProvider>
          <Navigation />
        </EngagementProvider>
      </ToastProvider>
    </AuthProvider>
  );
}
