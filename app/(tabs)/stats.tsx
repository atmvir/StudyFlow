import { StyleSheet, Text, View } from "react-native";

export default function StatsScreen() {
  return <View style={styles.container}><Text style={styles.title}>گزارش عملکرد</Text><Text style={styles.body}>گزارش‌ها پس از پیاده‌سازی دیتابیس و ثبت فعالیت‌ها نمایش داده می‌شوند.</Text></View>;
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, paddingTop: 64, backgroundColor: "#F8FAFC" },
  title: { fontSize: 26, fontWeight: "800", color: "#0F172A" },
  body: { marginTop: 12, color: "#64748B", lineHeight: 22 }
});
