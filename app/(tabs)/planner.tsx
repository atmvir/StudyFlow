import { useMemo, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import type { WeeklyPlan } from "../../src/types/weekly-plan";
import { parseWeeklyPlanJson } from "../../src/services/weekly-plan-validator";
import { importWeeklyPlan, listWeeklyPlans } from "../../src/services/weekly-plan-repository";

export default function PlannerScreen() {
  const [plan, setPlan] = useState<WeeklyPlan | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [fileName, setFileName] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  const summary = useMemo(() => {
    if (!plan) return null;
    const tasks = plan.days.reduce((total, day) => total + day.tasks.length, 0);
    const minutes = plan.days.reduce(
      (total, day) => total + day.tasks.reduce((sum, task) => sum + task.durationMinutes, 0),
      0
    );
    return { tasks, minutes };
  }, [plan]);

  async function chooseJson() {
    setNotice("");
    setErrors([]);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ["application/json", "text/json", "text/plain"],
        copyToCacheDirectory: true,
        multiple: false
      });
      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];
      setBusy(true);
      const content = await FileSystem.readAsStringAsync(asset.uri);
      const validation = parseWeeklyPlanJson(content);
      setFileName(asset.name);
      if (!validation.success || !validation.data) {
        setPlan(null);
        setErrors(validation.errors);
        return;
      }
      setPlan(validation.data);
    } catch (error) {
      setPlan(null);
      setErrors([error instanceof Error ? error.message : "خواندن فایل ناموفق بود."]);
    } finally {
      setBusy(false);
    }
  }

  async function savePlan(replaceExisting: boolean) {
    if (!plan) return;
    setBusy(true);
    setNotice("");
    try {
      await importWeeklyPlan(plan, replaceExisting);
      setNotice("برنامه با موفقیت در حافظه گوشی ذخیره شد.");
      setPlan(null);
      setFileName("");
      setErrors([]);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "ذخیره برنامه ناموفق بود.");
    } finally {
      setBusy(false);
    }
  }

  async function confirmImport() {
    if (!plan) return;
    try {
      const existing = await listWeeklyPlans();
      const duplicate = existing.some((item) => item.weekId === plan.weekId);
      if (duplicate) {
        Alert.alert(
          "این هفته قبلاً وارد شده",
          "جایگزینی فقط برنامه همان هفته را بازسازی می‌کند؛ وضعیت انجام‌شدن و زمان واقعیِ وظایفی که شناسه یکسان دارند حفظ می‌شود.",
          [
            { text: "انصراف", style: "cancel" },
            { text: "جایگزینی", style: "destructive", onPress: () => { void savePlan(true); } }
          ]
        );
      } else {
        Alert.alert("تأیید ورود برنامه", "برنامه پس از تأیید در پایگاه داده محلی ذخیره می‌شود.", [
          { text: "انصراف", style: "cancel" },
          { text: "تأیید و ذخیره", onPress: () => { void savePlan(false); } }
        ]);
      }
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "بررسی برنامه‌های قبلی ناموفق بود.");
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>برنامه هفتگی</Text>
      <Text style={styles.body}>فایل JSON برنامه مشاور را انتخاب کن. قبل از ذخیره، ساختار و خلاصه برنامه بررسی می‌شود.</Text>

      <Pressable style={[styles.primaryButton, busy && styles.disabled]} onPress={() => void chooseJson()} disabled={busy}>
        <Text style={styles.primaryButtonText}>{busy ? "لطفاً صبر کن..." : "انتخاب فایل JSON"}</Text>
      </Pressable>

      {!!fileName && <Text style={styles.fileName}>فایل انتخاب‌شده: {fileName}</Text>}

      {!!errors.length && (
        <View style={styles.errorCard}>
          <Text style={styles.sectionTitle}>فایل قابل ورود نیست</Text>
          {errors.map((error, index) => <Text key={index} style={styles.errorText}>• {error}</Text>)}
        </View>
      )}

      {plan && summary && (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>پیش‌نمایش برنامه</Text>
          <Text style={styles.planTitle}>{plan.weekTitle}</Text>
          <Text style={styles.meta}>شناسه هفته: {plan.weekId}</Text>
          <Text style={styles.meta}>
            بازه: {plan.weekStartDate && plan.weekEndDate
              ? `${plan.weekStartDate} تا ${plan.weekEndDate}`
              : "تاریخ مشخص نشده؛ در صورت وجود چند برنامه، این برنامه خودکار فعال نمی‌شود."}
          </Text>
          <View style={styles.metrics}>
            <View style={styles.metric}><Text style={styles.metricValue}>{plan.days.length}</Text><Text style={styles.metricLabel}>روز</Text></View>
            <View style={styles.metric}><Text style={styles.metricValue}>{summary.tasks}</Text><Text style={styles.metricLabel}>پارت</Text></View>
            <View style={styles.metric}><Text style={styles.metricValue}>{Math.round(summary.minutes / 60 * 10) / 10}</Text><Text style={styles.metricLabel}>ساعت</Text></View>
          </View>
          {plan.days.map((day) => (
            <View key={day.dayId} style={styles.dayRow}>
              <Text style={styles.dayName}>{day.dayId}</Text>
              <Text style={styles.dayDetail}>{day.tasks.length} پارت · {day.tasks.reduce((sum, task) => sum + task.durationMinutes, 0)} دقیقه</Text>
            </View>
          ))}
          <Pressable style={[styles.primaryButton, busy && styles.disabled]} onPress={() => void confirmImport()} disabled={busy}>
            <Text style={styles.primaryButtonText}>تأیید و ذخیره برنامه</Text>
          </Pressable>
          <Pressable style={styles.secondaryButton} onPress={() => { setPlan(null); setFileName(""); }}>
            <Text style={styles.secondaryButtonText}>لغو پیش‌نمایش</Text>
          </Pressable>
        </View>
      )}

      {!!notice && <Text style={styles.notice}>{notice}</Text>}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 22, paddingTop: 58, paddingBottom: 40, backgroundColor: "#F8FAFC" },
  title: { fontSize: 27, fontWeight: "800", color: "#0F172A", textAlign: "right" },
  body: { marginTop: 10, marginBottom: 22, color: "#64748B", lineHeight: 24, textAlign: "right" },
  primaryButton: { backgroundColor: "#2563EB", padding: 15, borderRadius: 13, alignItems: "center", marginTop: 10 },
  primaryButtonText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },
  disabled: { opacity: 0.55 },
  fileName: { marginTop: 12, color: "#475569", textAlign: "right" },
  card: { marginTop: 22, padding: 18, borderRadius: 16, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#E2E8F0" },
  errorCard: { marginTop: 18, padding: 16, borderRadius: 14, backgroundColor: "#FEF2F2", borderWidth: 1, borderColor: "#FECACA" },
  sectionTitle: { fontSize: 17, fontWeight: "800", color: "#0F172A", textAlign: "right", marginBottom: 12 },
  errorText: { color: "#B91C1C", lineHeight: 22, textAlign: "right" },
  planTitle: { fontSize: 20, fontWeight: "700", color: "#1E293B", textAlign: "right" },
  meta: { color: "#64748B", textAlign: "right", marginTop: 5 },
  metrics: { flexDirection: "row-reverse", justifyContent: "space-around", marginVertical: 18 },
  metric: { alignItems: "center" },
  metricValue: { fontSize: 22, fontWeight: "800", color: "#2563EB" },
  metricLabel: { color: "#64748B", marginTop: 3 },
  dayRow: { paddingVertical: 11, borderTopWidth: 1, borderTopColor: "#F1F5F9", flexDirection: "row-reverse", justifyContent: "space-between" },
  dayName: { color: "#0F172A", fontWeight: "700" },
  dayDetail: { color: "#64748B" },
  secondaryButton: { padding: 13, alignItems: "center", marginTop: 6 },
  secondaryButtonText: { color: "#475569", fontWeight: "600" },
  notice: { marginTop: 16, color: "#166534", textAlign: "right", lineHeight: 23 }
});
