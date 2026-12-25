import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { AccountScreen } from "../features/marketplace/screens/AccountScreen";
import { CartScreen } from "../features/marketplace/screens/CartScreen";
import { CategoriesScreen } from "../features/marketplace/screens/CategoriesScreen";
import { HomeScreen } from "../features/marketplace/screens/HomeScreen";
import { useCartItemCount } from "../services/cartApi";
import { borders, colors } from "../theme/tokens";
import { useAuth } from "./AuthContext";
import type { CommerceTabParamList } from "./commerceTypes";

export type MainTabParamList = CommerceTabParamList;

const Tab = createBottomTabNavigator<CommerceTabParamList>();

export default function MainTabs() {
  const { isAuthenticated } = useAuth();
  const cartCount = useCartItemCount(isAuthenticated);

  return (
    <Tab.Navigator
      screenOptions={{
        headerTitleAlign: "center",
        headerStyle: {
          backgroundColor: colors.surface,
          borderBottomWidth: borders.hairline,
          borderBottomColor: colors.border,
        },
        headerTintColor: colors.primaryInk,
        tabBarActiveTintColor: colors.primaryInk,
        tabBarInactiveTintColor: colors.mutedInk,
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopWidth: borders.hairline,
          borderTopColor: colors.border,
          paddingTop: 4,
          paddingBottom: 6,
          minHeight: 52,
        },
        tabBarBadgeStyle: {
          backgroundColor: colors.accent,
          color: colors.inverseInk,
          fontSize: 10,
          fontWeight: "700",
        },
      }}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ headerShown: false }} />
      <Tab.Screen name="Categories" component={CategoriesScreen} />
      <Tab.Screen
        name="Cart"
        component={CartScreen}
        options={{
          tabBarBadge: cartCount > 0 ? cartCount : undefined,
        }}
      />
      <Tab.Screen name="Account" component={AccountScreen} />
    </Tab.Navigator>
  );
}
