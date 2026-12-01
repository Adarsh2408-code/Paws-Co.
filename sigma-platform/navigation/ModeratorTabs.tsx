import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { SvgXml } from "react-native-svg";
import ModeratorContentScreen from "../features/moderator/screens/ModeratorContentScreen";
import ModeratorHomeScreen from "../features/moderator/screens/ModeratorHomeScreen";
import ModeratorLogsScreen from "../features/moderator/screens/ModeratorLogsScreen";
import ModeratorQueueScreen from "../features/moderator/screens/ModeratorQueueScreen";
import ModeratorSettingsScreen from "../features/moderator/screens/ModeratorSettingsScreen";
import ModeratorUsersScreen from "../features/moderator/screens/ModeratorUsersScreen";
import type { ModeratorStackParamList } from "./types";

const Tab = createBottomTabNavigator<ModeratorStackParamList>();

const homeIconXml = `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M3 16.5V8.4L10 3L17 8.4V16.5H12.6V11.4H7.4V16.5H3Z" fill="#94A3B8"/></svg>`;
const queueIconXml = `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M3 4.5C3 3.67 3.67 3 4.5 3H15.5C16.33 3 17 3.67 17 4.5V15.5C17 16.33 16.33 17 15.5 17H4.5C3.67 17 3 16.33 3 15.5V4.5ZM6 7V9H14V7H6ZM6 11V13H11V11H6Z" fill="#94A3B8"/></svg>`;
const contentIconXml = `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M10 2L16.5 4.5V9.4C16.5 13.1 14.1 16.55 10 18C5.9 16.55 3.5 13.1 3.5 9.4V4.5L10 2ZM8.9 10.9L7.1 9.1L5.95 10.25L8.9 13.2L14.05 8.05L12.9 6.9L8.9 10.9Z" fill="#94A3B8"/></svg>`;
const usersIconXml = `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M7 9C8.66 9 10 7.66 10 6C10 4.34 8.66 3 7 3C5.34 3 4 4.34 4 6C4 7.66 5.34 9 7 9ZM13 9C14.38 9 15.5 7.88 15.5 6.5C15.5 5.12 14.38 4 13 4C11.62 4 10.5 5.12 10.5 6.5C10.5 7.88 11.62 9 13 9ZM7 10.5C4.79 10.5 1 11.61 1 13.82V16H13V13.82C13 11.61 9.21 10.5 7 10.5ZM13 10.5C12.73 10.5 12.42 10.52 12.1 10.57C13.2 11.37 14 12.45 14 13.82V16H19V14.5C19 12.84 15.83 10.5 13 10.5Z" fill="#94A3B8"/></svg>`;
const logsIconXml = `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M5 2.5H12.2L16.5 6.8V17.5H5V2.5ZM11.5 3.8V7.5H15.2L11.5 3.8ZM7 9V10.4H14V9H7ZM7 12V13.4H14V12H7Z" fill="#94A3B8"/></svg>`;
const settingsIconXml = `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M8.95 2H11.05L11.35 3.63C11.84 3.77 12.29 3.96 12.7 4.2L14.16 3.34L15.66 4.84L14.8 6.3C15.04 6.71 15.23 7.16 15.37 7.65L17 7.95V10.05L15.37 10.35C15.23 10.84 15.04 11.29 14.8 11.7L15.66 13.16L14.16 14.66L12.7 13.8C12.29 14.04 11.84 14.23 11.35 14.37L11.05 16H8.95L8.65 14.37C8.16 14.23 7.71 14.04 7.3 13.8L5.84 14.66L4.34 13.16L5.2 11.7C4.96 11.29 4.77 10.84 4.63 10.35L3 10.05V7.95L4.63 7.65C4.77 7.16 4.96 6.71 5.2 6.3L4.34 4.84L5.84 3.34L7.3 4.2C7.71 3.96 8.16 3.77 8.65 3.63L8.95 2ZM10 7C8.34 7 7 8.34 7 10C7 11.66 8.34 13 10 13C11.66 13 13 11.66 13 10C13 8.34 11.66 7 10 7Z" fill="#94A3B8"/></svg>`;

function withColor(xml: string, color: string) {
  return xml.replace(/fill="#[A-Fa-f0-9]{6}"/g, `fill="${color}"`);
}

function getTabIcon(routeName: keyof ModeratorStackParamList, focused: boolean) {
  const color = focused ? "#0F172A" : "#94A3B8";
  const iconMap: Record<keyof ModeratorStackParamList, string> = {
    ModeratorHome: homeIconXml,
    ModeratorQueue: queueIconXml,
    ModeratorContent: contentIconXml,
    ModeratorUsers: usersIconXml,
    ModeratorLogs: logsIconXml,
    ModeratorSettings: settingsIconXml,
  };
  return <SvgXml xml={withColor(iconMap[routeName], color)} width={20} height={20} />;
}

export default function ModeratorTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: "#0F172A",
        tabBarInactiveTintColor: "#94A3B8",
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
        tabBarStyle: { paddingTop: 4, paddingBottom: 6, minHeight: 52 },
        tabBarIcon: ({ focused }) => getTabIcon(route.name as keyof ModeratorStackParamList, focused),
      })}
    >
      <Tab.Screen name="ModeratorHome" component={ModeratorHomeScreen} options={{ tabBarLabel: "Home" }} />
      <Tab.Screen name="ModeratorQueue" component={ModeratorQueueScreen} options={{ tabBarLabel: "Queue" }} />
      <Tab.Screen name="ModeratorContent" component={ModeratorContentScreen} options={{ tabBarLabel: "Content" }} />
      <Tab.Screen name="ModeratorUsers" component={ModeratorUsersScreen} options={{ tabBarLabel: "Users" }} />
      <Tab.Screen name="ModeratorLogs" component={ModeratorLogsScreen} options={{ tabBarLabel: "Logs" }} />
      <Tab.Screen name="ModeratorSettings" component={ModeratorSettingsScreen} options={{ tabBarLabel: "Settings" }} />
    </Tab.Navigator>
  );
}
