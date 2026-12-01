import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { SvgXml } from "react-native-svg";
import AdminAnalyticsScreen from "../features/admin/screens/AdminAnalyticsScreen";
import AdminAuditLogsScreen from "../features/admin/screens/AdminAuditLogsScreen";
import AdminHomeScreen from "../features/admin/screens/AdminHomeScreen";
import AdminPostsScreen from "../features/admin/screens/AdminPostsScreen";
import AdminReportsScreen from "../features/admin/screens/AdminReportsScreen";
import AdminRolesScreen from "../features/admin/screens/AdminRolesScreen";
import AdminSettingsScreen from "../features/admin/screens/AdminSettingsScreen";
import AdminUsersScreen from "../features/admin/screens/AdminUsersScreen";
import type { AdminStackParamList } from "./types";

const Tab = createBottomTabNavigator<AdminStackParamList>();

const homeIconXml = `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M3 16.5V8.4L10 3L17 8.4V16.5H12.6V11.4H7.4V16.5H3Z" fill="#94A3B8"/></svg>`;
const usersIconXml = `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M7 9C8.66 9 10 7.66 10 6C10 4.34 8.66 3 7 3C5.34 3 4 4.34 4 6C4 7.66 5.34 9 7 9ZM13 9C14.38 9 15.5 7.88 15.5 6.5C15.5 5.12 14.38 4 13 4C11.62 4 10.5 5.12 10.5 6.5C10.5 7.88 11.62 9 13 9ZM7 10.5C4.79 10.5 1 11.61 1 13.82V16H13V13.82C13 11.61 9.21 10.5 7 10.5ZM13 10.5C12.73 10.5 12.42 10.52 12.1 10.57C13.2 11.37 14 12.45 14 13.82V16H19V14.5C19 12.84 15.83 10.5 13 10.5Z" fill="#94A3B8"/></svg>`;
const postsIconXml = `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M4 3.5H16C16.83 3.5 17.5 4.17 17.5 5V15C17.5 15.83 16.83 16.5 16 16.5H4C3.17 16.5 2.5 15.83 2.5 15V5C2.5 4.17 3.17 3.5 4 3.5ZM4 6.2V13.8H16V6.2H4Z" fill="#94A3B8"/></svg>`;
const reportsIconXml = `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M10 2L2.5 5.5V10.2C2.5 14.1 5.7 17.55 10 18.5C14.3 17.55 17.5 14.1 17.5 10.2V5.5L10 2ZM10 6.3C10.61 6.3 11.1 6.79 11.1 7.4V10.3C11.1 10.91 10.61 11.4 10 11.4C9.39 11.4 8.9 10.91 8.9 10.3V7.4C8.9 6.79 9.39 6.3 10 6.3ZM10 14.2C9.38 14.2 8.9 13.72 8.9 13.1C8.9 12.48 9.38 12 10 12C10.62 12 11.1 12.48 11.1 13.1C11.1 13.72 10.62 14.2 10 14.2Z" fill="#94A3B8"/></svg>`;
const analyticsIconXml = `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M3 16.5V4.5H5.2V16.5H3ZM7.4 16.5V9.4H9.6V16.5H7.4ZM11.8 16.5V6.7H14V16.5H11.8ZM16.2 16.5V2.5H18.4V16.5H16.2Z" fill="#94A3B8"/></svg>`;
const rolesIconXml = `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M10 2.5L3.5 5.2V9.6C3.5 13.3 6 16.7 10 17.8C14 16.7 16.5 13.3 16.5 9.6V5.2L10 2.5ZM8.8 10.8L7.2 9.2L6.1 10.3L8.8 13L13.9 7.9L12.8 6.8L8.8 10.8Z" fill="#94A3B8"/></svg>`;
const logsIconXml = `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M5 2.5H12.2L16.5 6.8V17.5H5V2.5ZM11.5 3.8V7.5H15.2L11.5 3.8ZM7 9V10.4H14V9H7ZM7 12V13.4H14V12H7Z" fill="#94A3B8"/></svg>`;
const settingsIconXml = `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M8.95 2H11.05L11.35 3.63C11.84 3.77 12.29 3.96 12.7 4.2L14.16 3.34L15.66 4.84L14.8 6.3C15.04 6.71 15.23 7.16 15.37 7.65L17 7.95V10.05L15.37 10.35C15.23 10.84 15.04 11.29 14.8 11.7L15.66 13.16L14.16 14.66L12.7 13.8C12.29 14.04 11.84 14.23 11.35 14.37L11.05 16H8.95L8.65 14.37C8.16 14.23 7.71 14.04 7.3 13.8L5.84 14.66L4.34 13.16L5.2 11.7C4.96 11.29 4.77 10.84 4.63 10.35L3 10.05V7.95L4.63 7.65C4.77 7.16 4.96 6.71 5.2 6.3L4.34 4.84L5.84 3.34L7.3 4.2C7.71 3.96 8.16 3.77 8.65 3.63L8.95 2ZM10 7C8.34 7 7 8.34 7 10C7 11.66 8.34 13 10 13C11.66 13 13 11.66 13 10C13 8.34 11.66 7 10 7Z" fill="#94A3B8"/></svg>`;

function withColor(xml: string, color: string) {
  return xml.replace(/fill="#[A-Fa-f0-9]{6}"/g, `fill="${color}"`);
}

function getTabIcon(routeName: keyof AdminStackParamList, focused: boolean) {
  const color = focused ? "#0F172A" : "#94A3B8";
  const iconMap: Record<keyof AdminStackParamList, string> = {
    AdminHome: homeIconXml,
    AdminUsers: usersIconXml,
    AdminPosts: postsIconXml,
    AdminReports: reportsIconXml,
    AdminAnalytics: analyticsIconXml,
    AdminRoles: rolesIconXml,
    AdminAuditLogs: logsIconXml,
    AdminSettings: settingsIconXml,
  };
  return <SvgXml xml={withColor(iconMap[routeName], color)} width={20} height={20} />;
}

export default function AdminStack() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: "#0F172A",
        tabBarInactiveTintColor: "#94A3B8",
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
        tabBarStyle: { paddingTop: 4, paddingBottom: 6, minHeight: 52 },
        tabBarIcon: ({ focused }) => getTabIcon(route.name as keyof AdminStackParamList, focused),
      })}
    >
      <Tab.Screen name="AdminHome" component={AdminHomeScreen} options={{ tabBarLabel: "Home" }} />
      <Tab.Screen name="AdminUsers" component={AdminUsersScreen} options={{ tabBarLabel: "Users" }} />
      <Tab.Screen name="AdminPosts" component={AdminPostsScreen} options={{ tabBarLabel: "Posts" }} />
      <Tab.Screen name="AdminReports" component={AdminReportsScreen} options={{ tabBarLabel: "Reports" }} />
      <Tab.Screen name="AdminAnalytics" component={AdminAnalyticsScreen} options={{ tabBarLabel: "Analytics" }} />
      <Tab.Screen name="AdminRoles" component={AdminRolesScreen} options={{ tabBarLabel: "Roles" }} />
      <Tab.Screen name="AdminAuditLogs" component={AdminAuditLogsScreen} options={{ tabBarLabel: "Logs" }} />
      <Tab.Screen name="AdminSettings" component={AdminSettingsScreen} options={{ tabBarLabel: "Settings" }} />
    </Tab.Navigator>
  );
}
