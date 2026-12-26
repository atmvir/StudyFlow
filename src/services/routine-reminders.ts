import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { DEFAULT_PROBLEM_ROUTINE_REMINDERS } from "../constants/study-settings";

const STORAGE_KEY = "studyflow.problem-routine-reminders.enabled";
const TAG = "studyflow-problem-routine";

export async function getRoutineRemindersEnabled(): Promise<boolean> {
  return (await AsyncStorage.getItem(STORAGE_KEY)) === "true";
}

export async function setRoutineRemindersEnabled(enabled: boolean): Promise<void> {
  const existing = await Notifications.getAllScheduledNotificationsAsync();
  const previous = existing.filter(item => item.content.data?.tag === TAG);

  if (!enabled) {
    await Promise.all(previous.map(item => Notifications.cancelScheduledNotificationAsync(item.identifier)));
    await AsyncStorage.setItem(STORAGE_KEY, "false");
    return;
  }

  const permission = await Notifications.getPermissionsAsync();
  let granted = permission.granted;
  if (!granted) {
    const requested = await Notifications.requestPermissionsAsync();
    granted = requested.granted;
  }
  if (!granted) throw new Error("مجوز اعلان‌ها صادر نشد. از تنظیمات Android اجازه اعلان را فعال کن.");

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("study-reminders", {
      name: "یادآوری‌های مطالعه",
      importance: Notifications.AndroidImportance.DEFAULT,
      vibrationPattern: [0, 250, 150, 250]
    });
  }

  const created: string[] = [];
  try {
    for (const time of DEFAULT_PROBLEM_ROUTINE_REMINDERS) {
      const [hour, minute] = time.split(":").map(Number);
      const identifier = await Notifications.scheduleNotificationAsync({
        content: {
          title: "زمان حل مسئله",
          body: "چند دقیقه برای حل یک مسئله وقت بگذار.",
          data: { tag: TAG, time },
          ...(Platform.OS === "android" ? { channelId: "study-reminders" } : {})
        },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute, channelId: "study-reminders" }
      });
      created.push(identifier);
    }
  } catch (error) {
    await Promise.all(created.map(id => Notifications.cancelScheduledNotificationAsync(id)));
    throw error;
  }

  await Promise.all(previous.map(item => Notifications.cancelScheduledNotificationAsync(item.identifier)));
  await AsyncStorage.setItem(STORAGE_KEY, "true");
}

export async function getRoutineReminderSchedule(): Promise<string[]> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  return scheduled
    .filter(item => item.content.data?.tag === TAG)
    .map(item => String(item.content.data?.time ?? ""))
    .filter(Boolean)
    .sort();
}
