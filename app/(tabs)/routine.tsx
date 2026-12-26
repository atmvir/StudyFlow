import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Switch, Text, View } from "react-native";
import { getRoutineReminderSchedule, getRoutineRemindersEnabled, setRoutineRemindersEnabled } from "../../src/services/routine-reminders";
import { DEFAULT_PROBLEM_ROUTINE_REMINDERS } from "../../src/constants/study-settings";

export default function RoutineScreen() {
  const [enabled, setEnabled] = useState(false);
  const [scheduled, setScheduled] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const refresh = useCallback(async () => {
    try {
      const [isEnabled, times] = await Promise.all([
        getRoutineRemindersEnabled(),
        getRoutineReminderSchedule()
      ]);
      setEnabled(isEnabled);
      setScheduled(times);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "بازیابی وضعیت یادآورها ناموفق بود.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const toggle = async (value: boolean) => {
    if (saving) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      await setRoutineRemindersEnabled(value);
      const times = await getRoutineReminderSchedule();
      setEnabled(value);
      setScheduled(times);
      setMessage(value ? "یادآوری‌های روزانه فعال شدند." : "یادآوری‌های روزانه غیرفعال شدند.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "تغییر وضعیت یادآورها انجام نشد.");
      await refresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.eyebrow}>STUDYFLOW</Text>
      <Text style={styles.title}>روتین حل مسئله</Text>
      <Text style={styles.subtitle}>هر روز چند دقیقه برای حل یک مسئله وقت بگذار؛ استمرار از حجم مهم‌تر است.</Text>

      <View style={styles.card}>
        <View style={styles.settingRow}>
          <View style={styles.settingText}>
            <Text style={styles.heading}>یادآوری روزانه</Text>
            <Text style={styles.description}>{enabled ? "یادآورها فعال هستند." : "برای دریافت اعلان، این گزینه را روشن کن."}</Text>
          </View>
          {saving || loading ? <ActivityIndicator color="#2563EB" /> : (
            <Switch value={enabled} onValueChange={(value) => void toggle(value)} />
          )}
        </View>
        <View style={styles.divider} />
        <Text style={styles.sectionTitle}>زمان‌های یادآوری</Text>
        {DEFAULT_PROBLEM_ROUTINE_REMINDERS.map((time) => (
          <View key={time} style={styles.timeRow}>
            <Text style={styles.time}>{time}</Text>
            <Text style={styles.timeLabel}>{time === "08:00" ? "شروع روز" : time === "14:00" ? "میانه روز" : "جمع‌بندی شب"}</Text>
            <Text style={[styles.status, scheduled.includes(time) ? styles.active : styles.inactive]}>
              {scheduled.includes(time) ? "زمان‌بندی شده" : "غیرفعال"}
            </Text>
          </View>
        ))}
      </View>

      <View style={styles.noteCard}>
        <Text style={styles.noteTitle}>روش استفاده</Text>
        <Text style={styles.note}>۱. اعلان‌ها را فعال کن و در صورت درخواست، مجوز Android را بده.</Text>
        <Text style={styles.note}>۲. در هر یادآوری، یک مسئله انتخاب کن و بدون نگاه‌کردن به پاسخ تلاش کن حلش کنی.</Text>
        <Text style={styles.note}>۳. اگر اعلان‌ها نمایش داده نشدند، مجوز Notifications و محدودیت باتری برنامه را در تنظیمات Android بررسی کن.</Text>
      </View>

      {!!message && <Text style={styles.success}>{message}</Text>}
      {!!error && <Text style={styles.error}>{error}</Text>}
      <Text style={styles.footer}>یادآورها به‌صورت محلی روی همین دستگاه زمان‌بندی می‌شوند و برای کارکردن به اینترنت یا حساب کاربری نیاز ندارند.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 22, paddingTop: 58, backgroundColor: "#F8FAFC" },
  eyebrow: { color: "#2563EB", fontSize: 11, fontWeight: "900", letterSpacing: 2 },
  title: { marginTop: 8, fontSize: 28, fontWeight: "800", color: "#0F172A", textAlign: "right" },
  subtitle: { marginTop: 8, color: "#64748B", lineHeight: 23, textAlign: "right" },
  card: { marginTop: 24, padding: 18, backgroundColor: "#FFFFFF", borderRadius: 18, borderWidth: 1, borderColor: "#E2E8F0" },
  settingRow: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between" },
  settingText: { flex: 1, alignItems: "flex-end", marginLeft: 12 },
  heading: { fontSize: 17, fontWeight: "800", color: "#0F172A" },
  description: { marginTop: 5, color: "#64748B", fontSize: 12, textAlign: "right" },
  divider: { height: 1, backgroundColor: "#E2E8F0", marginVertical: 18 },
  sectionTitle: { fontSize: 15, fontWeight: "800", color: "#334155", textAlign: "right", marginBottom: 8 },
  timeRow: { flexDirection: "row-reverse", alignItems: "center", paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: "#F1F5F9" },
  time: { width: 66, fontSize: 17, fontWeight: "800", color: "#0F172A", fontVariant: ["tabular-nums"] },
  timeLabel: { flex: 1, color: "#64748B", textAlign: "right", fontSize: 13 },
  status: { fontSize: 10, fontWeight: "700" },
  active: { color: "#15803D" },
  inactive: { color: "#94A3B8" },
  noteCard: { marginTop: 16, padding: 18, backgroundColor: "#EFF6FF", borderRadius: 16 },
  noteTitle: { fontSize: 16, fontWeight: "800", color: "#1E3A8A", textAlign: "right", marginBottom: 8 },
  note: { marginTop: 7, color: "#1E40AF", lineHeight: 22, textAlign: "right", fontSize: 13 },
  success: { marginTop: 14, color: "#15803D", textAlign: "right", fontWeight: "700" },
  error: { marginTop: 14, color: "#B91C1C", textAlign: "right" },
  footer: { marginTop: 18, color: "#94A3B8", fontSize: 12, lineHeight: 20, textAlign: "center" }
});
