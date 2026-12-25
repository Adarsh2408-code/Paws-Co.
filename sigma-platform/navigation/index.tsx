import { useEffect } from "react";
import { createNavigationContainerRef, NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { EngagementProvider } from "../features/engagement/EngagementContext";
import { AddressesScreen } from "../features/marketplace/screens/AddressesScreen";
import { CheckoutScreen } from "../features/marketplace/screens/CheckoutScreen";
import { OrderConfirmationScreen } from "../features/marketplace/screens/OrderConfirmationScreen";
import { OrderDetailScreen } from "../features/marketplace/screens/OrderDetailScreen";
import { OrdersScreen } from "../features/marketplace/screens/OrdersScreen";
import { PetProfilesScreen } from "../features/marketplace/screens/PetProfilesScreen";
import { ProductDetailScreen } from "../features/marketplace/screens/ProductDetailScreen";
import { SearchResultsScreen } from "../features/marketplace/screens/SearchResultsScreen";
import { WishlistScreen } from "../features/marketplace/screens/WishlistScreen";
import { SellerDashboardScreen } from "../features/seller/screens/SellerDashboardScreen";
import { SellerKycScreen } from "../features/seller/screens/SellerKycScreen";
import { ScreenLoader, ToastProvider } from "../features/shared/components";
import { borders, colors } from "../theme/tokens";
import { AuthProvider, useAuth } from "./AuthContext";
import AuthStack from "./AuthStack";
import type { RootCommerceStackParamList } from "./commerceTypes";
import MainTabs from "./MainTabs";
import { consumePendingCheckoutRedirect } from "./pendingRedirect";

const RootStack = createNativeStackNavigator<RootCommerceStackParamList>();
const navigationRef = createNavigationContainerRef<RootCommerceStackParamList>();

function Navigation() {
  const { isAuthenticated, isLoading } = useAuth();

  useEffect(() => {
    if (!isAuthenticated || isLoading || !navigationRef.isReady()) return;
    const pending = consumePendingCheckoutRedirect();
    if (pending) {
      navigationRef.navigate("Checkout", { couponCode: pending.couponCode });
    }
  }, [isAuthenticated, isLoading]);

  if (isLoading) {
    return <ScreenLoader label="Preparing Paws-Co..." />;
  }

  return (
    <NavigationContainer ref={navigationRef}>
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
        <RootStack.Screen name="Tabs" component={MainTabs} options={{ headerShown: false }} />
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
        <RootStack.Screen name="Checkout" component={CheckoutScreen} options={{ title: "Checkout" }} />
        <RootStack.Screen
          name="OrderConfirmation"
          component={OrderConfirmationScreen}
          options={{ title: "Order Confirmed", headerBackVisible: false }}
        />
        <RootStack.Screen name="Orders" component={OrdersScreen} options={{ title: "Orders" }} />
        <RootStack.Screen
          name="OrderDetail"
          component={OrderDetailScreen}
          options={{ title: "Order Details" }}
        />
        <RootStack.Screen name="Addresses" component={AddressesScreen} options={{ title: "Addresses" }} />
        <RootStack.Screen name="Wishlist" component={WishlistScreen} options={{ title: "Wishlist" }} />
        <RootStack.Screen
          name="PetProfiles"
          component={PetProfilesScreen}
          options={{ title: "My Pets" }}
        />
        <RootStack.Screen name="SellerDashboard" options={{ title: "Seller Dashboard" }}>
          {({ navigation }) => <SellerDashboardScreen onBack={() => navigation.goBack()} />}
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
