import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { SvgXml } from "react-native-svg";
import ReelsScreen from "../features/reels/screens/ReelsScreen";
import DiscoverStack from "./DiscoverStack";
import FeedStack from "./FeedStack";
import LearningStack from "./LearningStack";
import ProfileStack from "./ProfileStack";
import type { MainTabParamList } from "./types";

const Tab = createBottomTabNavigator<MainTabParamList>();

const homeIconXml = `<svg width="16" height="18" viewBox="0 0 16 18" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M2 16H5V10H11V16H14V7L8 2.5L2 7V16V16M0 18V6L8 0L16 6V18H9V12H7V18H0V18M8 9.25V9.25V9.25V9.25V9.25V9.25V9.25V9.25V9.25V9.25V9.25" fill="#94A3B8"/></svg>`;
const exploreIconXml = `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M18.26 19.8L11.33 12.87C10.78 13.31 10.1475 13.6583 9.4325 13.915C8.7175 14.1717 7.95667 14.3 7.15 14.3C5.15167 14.3 3.46042 13.6079 2.07625 12.2238C0.692083 10.8396 0 9.14833 0 7.15C0 5.15167 0.692083 3.46042 2.07625 2.07625C3.46042 0.692083 5.15167 0 7.15 0C9.14833 0 10.8396 0.692083 12.2238 2.07625C13.6079 3.46042 14.3 5.15167 14.3 7.15C14.3 7.95667 14.1717 8.7175 13.915 9.4325C13.6583 10.1475 13.31 10.78 12.87 11.33L19.8 18.26L18.26 19.8V19.8M7.15 12.1C8.525 12.1 9.69375 11.6188 10.6563 10.6563C11.6188 9.69375 12.1 8.525 12.1 7.15C12.1 5.775 11.6188 4.60625 10.6563 3.64375C9.69375 2.68125 8.525 2.2 7.15 2.2C5.775 2.2 4.60625 2.68125 3.64375 3.64375C2.68125 4.60625 2.2 5.775 2.2 7.15C2.2 8.525 2.68125 9.69375 3.64375 10.6563C4.60625 11.6188 5.775 12.1 7.15 12.1V12.1" fill="#0F172A"/></svg>`;
const reelsIconXml = `<svg width="20" height="16" viewBox="0 0 20 16" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M2 0L4 4H7L5 0H7L9 4H12L10 0H12L14 4H17L15 0H18C18.55 0 19.0208 0.195833 19.4125 0.5875C19.8042 0.979167 20 1.45 20 2V14C20 14.55 19.8042 15.0208 19.4125 15.4125C19.0208 15.8042 18.55 16 18 16H2C1.45 16 0.979167 15.8042 0.5875 15.4125C0.195833 15.0208 0 14.55 0 14V2C0 1.45 0.195833 0.979167 0.5875 0.5875C0.979167 0.195833 1.45 0 2 0V0V0M2 6V14V14V14H18V14V14V6H2V6M2 6V6V14V14V14V14V14V14V6V6" fill="#94A3B8"/></svg>`;
const profileIconXml = `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M3.85 15.1C4.7 14.45 5.65 13.9375 6.7 13.5625C7.75 13.1875 8.85 13 10 13C11.15 13 12.25 13.1875 13.3 13.5625C14.35 13.9375 15.3 14.45 16.15 15.1C16.7333 14.4167 17.1875 13.6417 17.5125 12.775C17.8375 11.9083 18 10.9833 18 10C18 7.78333 17.2208 5.89583 15.6625 4.3375C14.1042 2.77917 12.2167 2 10 2C7.78333 2 5.89583 2.77917 4.3375 4.3375C2.77917 5.89583 2 7.78333 2 10C2 10.9833 2.1625 11.9083 2.4875 12.775C2.8125 13.6417 3.26667 14.4167 3.85 15.1V15.1M10 11C9.01667 11 8.1875 10.6625 7.5125 9.9875C6.8375 9.3125 6.5 8.48333 6.5 7.5C6.5 6.51667 6.8375 5.6875 7.5125 5.0125C8.1875 4.3375 9.01667 4 10 4C10.9833 4 11.8125 4.3375 12.4875 5.0125C13.1625 5.6875 13.5 6.51667 13.5 7.5C13.5 8.48333 13.1625 9.3125 12.4875 9.9875C11.8125 10.6625 10.9833 11 10 11V11M10 20C8.61667 20 7.31667 19.7375 6.1 19.2125C4.88333 18.6875 3.825 17.975 2.925 17.075C2.025 16.175 1.3125 15.1167 0.7875 13.9C0.2625 12.6833 0 11.3833 0 10C0 8.61667 0.2625 7.31667 0.7875 6.1C1.3125 4.88333 2.025 3.825 2.925 2.925C3.825 2.025 4.88333 1.3125 6.1 0.7875C7.31667 0.2625 8.61667 0 10 0C11.3833 0 12.6833 0.2625 13.9 0.7875C15.1167 1.3125 16.175 2.025 17.075 2.925C17.975 3.825 18.6875 4.88333 19.2125 6.1C19.7375 7.31667 20 8.61667 20 10C20 11.3833 19.7375 12.6833 19.2125 13.9C18.6875 15.1167 17.975 16.175 17.075 17.075C16.175 17.975 15.1167 18.6875 13.9 19.2125C12.6833 19.7375 11.3833 20 10 20V20M10 18C10.8833 18 11.7167 17.8708 12.5 17.6125C13.2833 17.3542 14 16.9833 14.65 16.5C14 16.0167 13.2833 15.6458 12.5 15.3875C11.7167 15.1292 10.8833 15 10 15C9.11667 15 8.28333 15.1292 7.5 15.3875C6.71667 15.6458 6 16.0167 5.35 16.5C6 16.9833 6.71667 17.3542 7.5 17.6125C8.28333 17.8708 9.11667 18 10 18V18M10 9C10.4333 9 10.7917 8.85833 11.075 8.575C11.3583 8.29167 11.5 7.93333 11.5 7.5C11.5 7.06667 11.3583 6.70833 11.075 6.425C10.7917 6.14167 10.4333 6 10 6C9.56667 6 9.20833 6.14167 8.925 6.425C8.64167 6.70833 8.5 7.06667 8.5 7.5C8.5 7.93333 8.64167 8.29167 8.925 8.575C9.20833 8.85833 9.56667 9 10 9V9M10 7.5V7.5V7.5V7.5V7.5V7.5V7.5V7.5V7.5V7.5M10 16.5V16.5V16.5V16.5V16.5V16.5V16.5V16.5V16.5V16.5" fill="#94A3B8"/></svg>`;
const learningIconXml = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 3L2 8L12 13L20 9V15H22V8L12 3ZM6 12.6V16.6C6 18.26 8.69 19.6 12 19.6C15.31 19.6 18 18.26 18 16.6V12.6L12 15.6L6 12.6Z" fill="#94A3B8"/></svg>`;

function withColor(xml: string, color: string) {
  return xml.replace(/fill="#[A-Fa-f0-9]{6}"/g, `fill="${color}"`);
}

function getTabIcon(routeName: keyof MainTabParamList, focused: boolean) {
  const activeColor = "#0F172A";
  const inactiveColor = "#94A3B8";
  const color = focused ? activeColor : inactiveColor;
  const iconMap: Record<keyof MainTabParamList, string> = {
    Home: homeIconXml,
    Discover: exploreIconXml,
    Reels: reelsIconXml,
    Learning: learningIconXml,
    Profile: profileIconXml,
  };
  return <SvgXml xml={withColor(iconMap[routeName], color)} width={20} height={20} />;
}

export default function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerTitleAlign: "center",
        headerShown: false,
        tabBarIcon: ({ focused }) => getTabIcon(route.name, focused),
        tabBarActiveTintColor: "#0F172A",
        tabBarInactiveTintColor: "#94A3B8",
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
        tabBarStyle: {
          paddingTop: 4,
          paddingBottom: 6,
          minHeight: 52,
        },
      })}
    >
      <Tab.Screen name="Home" component={FeedStack} />
      <Tab.Screen name="Discover" component={DiscoverStack} options={{ tabBarLabel: "Explore" }} />
      <Tab.Screen name="Reels" component={ReelsScreen} />
      <Tab.Screen name="Learning" component={LearningStack} />
      <Tab.Screen name="Profile" component={ProfileStack} />
    </Tab.Navigator>
  );
}
