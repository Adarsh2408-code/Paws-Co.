import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { useTranslation } from "react-i18next";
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
  const { t } = useTranslation();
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
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{ headerShown: false, tabBarLabel: t("tabs.home") }}
      />
      <Tab.Screen
        name="Categories"
        component={CategoriesScreen}
        options={{ title: t("tabs.categories"), tabBarLabel: t("tabs.categories") }}
      />
      <Tab.Screen
        name="Cart"
        component={CartScreen}
        options={{
          title: t("tabs.cart"),
          tabBarLabel: t("tabs.cart"),
          tabBarBadge: cartCount > 0 ? cartCount : undefined,
        }}
      />
      <Tab.Screen
        name="Account"
        component={AccountScreen}
        options={{ title: t("tabs.account"), tabBarLabel: t("tabs.account") }}
      />
    </Tab.Navigator>
  );
}
