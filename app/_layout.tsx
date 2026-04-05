import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";

import { AuthProvider } from "@/src/features/auth/auth-context";

export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: {
            backgroundColor: "#fffaf5",
          },
          headerTintColor: "#2d1f14",
          contentStyle: {
            backgroundColor: "#f7f0e8",
          },
        }}
      />
    </AuthProvider>
  );
}
