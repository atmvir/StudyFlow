import { StyleSheet, Text, View } from "react-native";

export default function TodayScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>StudyFlow</Text>
      <Text style={styles.subtitle}>برنامه امروزت، یک قدم در هر لحظه.</Text>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>هنوز برنامه‌ای وارد نشده</Text>
        <Text style={styles.body}>برای شروع، از بخش «برنامه» فایل JSON برنامه هفتگی خودت را وارد کن.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, paddingTop: 64, backgroundColor: "#F8FAFC" },
  title: { fontSize: 30, fontWeight: "800", color: "#0F172A" },
  subtitle: { marginTop: 8, fontSize: 15, color: "#64748B" },
  card: { marginTop: 32, padding: 20, borderRadius: 18, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#E2E8F0" },
  cardTitle: { fontSize: 17, fontWeight: "700", color: "#0F172A" },
  body: { marginTop: 8, fontSize: 14, lineHeight: 22, color: "#64748B" }
});
