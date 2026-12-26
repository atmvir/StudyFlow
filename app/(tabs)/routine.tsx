import { StyleSheet, Text, View } from "react-native";

export default function RoutineScreen() {
  return <View style={styles.container}><Text style={styles.title}>روتین حل مسئله</Text><Text style={styles.body}>یادآوری‌های روزانه: 08:00 · 14:00 · 22:30</Text></View>;
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, paddingTop: 64, backgroundColor: "#F8FAFC" },
  title: { fontSize: 26, fontWeight: "800", color: "#0F172A" },
  body: { marginTop: 12, color: "#64748B", lineHeight: 22 }
});
