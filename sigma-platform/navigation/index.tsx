import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { EngagementProvider } from "../features/engagement/EngagementContext";
import { ProductDetailScreen } from "../features/marketplace/screens/ProductDetailScreen";
import { SearchResultsScreen } from "../features/marketplace/screens/SearchResultsScreen";
import { SellerDashboardScreen } from "../features/seller/screens/SellerDashboardScreen";
import { SellerKycScreen } from "../features/seller/screens/SellerKycScreen";
import { ScreenLoader, ToastProvider } from "../features/shared/components";
import { borders, colors } from "../theme/tokens";
import { AuthProvider, useAuth } from "./AuthContext";
import AuthStack from "./AuthStack";
import type { RootCommerceStackParamList } from "./commerceTypes";
import MainTabs from "./MainTabs";

const RootStack = createNativeStackNavigator<RootCommerceStackParamList>();

function Navigation() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <ScreenLoader label="Preparing Paws-Co..." />;
  }

  return (
    <NavigationContainer>
      <RootStack.Navigator
        screenOptions={{
          headerStyle: {
            backgroundColor: colors.surface,
          },
          headerTintColor: colors.primaryInk,
          headerShadowVisible: false,
          contentStyle: {
            backgroundColor: colors.canvas,
            borderTopWidth: borders.hairline,
            borderTopColor: colors.border,
          },
        }}
      >
        <RootStack.Screen
          name="Tabs"
          component={MainTabs}
          options={{ headerShown: false }}
        />
        <RootStack.Screen
          name="SearchResults"
          component={SearchResultsScreen}
          options={({ route }) => ({
            title: route.params?.categoryName || route.params?.q || "Catalog Search",
          })}
        />
        <RootStack.Screen
          name="ProductDetail"
          component={ProductDetailScreen}
          options={({ route }) => ({
            title: route.params?.title || "Product",
          })}
        />
        <RootStack.Screen
          name="SellerDashboard"
          options={{ title: "Seller Dashboard" }}
        >
          {({ navigation }) => (
            <SellerDashboardScreen onBack={() => navigation.goBack()} />
          )}
        </RootStack.Screen>
        <RootStack.Screen
          name="SellerKyc"
          component={SellerKycScreen}
          options={{ title: "Become a Seller" }}
        />
        {!isAuthenticated ? (
          <RootStack.Screen
            name="Auth"
            component={AuthStack}
            options={{ headerShown: false, presentation: "modal" }}
          />
        ) : null}
      </RootStack.Navigator>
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
