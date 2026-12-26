import { useCallback, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { getWeeklyStudyStats, type WeeklyStudyStats } from "../../src/services/stats-repository";
import type { Weekday } from "../../src/types/weekly-plan";

const labels: Record<Weekday, string> = {
  saturday: "شنبه", sunday: "یکشنبه", monday: "دوشنبه", tuesday: "سه‌شنبه",
  wednesday: "چهارشنبه", thursday: "پنجشنبه", friday: "جمعه"
};
const hours = (minutes: number) => `${Math.floor(minutes / 60)} ساعت و ${minutes % 60} دقیقه`;

export default function StatsScreen() {
  const [stats, setStats] = useState<WeeklyStudyStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try { setStats(await getWeeklyStudyStats()); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "گزارش عملکرد بارگذاری نشد."); }
    finally { setLoading(false); }
  }, []);

  useFocusEffect(useCallback(() => { void refresh(); }, [refresh]));

  if (loading && !stats) return <View style={styles.center}><ActivityIndicator size="large" /><Text style={styles.muted}>در حال محاسبه گزارش...</Text></View>;

  if (!stats?.weekId) return <View style={styles.container}><Text style={styles.title}>گزارش عملکرد</Text><Text style={styles.empty}>هنوز برنامه هفتگی وارد نشده است. ابتدا برنامه‌ات را از بخش «برنامه» وارد کن.</Text></View>;

  const completion = stats.totalTasks ? Math.round(stats.completedTasks / stats.totalTasks * 100) : 0;
  const timeProgress = stats.plannedMinutes ? Math.min(100, Math.round(stats.actualMinutes / stats.plannedMinutes * 100)) : 0;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>گزارش عملکرد</Text>
      <Text style={styles.subtitle}>{stats.weekTitle || stats.weekId}</Text>
      {!!error && <Text style={styles.error}>{error}</Text>}
      <View style={styles.summary}>
        <Text style={styles.summaryLabel}>زمان مطالعه ثبت‌شده</Text>
        <Text style={styles.big}>{hours(stats.actualMinutes)}</Text>
        <Text style={styles.muted}>از {hours(stats.plannedMinutes)} برنامه‌ریزی‌شده</Text>
        <View style={styles.track}><View style={[styles.fill, { width: `${timeProgress}%` }]} /></View>
      </View>
      <View style={styles.metrics}>
        <View style={styles.metric}><Text style={styles.metricValue}>{stats.completedTasks}/{stats.totalTasks}</Text><Text style={styles.metricLabel}>پارت تکمیل‌شده</Text></View>
        <View style={styles.metric}><Text style={styles.metricValue}>{completion}٪</Text><Text style={styles.metricLabel}>درصد تکمیل پارت‌ها</Text></View>
      </View>
      <Text style={styles.section}>جزئیات روزانه</Text>
      {stats.days.map(day => {
        const percent = day.totalTasks ? Math.round(day.completedTasks / day.totalTasks * 100) : 0;
        return (
          <View key={day.dayId} style={styles.day}>
            <View style={styles.dayHeader}>
              <Text style={styles.dayTitle}>{labels[day.dayId]}</Text>
              <Text style={styles.dayTime}>{hours(day.actualMinutes)} / {hours(day.plannedMinutes)}</Text>
            </View>
            <View style={styles.dayFooter}>
              <Text style={styles.muted}>{day.completedTasks} از {day.totalTasks} پارت · {percent}٪</Text>
              <View style={styles.smallTrack}><View style={[styles.fill, { width: `${percent}%` }]} /></View>
            </View>
          </View>
        );
      })}
      <Text style={styles.note}>زمان واقعی از جلسات مطالعه کامل‌شده پومودورو ثبت می‌شود. پارت‌هایی که بدون پومودورو تکمیل می‌کنی در درصد تکمیل حساب می‌شوند، اما زمان واقعی آن‌ها فقط با جلسه مطالعه ثبت می‌شود.</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 20, paddingTop: 54, backgroundColor: "#F8FAFC" },
  center: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#F8FAFC", gap: 12 },
  title: { fontSize: 27, fontWeight: "800", color: "#0F172A", textAlign: "right" },
  subtitle: { marginTop: 6, color: "#64748B", textAlign: "right" },
  summary: { marginTop: 22, padding: 20, borderRadius: 18, backgroundColor: "#FFFFFF" },
  summaryLabel: { color: "#64748B", textAlign: "right", fontWeight: "600" },
  big: { marginTop: 8, color: "#15803D", fontSize: 27, fontWeight: "800", textAlign: "right" },
  muted: { marginTop: 5, color: "#64748B", fontSize: 12, textAlign: "right" },
  track: { height: 9, marginTop: 16, borderRadius: 8, backgroundColor: "#E2E8F0", overflow: "hidden" },
  smallTrack: { width: 90, height: 6, borderRadius: 8, backgroundColor: "#E2E8F0", overflow: "hidden" },
  fill: { height: "100%", borderRadius: 8, backgroundColor: "#16A34A" },
  metrics: { flexDirection: "row", gap: 12, marginTop: 12 },
  metric: { flex: 1, padding: 16, borderRadius: 14, backgroundColor: "#FFFFFF", alignItems: "center" },
  metricValue: { fontSize: 22, fontWeight: "800", color: "#0F172A" },
  metricLabel: { marginTop: 5, fontSize: 12, color: "#64748B" },
  section: { marginTop: 26, marginBottom: 10, fontSize: 19, fontWeight: "800", color: "#0F172A", textAlign: "right" },
  day: { marginTop: 9, padding: 14, borderRadius: 13, backgroundColor: "#FFFFFF" },
  dayHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  dayTitle: { fontWeight: "800", color: "#0F172A" },
  dayTime: { fontSize: 12, color: "#475569" },
  dayFooter: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 9 },
  note: { marginTop: 18, marginBottom: 20, color: "#94A3B8", fontSize: 12, lineHeight: 20, textAlign: "right" },
  empty: { marginTop: 18, color: "#64748B", textAlign: "right", lineHeight: 24 },
  error: { marginTop: 12, color: "#B91C1C", textAlign: "right" }
});
