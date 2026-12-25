import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import {
  CartScreen,
  CategoriesScreen,
  HomeScreen,
} from "../features/marketplace/screens/PlaceholderScreens";
import { AccountSellerEntryScreen } from "../features/seller/screens/AccountEntryScreen";

export type MainTabParamList = {
  Home: undefined;
  Categories: undefined;
  Cart: undefined;
  Account: undefined;
};

const Tab = createBottomTabNavigator<MainTabParamList>();

export default function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerTitleAlign: "center",
        headerStyle: {
          backgroundColor: "#F7F5ED",
          borderBottomWidth: 1,
          borderBottomColor: "#CFCAC0",
        },
        headerTintColor: "#252E36",
        tabBarActiveTintColor: "#252E36",
        tabBarInactiveTintColor: "#77776F",
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
        tabBarStyle: {
          backgroundColor: "#F7F5ED",
          borderTopWidth: 1,
          borderTopColor: "#CFCAC0",
          paddingTop: 4,
          paddingBottom: 6,
          minHeight: 52,
        },
      }}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Categories" component={CategoriesScreen} />
      <Tab.Screen name="Cart" component={CartScreen} />
      <Tab.Screen name="Account" component={AccountSellerEntryScreen} />
    </Tab.Navigator>
  );
}
