import { useCallback, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View, type DimensionValue } from "react-native";
import { useFocusEffect } from "expo-router";
import { getWeeklyStudyStats, type WeeklyStudyStats } from "../../src/services/stats-repository";
import type { Weekday } from "../../src/types/weekly-plan";

const labels: Record<Weekday, string> = {
  saturday: "شنبه", sunday: "یکشنبه", monday: "دوشنبه", tuesday: "سه‌شنبه",
  wednesday: "چهارشنبه", thursday: "پنجشنبه", friday: "جمعه"
};

function hours(minutes: number): string {
  const value = minutes / 60;
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

function percentageWidth(value: number): DimensionValue {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));
  return `${clamped}%`;
}

export default function StatsScreen() {
  const [stats, setStats] = useState<WeeklyStudyStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try { setStats(await getWeeklyStudyStats()); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "دریافت گزارش ناموفق بود."); }
    finally { setLoading(false); }
  }, []);

  useFocusEffect(useCallback(() => { void refresh(); }, [refresh]));

  const completion = stats && stats.totalTasks > 0
    ? Math.round(stats.completedTasks / stats.totalTasks * 100)
    : 0;
  const maxMinutes = Math.max(1, ...(stats?.days.map(day => day.plannedMinutes) ?? [1]));

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.eyebrow}>STUDYFLOW</Text>
      <Text style={styles.title}>گزارش عملکرد</Text>
      <Text style={styles.subtitle}>نمای کلی برنامه و زمان مطالعه ثبت‌شده در هفته واردشده</Text>

      {loading ? <View style={styles.center}><ActivityIndicator size="large" color="#2563EB" /><Text style={styles.muted}>در حال محاسبه گزارش...</Text></View>
      : error ? <View style={styles.card}><Text style={styles.error}>{error}</Text></View>
      : !stats?.weekId ? <View style={styles.empty}><Text style={styles.emptyTitle}>هنوز برنامه‌ای وارد نشده</Text><Text style={styles.muted}>برای مشاهده گزارش، ابتدا فایل JSON برنامه هفتگی را از بخش «برنامه» وارد کن.</Text></View>
      : <>
        <View style={styles.weekCard}>
          <Text style={styles.weekLabel}>برنامه فعال بر اساس آخرین ورود</Text>
          <Text style={styles.weekTitle}>{stats.weekTitle || stats.weekId}</Text>
          <Text style={styles.weekId}>{stats.weekId}</Text>
        </View>

        <View style={styles.metrics}>
          <View style={styles.metric}><Text style={styles.metricValue}>{hours(stats.actualMinutes)}</Text><Text style={styles.metricLabel}>ساعت واقعی</Text></View>
          <View style={styles.metric}><Text style={styles.metricValue}>{hours(stats.plannedMinutes)}</Text><Text style={styles.metricLabel}>ساعت برنامه</Text></View>
          <View style={styles.metric}><Text style={styles.metricValue}>{completion}٪</Text><Text style={styles.metricLabel}>تکمیل پارت‌ها</Text></View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>پیشرفت کلی</Text>
          <View style={styles.progressTrack}><View style={[styles.progressFill, { width: percentageWidth(completion) }]} /></View>
          <Text style={styles.progressText}>{stats.completedTasks} پارت از {stats.totalTasks} پارت تکمیل شده</Text>
          <Text style={styles.actualNote}>زمان واقعی از جلسات تمرکز پومودوروی کامل‌شده محاسبه می‌شود؛ تیک‌زدن پارت به‌تنهایی زمان واقعی ایجاد نمی‌کند.</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>جزئیات روزانه</Text>
          {stats.days.map(day => {
            const ratio = day.plannedMinutes > 0 ? Math.min(100, day.actualMinutes / day.plannedMinutes * 100) : 0;
            return (
              <View key={day.dayId} style={styles.day}>
                <View style={styles.dayTop}>
                  <Text style={styles.dayName}>{labels[day.dayId]}</Text>
                  <Text style={styles.dayNumbers}>{hours(day.actualMinutes)} از {hours(day.plannedMinutes)} ساعت</Text>
                </View>
                <View style={styles.progressTrack}><View style={[styles.dayFill, { width: percentageWidth(ratio) }]} /></View>
                <Text style={styles.dayMeta}>{day.completedTasks} از {day.totalTasks} پارت تکمیل‌شده</Text>
              </View>
            );
          })}
        </View>
      </>}
      <Text style={styles.footer}>این گزارش آفلاین و بر اساس داده‌های ذخیره‌شده روی همین دستگاه است. در حال حاضر مبنا، آخرین برنامه واردشده است؛ تشخیص خودکار هفته جاری در مرحله بعد تکمیل می‌شود.</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 22, paddingTop: 58, paddingBottom: 40, backgroundColor: "#F8FAFC" },
  eyebrow: { color: "#2563EB", fontSize: 11, fontWeight: "900", letterSpacing: 2 },
  title: { marginTop: 8, fontSize: 28, fontWeight: "800", color: "#0F172A", textAlign: "right" },
  subtitle: { marginTop: 7, color: "#64748B", lineHeight: 22, textAlign: "right" },
  center: { alignItems: "center", padding: 36 },
  muted: { marginTop: 10, color: "#64748B", lineHeight: 22, textAlign: "right" },
  empty: { marginTop: 24, padding: 20, backgroundColor: "#FFFFFF", borderRadius: 16 },
  emptyTitle: { fontSize: 17, fontWeight: "800", color: "#0F172A", textAlign: "right" },
  weekCard: { marginTop: 22, padding: 18, backgroundColor: "#EFF6FF", borderRadius: 16 },
  weekLabel: { color: "#1D4ED8", textAlign: "right", fontSize: 12 },
  weekTitle: { marginTop: 6, color: "#1E3A8A", fontSize: 18, fontWeight: "800", textAlign: "right" },
  weekId: { marginTop: 4, color: "#64748B", textAlign: "right", fontSize: 11 },
  metrics: { flexDirection: "row-reverse", gap: 8, marginTop: 14 },
  metric: { flex: 1, paddingVertical: 16, paddingHorizontal: 6, backgroundColor: "#FFFFFF", borderRadius: 14, alignItems: "center", borderWidth: 1, borderColor: "#E2E8F0" },
  metricValue: { color: "#0F172A", fontSize: 21, fontWeight: "800" },
  metricLabel: { marginTop: 5, color: "#64748B", fontSize: 11 },
  card: { marginTop: 16, padding: 18, backgroundColor: "#FFFFFF", borderRadius: 16, borderWidth: 1, borderColor: "#E2E8F0" },
  sectionTitle: { color: "#0F172A", fontSize: 17, fontWeight: "800", textAlign: "right", marginBottom: 12 },
  progressTrack: { height: 9, backgroundColor: "#E2E8F0", borderRadius: 9, overflow: "hidden" },
  progressFill: { height: 9, backgroundColor: "#16A34A", borderRadius: 9 },
  progressText: { marginTop: 9, color: "#334155", textAlign: "right", fontWeight: "700", fontSize: 12 },
  actualNote: { marginTop: 9, color: "#94A3B8", fontSize: 11, lineHeight: 19, textAlign: "right" },
  day: { marginTop: 13 },
  dayTop: { flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center", marginBottom: 7 },
  dayName: { color: "#334155", fontWeight: "700" },
  dayNumbers: { color: "#64748B", fontSize: 12 },
  dayFill: { height: 9, backgroundColor: "#2563EB", borderRadius: 9 },
  dayMeta: { marginTop: 5, color: "#94A3B8", textAlign: "right", fontSize: 11 },
  error: { color: "#B91C1C", textAlign: "right" },
  footer: { marginTop: 18, color: "#94A3B8", fontSize: 11, lineHeight: 19, textAlign: "center" }
});
