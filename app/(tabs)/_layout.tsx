import { Tabs } from "expo-router";

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: "#fffaf5" },
        headerTintColor: "#2d1f14",
        tabBarStyle: { backgroundColor: "#fffaf5" },
        tabBarActiveTintColor: "#9f3a1d",
      }}
    >
      <Tabs.Screen name="groups" options={{ title: "Mis grupos" }} />
      <Tabs.Screen name="profile" options={{ title: "Perfil" }} />
    </Tabs>
  );
}
