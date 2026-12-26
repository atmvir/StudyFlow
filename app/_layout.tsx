import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { initializeDatabase } from "../src/database/database";

export default function RootLayout() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    initializeDatabase()
      .then(() => { if (mounted) setReady(true); })
      .catch((cause: unknown) => {
        if (mounted) setError(cause instanceof Error ? cause.message : "راه‌اندازی پایگاه داده ناموفق بود.");
      });
    return () => { mounted = false; };
  }, []);

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorTitle}>راه‌اندازی StudyFlow ناموفق بود</Text>
        <Text style={styles.errorText}>{error}</Text>
        <Text style={styles.hint}>برنامه را ببند و دوباره باز کن. اگر مشکل ادامه داشت، گزارش خطا را ارسال کن.</Text>
      </View>
    );
  }

  if (!ready) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2563EB" />
        <Text style={styles.loadingText}>در حال آماده‌سازی اطلاعات محلی...</Text>
      </View>
    );
  }

  return (
    <>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(tabs)" />
      </Stack>
    </>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 28, backgroundColor: "#F8FAFC" },
  loadingText: { marginTop: 14, color: "#475569" },
  errorTitle: { fontSize: 20, fontWeight: "800", color: "#991B1B", textAlign: "center" },
  errorText: { marginTop: 12, color: "#7F1D1D", textAlign: "center" },
  hint: { marginTop: 12, color: "#64748B", textAlign: "center", lineHeight: 22 }
});
