import { StyleSheet, Text, View } from "react-native";

export default function PomodoroScreen() {
  return <View style={styles.container}><Text style={styles.title}>پومودورو</Text><Text style={styles.timer}>25:00</Text><Text style={styles.body}>۲۵ دقیقه مطالعه · ۵ دقیقه استراحت</Text></View>;
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#F8FAFC" },
  title: { fontSize: 26, fontWeight: "800", color: "#0F172A" },
  timer: { marginTop: 24, fontSize: 64, fontWeight: "800", color: "#16A34A" },
  body: { marginTop: 12, color: "#64748B" }
});
