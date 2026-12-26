import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, StyleSheet, Switch, Text, View } from "react-native";
import { DEFAULT_PROBLEM_ROUTINE_REMINDERS } from "../../src/constants/study-settings";
import { getRoutineRemindersEnabled, setRoutineRemindersEnabled } from "../../src/services/routine-reminders";

export default function RoutineScreen() {
  const [enabled, setEnabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setEnabled(await getRoutineRemindersEnabled());
    } catch {
      Alert.alert("خطا", "وضعیت یادآوری‌ها خوانده نشد.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  async function toggle(value: boolean) {
    if (saving) return;
    setSaving(true);
    try {
      await setRoutineRemindersEnabled(value);
      setEnabled(value);
    } catch (error) {
      Alert.alert("یادآوری فعال نشد", error instanceof Error ? error.message : "تنظیم اعلان‌ها ناموفق بود.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>روتین حل مسئله</Text>
      <Text style={styles.body}>هر روز در این ساعت‌ها یک یادآوری محلی دریافت می‌کنی:</Text>
      {DEFAULT_PROBLEM_ROUTINE_REMINDERS.map(time => (
        <View key={time} style={styles.timeRow}><Text style={styles.time}>{time}</Text><Text style={styles.timeLabel}>یادآوری حل مسئله</Text></View>
      ))}
      <View style={styles.setting}>
        <View style={styles.settingText}>
          <Text style={styles.settingTitle}>یادآوری‌های روزانه</Text>
          <Text style={styles.caption}>{enabled ? "سه اعلان روزانه فعال است." : "اعلان‌ها در حال حاضر خاموش‌اند."}</Text>
        </View>
        {loading || saving ? <ActivityIndicator /> : <Switch value={enabled} onValueChange={value => void toggle(value)} />}
      </View>
      <Text style={styles.note}>یادآوری‌ها به‌صورت اعلان محلی روی همین دستگاه زمان‌بندی می‌شوند و برای کارکردن به اینترنت یا حساب کاربری نیاز ندارند. برای فعال‌سازی، مجوز اعلان Android لازم است.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, paddingTop: 64, backgroundColor: "#F8FAFC" },
  title: { fontSize: 26, fontWeight: "800", color: "#0F172A", textAlign: "right" },
  body: { marginTop: 12, color: "#64748B", lineHeight: 22, textAlign: "right" },
  timeRow: { marginTop: 12, padding: 15, backgroundColor: "#FFFFFF", borderRadius: 12, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  time: { color: "#15803D", fontSize: 18, fontWeight: "800" },
  timeLabel: { color: "#334155", fontWeight: "600" },
  setting: { marginTop: 24, padding: 16, backgroundColor: "#FFFFFF", borderRadius: 14, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  settingText: { flex: 1 },
  settingTitle: { color: "#0F172A", fontWeight: "800", textAlign: "right" },
  caption: { marginTop: 5, color: "#64748B", textAlign: "right", fontSize: 12 },
  note: { marginTop: 18, color: "#94A3B8", fontSize: 12, lineHeight: 20, textAlign: "right" }
});
