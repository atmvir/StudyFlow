import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

export default function TabLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: "#16A34A" }}>
      <Tabs.Screen
        name="index"
        options={{
          title: "امروز",
          tabBarIcon: ({ color, size }) => <Ionicons name="today-outline" size={size} color={color} />
        }}
      />
      <Tabs.Screen
        name="planner"
        options={{
          title: "برنامه",
          tabBarIcon: ({ color, size }) => <Ionicons name="calendar-outline" size={size} color={color} />
        }}
      />
      <Tabs.Screen
        name="pomodoro"
        options={{
          title: "پومودورو",
          tabBarIcon: ({ color, size }) => <Ionicons name="timer-outline" size={size} color={color} />
        }}
      />
      <Tabs.Screen
        name="routine"
        options={{
          title: "روتین",
          tabBarIcon: ({ color, size }) => <Ionicons name="repeat-outline" size={size} color={color} />
        }}
      />
      <Tabs.Screen
        name="stats"
        options={{
          title: "گزارش",
          tabBarIcon: ({ color, size }) => <Ionicons name="stats-chart-outline" size={size} color={color} />
        }}
      />
    </Tabs>
  );
}
