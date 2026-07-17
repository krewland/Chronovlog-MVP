import { Tabs } from "expo-router";
import { Text } from "react-native";

function TabIcon({ symbol, color }: { symbol: string; color: string }) {
  return <Text style={{ fontSize: 20, color }}>{symbol}</Text>;
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: "#0B0B0F" },
        headerTintColor: "#fff",
        tabBarStyle: { backgroundColor: "#0B0B0F", borderTopColor: "#1F1F26" },
        tabBarActiveTintColor: "#fff",
        tabBarInactiveTintColor: "#666",
      }}
    >
      <Tabs.Screen
        name="circles"
        options={{ title: "Circles", tabBarIcon: ({ color }) => <TabIcon symbol="◎" color={color} /> }}
      />
      <Tabs.Screen
        name="feed"
        options={{ title: "Today", tabBarIcon: ({ color }) => <TabIcon symbol="▦" color={color} /> }}
      />
      <Tabs.Screen
        name="camera"
        options={{ title: "Record", tabBarIcon: ({ color }) => <TabIcon symbol="●" color={color} /> }}
      />
      <Tabs.Screen
        name="profile"
        options={{ title: "Profile", tabBarIcon: ({ color }) => <TabIcon symbol="◐" color={color} /> }}
      />
    </Tabs>
  );
}
