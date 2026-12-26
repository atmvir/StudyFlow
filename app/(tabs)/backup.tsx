import { useState } from "react";
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import {
  createStudyFlowBackup,
  parseStudyFlowBackup,
  restoreStudyFlowBackup,
  type StudyFlowBackup
} from "../../src/services/backup-service";

export default function BackupScreen() {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [pendingBackup, setPendingBackup] = useState<StudyFlowBackup | null>(null);
  const [fileName, setFileName] = useState("");

  async function exportBackup() {
    setBusy(true);
    setNotice("");
    try {
      if (Platform.OS !== "android") throw new Error("ذخیره مستقیم فایل فعلاً برای Android پیاده‌سازی شده است.");
      const json = await createStudyFlowBackup();
      const permission = await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();
      if (!permission.granted) {
        setNotice("انتخاب پوشه لغو شد؛ فایل پشتیبان ساخته نشد.");
        return;
      }
      const date = new Date().toISOString().replace(/[:.]/g, "-");
      const uri = await FileSystem.StorageAccessFramework.createFileAsync(
        permission.directoryUri,
        `StudyFlow-Backup-${date}.json`,
        "application/json"
      );
      await FileSystem.writeAsStringAsync(uri, json, { encoding: FileSystem.EncodingType.UTF8 });
      setNotice("فایل پشتیبان با موفقیت در پوشه انتخاب‌شده ذخیره شد.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "ساخت فایل پشتیبان ناموفق بود.");
    } finally {
      setBusy(false);
    }
  }

  async function chooseBackup() {
    setBusy(true);
    setNotice("");
    setPendingBackup(null);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ["application/json", "text/json", "text/plain"],
        copyToCacheDirectory: true,
        multiple: false
      });
      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];
      const json = await FileSystem.readAsStringAsync(asset.uri);
      const validation = parseStudyFlowBackup(json);
      if (!validation.success || !validation.data) {
        setNotice(validation.errors.join("\\n"));
        return;
      }
      setPendingBackup(validation.data);
      setFileName(asset.name);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "خواندن فایل پشتیبان ناموفق بود.");
    } finally {
      setBusy(false);
    }
  }

  async function confirmRestore() {
    if (!pendingBackup) return;
    setBusy(true);
    setNotice("");
    try {
      const warnings = await restoreStudyFlowBackup(pendingBackup);
      setPendingBackup(null);
      setFileName("");
      setNotice(warnings.length
        ? "اطلاعات بازیابی شد، اما تنظیم اعلان‌ها نیاز به بررسی دارد: " + warnings.join(" ")
        : "بازیابی اطلاعات با موفقیت انجام شد. برنامه را یک‌بار ببند و دوباره باز کن.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "بازیابی ناموفق بود؛ اطلاعات قبلی در صورت خطای تراکنش حفظ می‌شوند.");
    } finally {
      setBusy(false);
    }
  }

  function askRestore() {
    Alert.alert(
      "جایگزینی کامل اطلاعات",
      "این عملیات تمام برنامه‌ها، پارت‌ها، تاریخچه پومودورو و فهرست جبرانی فعلی را با اطلاعات فایل پشتیبان جایگزین می‌کند. قبل از ادامه از اطلاعات فعلی نسخه پشتیبان بگیر.",
      [
        { text: "انصراف", style: "cancel" },
        { text: "بازیابی و جایگزینی", style: "destructive", onPress: () => { void confirmRestore(); } }
      ]
    );
  }

  const counts = pendingBackup ? {
    plans: pendingBackup.data.weekly_plans.length,
    tasks: pendingBackup.data.planned_tasks.length,
    sessions: pendingBackup.data.pomodoro_sessions.length,
    catchUp: pendingBackup.data.catch_up_tasks.length
  } : null;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.eyebrow}>STUDYFLOW</Text>
      <Text style={styles.title}>پشتیبان‌گیری و بازیابی</Text>
      <Text style={styles.subtitle}>یک نسخه از اطلاعات محلی بساز یا اطلاعات را از فایل پشتیبان قبلی برگردان.</Text>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>ساخت نسخه پشتیبان</Text>
        <Text style={styles.description}>برنامه‌های هفتگی، پارت‌ها، وضعیت انجام، زمان واقعی، جلسات پومودورو، فهرست جبرانی و تنظیم یادآورها در فایل JSON ذخیره می‌شوند.</Text>
        <Pressable disabled={busy} style={[styles.primary, busy && styles.disabled]} onPress={() => void exportBackup()}>
          <Text style={styles.primaryText}>{busy ? "لطفاً صبر کن..." : "ساخت و ذخیره فایل پشتیبان"}</Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>بازیابی از فایل</Text>
        <Text style={styles.description}>ابتدا فایل بررسی و خلاصه آن نمایش داده می‌شود. هیچ داده‌ای پیش از تأیید نهایی تغییر نمی‌کند.</Text>
        <Pressable disabled={busy} style={[styles.secondary, busy && styles.disabled]} onPress={() => void chooseBackup()}>
          <Text style={styles.secondaryText}>انتخاب فایل پشتیبان</Text>
        </Pressable>
        {pendingBackup && counts && (
          <View style={styles.preview}>
            <Text style={styles.previewTitle}>پیش‌نمایش فایل: {fileName}</Text>
            <Text style={styles.previewLine}>{counts.plans} برنامه هفتگی</Text>
            <Text style={styles.previewLine}>{counts.tasks} پارت</Text>
            <Text style={styles.previewLine}>{counts.sessions} جلسه پومودورو</Text>
            <Text style={styles.previewLine}>{counts.catchUp} وظیفه جبرانی</Text>
            <Text style={styles.warning}>توجه: بازیابی، داده‌های فعلی را به‌طور کامل جایگزین می‌کند.</Text>
            <Pressable disabled={busy} style={[styles.danger, busy && styles.disabled]} onPress={askRestore}>
              <Text style={styles.primaryText}>تأیید و بازیابی اطلاعات</Text>
            </Pressable>
            <Pressable style={styles.cancel} onPress={() => { setPendingBackup(null); setFileName(""); }}>
              <Text style={styles.secondaryText}>لغو</Text>
            </Pressable>
          </View>
        )}
      </View>
      {!!notice && <Text style={styles.notice}>{notice}</Text>}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 22, paddingTop: 58, paddingBottom: 40, backgroundColor: "#F8FAFC" },
  eyebrow: { color: "#2563EB", fontSize: 11, fontWeight: "900", letterSpacing: 2 },
  title: { marginTop: 8, fontSize: 26, fontWeight: "800", color: "#0F172A", textAlign: "right" },
  subtitle: { marginTop: 7, color: "#64748B", lineHeight: 23, textAlign: "right" },
  card: { marginTop: 18, padding: 18, backgroundColor: "#FFFFFF", borderRadius: 16, borderWidth: 1, borderColor: "#E2E8F0" },
  cardTitle: { fontSize: 17, fontWeight: "800", color: "#0F172A", textAlign: "right" },
  description: { marginTop: 9, color: "#64748B", lineHeight: 23, textAlign: "right" },
  primary: { marginTop: 16, backgroundColor: "#2563EB", padding: 15, borderRadius: 12, alignItems: "center" },
  primaryText: { color: "#FFFFFF", fontWeight: "800" },
  secondary: { marginTop: 16, backgroundColor: "#EFF6FF", padding: 15, borderRadius: 12, alignItems: "center" },
  secondaryText: { color: "#1D4ED8", fontWeight: "800" },
  disabled: { opacity: 0.5 },
  preview: { marginTop: 16, padding: 14, backgroundColor: "#F8FAFC", borderRadius: 12 },
  previewTitle: { color: "#0F172A", fontWeight: "800", textAlign: "right", marginBottom: 8 },
  previewLine: { color: "#475569", textAlign: "right", marginTop: 5 },
  warning: { color: "#B45309", lineHeight: 22, textAlign: "right", marginTop: 12 },
  danger: { marginTop: 12, backgroundColor: "#B91C1C", padding: 14, borderRadius: 12, alignItems: "center" },
  cancel: { padding: 12, alignItems: "center" },
  notice: { marginTop: 16, color: "#166534", textAlign: "right", lineHeight: 23 }
});
