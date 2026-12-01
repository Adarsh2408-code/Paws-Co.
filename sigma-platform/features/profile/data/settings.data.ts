import type { SettingsSectionConfig } from "../types/settings.types";

function detailParams(title: string, itemId: string) {
  return { title, itemId };
}

export const settingsSections: SettingsSectionConfig[] = [
  {
    section: "Appearance",
    items: [
      {
        id: "dark-mode",
        title: "Dark Mode",
        subtitle: "Switch between light and dark theme",
        icon: "sliders",
        kind: "toggle",
        toggleKey: "dark-mode",
      },
    ],
  },
  {
    section: "Account",
    items: [
      { id: "personal-info", title: "Personal Information", subtitle: "Name, email, phone", icon: "user", kind: "link", routeName: "SettingsDetail", routeParams: detailParams("Personal Information", "personal-info") },
      { id: "username", title: "Username", subtitle: "Update your handle", icon: "at", kind: "link", routeName: "SettingsDetail", routeParams: detailParams("Username", "username") },
      { id: "profile-type", title: "Profile Type", subtitle: "Sigma General, Gold, Enterprise", icon: "id", kind: "link", routeName: "SettingsDetail", routeParams: detailParams("Profile Type", "profile-type") },
      { id: "switch-account", title: "Switch Account / Add Account", icon: "switch", kind: "link", routeName: "SettingsDetail", routeParams: detailParams("Switch Account", "switch-account") },
      { id: "export-data", title: "Export Data", subtitle: "Download your account data archive", icon: "download", kind: "link", routeName: "SettingsDetail", routeParams: detailParams("Export Data", "export-data") },
      { id: "disable-profile", title: "Disable Profile", subtitle: "Temporarily disable your profile visibility", icon: "status", kind: "destructive", routeName: "SettingsDetail", routeParams: detailParams("Disable Profile", "disable-profile") },
      { id: "delete-profile", title: "Delete Profile", subtitle: "Permanently delete your profile and content", icon: "power", kind: "destructive", routeName: "SettingsDetail", routeParams: detailParams("Delete Profile", "delete-profile") },
    ],
  },
  {
    section: "Privacy & Safety",
    items: [
      { id: "blocked-users", title: "Blocked Users", icon: "block", kind: "link", routeName: "SettingsDetail", routeParams: detailParams("Blocked Users", "blocked-users") },
      { id: "activity-status", title: "Activity Status", subtitle: "Show online visibility", icon: "status", kind: "toggle", toggleKey: "activity-status" },
      { id: "data-permissions", title: "Data & Permissions", icon: "shield", kind: "link", routeName: "SettingsDetail", routeParams: detailParams("Data & Permissions", "data-permissions") },
    ],
  },
  {
    section: "Notifications",
    items: [
      { id: "push-notifications", title: "Push Notifications", icon: "bell", kind: "toggle", toggleKey: "push-notifications" },
      { id: "email-notifications", title: "Email Notifications", icon: "mail", kind: "toggle", toggleKey: "email-notifications" },
      { id: "message-notifications", title: "Message Notifications", icon: "message", kind: "toggle", toggleKey: "message-notifications" },
      { id: "marketing-preferences", title: "Marketing Preferences", icon: "megaphone", kind: "link", routeName: "SettingsDetail", routeParams: detailParams("Marketing Preferences", "marketing-preferences") },
    ],
  },
  {
    section: "Regional & Language",
    items: [
      {
        id: "language-timezone",
        title: "Language & time zone",
        subtitle: "BCP 47 language code and IANA timezone",
        icon: "sliders",
        kind: "link",
        routeName: "SettingsDetail",
        routeParams: detailParams("Language & time zone", "regional-settings"),
      },
    ],
  },
  {
    section: "Security",
    items: [
      { id: "change-password", title: "Change Password", icon: "key", kind: "link", routeName: "SettingsDetail", routeParams: detailParams("Change Password", "change-password") },
      { id: "two-fa", title: "Two-Factor Authentication", icon: "checkShield", kind: "link", routeName: "SettingsDetail", routeParams: detailParams("Two-Factor Authentication", "two-fa") },
      { id: "login-activity", title: "Login Activity", subtitle: "Devices and sessions", icon: "phone", kind: "link", routeName: "SettingsDetail", routeParams: detailParams("Login Activity", "login-activity") },
      { id: "logout-all", title: "Logout from all devices", icon: "power", kind: "destructive", routeName: "SettingsDetail", routeParams: detailParams("Logout from all devices", "logout-all") },
    ],
  },
  {
    section: "Commerce & Payments",
    items: [
      { id: "payments", title: "Payment Methods", icon: "card", kind: "link", routeName: "SettingsDetail", routeParams: detailParams("Payment Methods", "payments") },
      { id: "billing", title: "Billing & Invoices", icon: "receipt", kind: "link", routeName: "SettingsDetail", routeParams: detailParams("Billing & Invoices", "billing") },
      { id: "orders", title: "Orders & Purchases", icon: "box", kind: "link", routeName: "SettingsDetail", routeParams: detailParams("Orders & Purchases", "orders") },
      { id: "payouts", title: "Payouts", subtitle: "For creators and business profiles", icon: "wallet", kind: "link", routeName: "SettingsDetail", routeParams: detailParams("Payouts", "payouts") },
    ],
  },
  {
    section: "Learning",
    items: [
      { id: "my-courses", title: "My Courses", icon: "graduation", kind: "link", routeName: "SettingsDetail", routeParams: detailParams("My Courses", "my-courses") },
      { id: "progress-certs", title: "Progress & Certificates", icon: "chart", kind: "link", routeName: "SettingsDetail", routeParams: detailParams("Progress & Certificates", "progress-certs") },
      { id: "downloads", title: "Downloaded Content", icon: "download", kind: "link", routeName: "SettingsDetail", routeParams: detailParams("Downloaded Content", "downloads") },
      { id: "learning-prefs", title: "Learning Preferences", icon: "sliders", kind: "link", routeName: "SettingsDetail", routeParams: detailParams("Learning Preferences", "learning-prefs") },
    ],
  },
  {
    section: "Business / Creator Tools",
    items: [
      { id: "products", title: "Manage Products", icon: "bag", kind: "link", routeName: "SettingsDetail", routeParams: detailParams("Manage Products", "products") },
      { id: "demo-booking", title: "Demo Booking Settings", icon: "calendar", kind: "link", routeName: "SettingsDetail", routeParams: detailParams("Demo Booking Settings", "demo-booking") },
      { id: "analytics", title: "Analytics Overview", icon: "barChart", kind: "link", routeName: "SettingsDetail", routeParams: detailParams("Analytics Overview", "analytics") },
      { id: "monetization", title: "Monetization Settings", icon: "briefcase", kind: "link", routeName: "SettingsDetail", routeParams: detailParams("Monetization Settings", "monetization") },
    ],
  },
  {
    section: "Support & Legal",
    items: [
      { id: "help-center", title: "Help Center", icon: "help", kind: "link", routeName: "SettingsDetail", routeParams: detailParams("Help Center", "help-center") },
      { id: "contact-support", title: "Contact Support", icon: "support", kind: "link", routeName: "SettingsDetail", routeParams: detailParams("Contact Support", "contact-support") },
      { id: "terms", title: "Terms of Service", icon: "doc", kind: "link", routeName: "SettingsDetail", routeParams: detailParams("Terms of Service", "terms") },
      { id: "privacy-policy", title: "Privacy Policy", icon: "privacy", kind: "link", routeName: "SettingsDetail", routeParams: detailParams("Privacy Policy", "privacy-policy") },
    ],
  },
  {
    section: "Logout",
    items: [
      { id: "logout", title: "Logout", subtitle: "You can sign in again anytime", icon: "power", kind: "destructive", routeName: "SettingsDetail", routeParams: detailParams("Logout", "logout") },
    ],
  },
];
