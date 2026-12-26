import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { DEFAULT_POMODORO } from "../../src/constants/study-settings";
import { cancelPomodoro, completePomodoro, getActivePomodoro, getCompletedFocusCycles, getTodayTaskOptions, pausePomodoro, resumePomodoro, startPomodoro, type PomodoroSession, type PomodoroType } from "../../src/services/pomodoro-repository";

export default function PomodoroScreen() {
  const [session, setSession] = useState<PomodoroSession | null>(null);
  const [tasks, setTasks] = useState<Array<{taskKey:string;label:string}>>([]);
  const [selectedTask, setSelectedTask] = useState<string | null>(null);
  const [remaining, setRemaining] = useState(1500);
  const [cycles, setCycles] = useState(0);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(true);
  const finishing = useRef(false);

  const refresh = useCallback(async () => {
    try {
      const [active, options, count] = await Promise.all([getActivePomodoro(),getTodayTaskOptions(),getCompletedFocusCycles()]);
      setSession(active); setTasks(options); setCycles(count);
      if (active) {
        setRemaining(active.status === "running" && active.endsAt ? Math.max(0,Math.ceil((new Date(active.endsAt).getTime()-Date.now())/1000)) : active.remainingSeconds);
        if (active.taskKey) setSelectedTask(active.taskKey);
      }
    } catch { setNotice("بازیابی وضعیت تایمر ناموفق بود."); }
    finally { setBusy(false); }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => {
    const sub = AppState.addEventListener("change", state => { if (state === "active") void refresh(); });
    return () => sub.remove();
  }, [refresh]);
  useEffect(() => {
    if (!session || session.status !== "running" || !session.endsAt) return;
    const tick = () => {
      const value = Math.max(0,Math.ceil((new Date(session.endsAt as string).getTime()-Date.now())/1000));
      setRemaining(value);
      if (value === 0 && !finishing.current) {
        finishing.current = true;
        void completePomodoro(session.id).then(async done => {
          if (done) {
            setSession(null); setRemaining(1500);
            setNotice(done.sessionType === "focus" ? "جلسه کامل شد و زمان به پارت انتخاب‌شده اضافه شد." : "استراحت تمام شد.");
            setCycles(await getCompletedFocusCycles());
          }
        }).finally(() => { finishing.current = false; });
      }
    };
    tick(); const timer = setInterval(tick,500); return () => clearInterval(timer);
  }, [session]);

  const begin = async (type: PomodoroType) => {
    const minutes = type === "focus" ? DEFAULT_POMODORO.focusMinutes : type === "short_break" ? DEFAULT_POMODORO.shortBreakMinutes : DEFAULT_POMODORO.longBreakMinutes;
    try {
      setNotice("");
      const next = await startPomodoro(type === "focus" ? selectedTask : null,type,minutes*60);
      setSession(next); setRemaining(minutes*60);
    } catch { setNotice("شروع تایمر انجام نشد."); }
  };
  const toggle = async () => {
    if (!session) return;
    const next = session.status === "running" ? await pausePomodoro({...session,remainingSeconds:remaining}) : await resumePomodoro(session);
    setSession(next); setRemaining(next.remainingSeconds);
  };
  const cancel = async () => {
    if (!session) return;
    await cancelPomodoro(session.id); setSession(null); setRemaining(1500);
    setNotice("جلسه لغو شد و زمانی ثبت نشد.");
  };
  const type = session?.sessionType ?? "focus";
  const longBreak = cycles > 0 && cycles % DEFAULT_POMODORO.longBreakEvery === 0;
  const time = String(Math.floor(remaining/60)).padStart(2,"0")+":"+String(remaining%60).padStart(2,"0");

  return <ScrollView contentContainerStyle={styles.container}>
    <Text style={styles.title}>پومودورو</Text>
    <Text style={styles.subtitle}>۲۵ دقیقه تمرکز · ۵ دقیقه استراحت · پس از ۴ جلسه، ۱۵ دقیقه استراحت بلند</Text>
    <View style={styles.card}>
      <Text style={styles.phase}>{type === "focus" ? "زمان مطالعه" : type === "short_break" ? "استراحت کوتاه" : "استراحت بلند"}</Text>
      <Text style={styles.timer}>{time}</Text>
      <Text style={styles.hint}>{busy ? "در حال بازیابی..." : session?.status === "running" ? "تایمر فعال است" : session?.status === "paused" ? "متوقف‌شده" : "آماده شروع"}</Text>
      {session ? <View style={styles.row}>
        <TouchableOpacity style={styles.start} onPress={() => void toggle()}><Text style={styles.button}>{session.status === "running" ? "توقف موقت" : "ادامه"}</Text></TouchableOpacity>
        <TouchableOpacity style={styles.cancel} onPress={() => void cancel()}><Text style={styles.button}>لغو</Text></TouchableOpacity>
      </View> : <View style={styles.row}>
        <TouchableOpacity disabled={busy} style={styles.start} onPress={() => void begin("focus")}><Text style={styles.button}>شروع مطالعه</Text></TouchableOpacity>
        <TouchableOpacity disabled={busy} style={styles.break} onPress={() => void begin(longBreak ? "long_break" : "short_break")}><Text style={styles.button}>{longBreak ? "استراحت ۱۵ دقیقه‌ای" : "استراحت ۵ دقیقه‌ای"}</Text></TouchableOpacity>
      </View>}
    </View>
    <View style={styles.card}>
      <Text style={styles.heading}>انتخاب پارت برای ثبت زمان</Text>
      <Text style={styles.hint}>فقط جلسه مطالعه کامل‌شده به زمان واقعی پارت اضافه می‌شود. در زمان فعال بودن تایمر امکان تغییر پارت نیست.</Text>
      {tasks.length === 0 ? <Text style={styles.hint}>برای امروز پارت ثبت‌شده‌ای پیدا نشد.</Text> : tasks.map(t =>
        <TouchableOpacity key={t.taskKey} disabled={!!session} onPress={() => setSelectedTask(t.taskKey)} style={[styles.option,selectedTask===t.taskKey && styles.selected]}>
          <Text style={styles.task}>{t.label}</Text><Text style={styles.mark}>{selectedTask===t.taskKey ? "●" : "○"}</Text>
        </TouchableOpacity>)}
    </View>
    <Text style={styles.cycle}>جلسات مطالعه کامل‌شده: {cycles}</Text>
    {!!notice && <Text style={styles.notice}>{notice}</Text>}
    <Text style={styles.footer}>زمان‌بندی بر اساس timestamp ذخیره‌شده است؛ خروج از صفحه و خاموش‌شدن نمایشگر، شمارش را متوقف نمی‌کند. لغو جلسه زمان مطالعه ثبت نمی‌کند.</Text>
  </ScrollView>;
}
const styles = StyleSheet.create({
  container:{flexGrow:1,padding:20,backgroundColor:"#F8FAFC"},title:{fontSize:28,fontWeight:"800",color:"#0F172A",textAlign:"center"},
  subtitle:{marginTop:8,color:"#64748B",textAlign:"center",lineHeight:22},card:{marginTop:20,padding:18,borderRadius:20,backgroundColor:"#FFFFFF",elevation:2},
  phase:{textAlign:"center",fontSize:17,fontWeight:"700",color:"#334155"},timer:{textAlign:"center",marginTop:8,fontSize:64,fontWeight:"800",color:"#15803D",fontVariant:["tabular-nums"]},
  hint:{marginTop:8,color:"#64748B",fontSize:13,lineHeight:21,textAlign:"center"},row:{flexDirection:"row",gap:10,justifyContent:"center",flexWrap:"wrap",marginTop:18},
  start:{backgroundColor:"#15803D",padding:13,borderRadius:11},break:{backgroundColor:"#475569",padding:13,borderRadius:11},cancel:{backgroundColor:"#B91C1C",padding:13,borderRadius:11},
  button:{color:"#FFFFFF",fontWeight:"700"},heading:{fontSize:18,fontWeight:"800",color:"#0F172A"},option:{flexDirection:"row",justifyContent:"space-between",paddingVertical:13,borderBottomWidth:1,borderBottomColor:"#E2E8F0"},
  selected:{backgroundColor:"#F0FDF4",paddingHorizontal:8,borderRadius:8},task:{flex:1,color:"#1E293B"},mark:{color:"#15803D",fontSize:18},cycle:{marginTop:18,textAlign:"center",fontWeight:"700",color:"#334155"},
  notice:{marginTop:12,textAlign:"center",color:"#166534"},footer:{marginTop:18,textAlign:"center",fontSize:12,lineHeight:19,color:"#94A3B8"}
});
