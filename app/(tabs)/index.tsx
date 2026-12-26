import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useFocusEffect } from "expo-router";
import type { Weekday } from "../../src/types/weekly-plan";
import { getTasksForDay, getCatchUpTasks, moveTaskToCatchUp, setCatchUpTaskCompleted, setTaskCompleted, type CatchUpTask, type TodayTask } from "../../src/services/weekly-plan-repository";

const weekdays: Weekday[] = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const weekdayLabels: Record<Weekday, string> = {
  saturday: "شنبه", sunday: "یکشنبه", monday: "دوشنبه", tuesday: "سه‌شنبه",
  wednesday: "چهارشنبه", thursday: "پنجشنبه", friday: "جمعه"
};

export default function TodayScreen() {
  const today = weekdays[new Date().getDay()];
  const [tasks, setTasks] = useState<TodayTask[]>([]);
  const [catchUpTasks, setCatchUpTasks] = useState<CatchUpTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [daily, catchUp] = await Promise.all([getTasksForDay(today), getCatchUpTasks()]);
      setTasks(daily);
      setCatchUpTasks(today === "friday" ? catchUp : []);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "دریافت برنامه امروز ناموفق بود.");
    } finally {
      setLoading(false);
    }
  }, [today]);

  useFocusEffect(useCallback(() => { void refresh(); }, [refresh]));

  async function toggleTask(task: TodayTask) {
    const next = !task.completed;
    setTasks((current) => current.map((item) => item.taskKey === task.taskKey ? { ...item, completed: next } : item));
    try {
      await setTaskCompleted(task.taskKey, next);
    } catch (cause) {
      setTasks((current) => current.map((item) => item.taskKey === task.taskKey ? { ...item, completed: task.completed } : item));
      setError(cause instanceof Error ? cause.message : "ذخیره وضعیت پارت ناموفق بود.");
    }
  }

  async function queueCatchUp(task: TodayTask) {
    Alert.alert(
      "انتقال به جبرانی جمعه",
      `«${task.subject} · پارت ${task.part}» به فهرست جبرانی اضافه شود؟ برنامه اصلی تغییر نمی‌کند.`,
      [
        { text: "انصراف", style: "cancel" },
        { text: "انتقال", onPress: () => {
          void moveTaskToCatchUp(task.taskKey).then(async () => {
            setError("");
            if (today === "friday") setCatchUpTasks(await getCatchUpTasks());
            Alert.alert("ثبت شد", "پارت به فهرست جبرانی جمعه اضافه شد.");
          }).catch(cause => setError(cause instanceof Error ? cause.message : "انتقال پارت ناموفق بود."));
        }}
      ]
    );
  }

  async function toggleCatchUp(task: CatchUpTask) {
    const next = !task.completed;
    setCatchUpTasks(current => current.map(item => item.id === task.id ? { ...item, completed: next } : item));
    try { await setCatchUpTaskCompleted(task.id, next); }
    catch (cause) {
      setCatchUpTasks(current => current.map(item => item.id === task.id ? { ...item, completed: task.completed } : item));
      setError(cause instanceof Error ? cause.message : "ذخیره وضعیت جبرانی ناموفق بود.");
    }
  }

  const completedCount = tasks.filter((task) => task.completed).length;
  const totalMinutes = tasks.reduce((sum, task) => sum + task.durationMinutes, 0);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.eyebrow}>STUDYFLOW</Text>
      <Text style={styles.title}>برنامه امروز</Text>
      <Text style={styles.subtitle}>{weekdayLabels[today]} · قدم‌به‌قدم پیش برو</Text>

      {loading ? (
        <View style={styles.center}><ActivityIndicator size="large" color="#2563EB" /><Text style={styles.muted}>در حال دریافت برنامه...</Text></View>
      ) : error ? (
        <View style={styles.card}><Text style={styles.error}>{error}</Text><Pressable onPress={() => void refresh()}><Text style={styles.retry}>تلاش دوباره</Text></Pressable></View>
      ) : tasks.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>برای امروز پارت ثبت نشده</Text>
          <Text style={styles.muted}>یک برنامه هفتگی از بخش «برنامه» وارد کن. اگر برنامه وارد کرده‌ای، بررسی کن روزهای فایل با شناسه‌های روزهای پشتیبانی‌شده مطابقت داشته باشند.</Text>
        </View>
      ) : (
        <>
          <View style={styles.summary}>
            <View><Text style={styles.summaryValue}>{completedCount}/{tasks.length}</Text><Text style={styles.summaryLabel}>پارت تکمیل‌شده</Text></View>
            <View><Text style={styles.summaryValue}>{Math.round(tasks.filter(t => t.completed).reduce((s,t)=>s+t.durationMinutes,0)/60*10)/10}</Text><Text style={styles.summaryLabel}>ساعت انجام‌شده</Text></View>
            <View><Text style={styles.summaryValue}>{Math.round(totalMinutes/60*10)/10}</Text><Text style={styles.summaryLabel}>ساعت برنامه</Text></View>
          </View>
          <View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${tasks.length ? completedCount / tasks.length * 100 : 0}%` }]} /></View>
          <Text style={styles.sectionTitle}>پارت‌های امروز</Text>
          {tasks.map((task) => (
            <Pressable key={task.taskKey} style={[styles.taskCard, task.completed && styles.taskDone]} onPress={() => void toggleTask(task)}>
              <View style={[styles.checkbox, task.completed && styles.checkboxDone]}>{task.completed ? <Text style={styles.checkmark}>✓</Text> : null}</View>
              <View style={styles.taskContent}>
                <Text style={[styles.subject, task.completed && styles.strike]}>{task.subject}</Text>
                <Text style={styles.taskMeta}>پارت {task.part} · {task.durationMinutes} دقیقه{task.questionCount !== null ? ` · ${task.questionCount} تست/سؤال` : ""}</Text>
                {!!task.description && <Text style={styles.description}>{task.description}</Text>}
                {!!task.targets.length && <Text style={styles.targets}>{task.targets.join("، ")}</Text>}
                {!task.completed && <Pressable style={styles.moveButton} onPress={() => void queueCatchUp(task)}><Text style={styles.moveButtonText}>انتقال به جبرانی جمعه</Text></Pressable>}
              </View>
            </Pressable>
          ))}
          <Text style={styles.hint}>برای ثبت انجام‌شدن هر پارت، روی کارت آن بزن. برای انتقال یک پارت ناتمام به جمعه، از گزینه زیر آن استفاده کن.</Text>
          {today === "friday" ? (
            <View style={styles.catchUpSection}>
              <Text style={styles.sectionTitle}>فهرست جبرانی جمعه</Text>
              <Text style={styles.catchUpIntro}>این موارد جدا از برنامه اصلی جمعه نگهداری می‌شوند و برنامه اصلی را جایگزین نمی‌کنند.</Text>
              {catchUpTasks.length === 0 ? (
                <Text style={styles.muted}>هنوز کاری به فهرست جبرانی این هفته اضافه نشده است.</Text>
              ) : catchUpTasks.map(task => (
                <Pressable key={task.id} style={styles.taskCard} onPress={() => void toggleCatchUp(task)}>
                  <View style={[styles.checkbox, task.completed && styles.checkboxDone]}>{task.completed ? <Text style={styles.checkmark}>✓</Text> : null}</View>
                  <View style={styles.taskContent}>
                    <Text style={[styles.subject, task.completed && styles.strike]}>{task.subject}</Text>
                    <Text style={styles.taskMeta}>{task.durationMinutes} دقیقه · منتقل‌شده از برنامه هفتگی</Text>
                    {!!task.description && <Text style={styles.description}>{task.description}</Text>}
                  </View>
                </Pressable>
              ))}
            </View>
          ) : null}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 22, paddingTop: 58, paddingBottom: 40, backgroundColor: "#F8FAFC" },
  eyebrow: { color: "#2563EB", fontSize: 11, fontWeight: "900", letterSpacing: 2 },
  title: { marginTop: 8, fontSize: 28, fontWeight: "800", color: "#0F172A", textAlign: "right" },
  subtitle: { marginTop: 7, color: "#64748B", textAlign: "right" },
  center: { alignItems: "center", padding: 36 },
  muted: { marginTop: 10, color: "#64748B", lineHeight: 23, textAlign: "right" },
  empty: { marginTop: 30, padding: 22, borderRadius: 18, backgroundColor: "#FFFFFF", borderColor: "#E2E8F0", borderWidth: 1 },
  emptyTitle: { fontSize: 18, fontWeight: "800", color: "#0F172A", textAlign: "right" },
  card: { marginTop: 25, padding: 20, backgroundColor: "#FFFFFF", borderRadius: 16 },
  error: { color: "#B91C1C", textAlign: "right" },
  retry: { color: "#2563EB", marginTop: 12, textAlign: "right", fontWeight: "700" },
  summary: { flexDirection: "row-reverse", justifyContent: "space-between", marginTop: 25, padding: 18, backgroundColor: "#FFFFFF", borderRadius: 16, borderWidth: 1, borderColor: "#E2E8F0" },
  summaryValue: { fontSize: 21, fontWeight: "800", color: "#0F172A", textAlign: "center" },
  summaryLabel: { marginTop: 4, color: "#64748B", fontSize: 11, textAlign: "center" },
  progressTrack: { height: 8, backgroundColor: "#E2E8F0", borderRadius: 8, marginTop: 14, overflow: "hidden" },
  progressFill: { height: 8, backgroundColor: "#2563EB", borderRadius: 8 },
  sectionTitle: { marginTop: 28, marginBottom: 12, fontSize: 19, fontWeight: "800", color: "#0F172A", textAlign: "right" },
  taskCard: { flexDirection: "row-reverse", alignItems: "flex-start", padding: 16, marginBottom: 10, borderRadius: 15, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#E2E8F0" },
  taskDone: { backgroundColor: "#F0FDF4", borderColor: "#BBF7D0" },
  checkbox: { width: 24, height: 24, borderRadius: 7, borderWidth: 1.5, borderColor: "#94A3B8", marginLeft: 12, alignItems: "center", justifyContent: "center" },
  checkboxDone: { backgroundColor: "#16A34A", borderColor: "#16A34A" },
  checkmark: { color: "#FFFFFF", fontWeight: "900" },
  taskContent: { flex: 1 },
  subject: { fontSize: 16, fontWeight: "800", color: "#0F172A", textAlign: "right" },
  strike: { textDecorationLine: "line-through", color: "#64748B" },
  taskMeta: { marginTop: 5, color: "#2563EB", textAlign: "right", fontSize: 12, fontWeight: "600" },
  description: { marginTop: 7, color: "#475569", lineHeight: 21, textAlign: "right" },
  targets: { marginTop: 5, color: "#64748B", textAlign: "right", fontSize: 12 },
  hint: { marginTop: 12, color: "#94A3B8", fontSize: 12, textAlign: "center" },
  moveButton: { alignSelf: "flex-end", marginTop: 10, paddingVertical: 7, paddingHorizontal: 10, backgroundColor: "#FFF7ED", borderRadius: 8 },
  moveButtonText: { color: "#C2410C", fontSize: 12, fontWeight: "700" },
  catchUpSection: { marginTop: 30, padding: 16, backgroundColor: "#FFFBEB", borderRadius: 16, borderWidth: 1, borderColor: "#FDE68A" },
  catchUpIntro: { color: "#92400E", textAlign: "right", lineHeight: 21, fontSize: 12, marginBottom: 10 }
});
