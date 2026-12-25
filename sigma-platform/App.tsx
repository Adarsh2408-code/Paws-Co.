import { useEffect } from "react";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { QueryClientProvider } from "@tanstack/react-query";
import "./i18n";
import { loadPersistedLanguage } from "./i18n";
import { queryClient } from "./utils/queryClient";
import RootNavigator from "./navigation";

export default function App() {
  useEffect(() => {
    void loadPersistedLanguage().catch(() => {
      // Fallback language ('en') is already configured in i18n/index.ts.
    });
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <SafeAreaProvider>
          <StatusBar style="dark" />
          <RootNavigator />
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </QueryClientProvider>
  );
}
