"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api, unitKeys, type AttemptState, type DailyOverview, type ExamInfo, type MeDto, type MyAssignment, type ProfileDto, type ResultDto } from "@/lib/api-client";
import { haptic, prefs, syncTheme, tg } from "@/lib/tg";
import { getLang, T } from "@/lib/i18n";
import { initLang, useLang } from "@/lib/lang";
import { QuestionView } from "@/components/QuestionView";
import { Onboarding } from "@/components/Onboarding";
import { Home } from "@/components/Home";
import { ResultView } from "@/components/ResultView";
import { ReportSheet } from "@/components/ReportSheet";
import { PracticeView } from "@/components/PracticeView";
import { BlitsView } from "@/components/Blits";
import { Toast } from "@/components/Sheet";
import { ProfileFormView, ProfileView } from "@/components/Account";
import { GroupsView } from "@/components/Groups";
import { FounderView } from "@/components/Founder";
import { AnnounceAdminView } from "@/components/Announce";
import { BroadcastAdminView } from "@/components/Broadcast";
import { MockAdminView, MockDoneView, MockResultView, MockResultsSection } from "@/components/Mock";
import type { MockSubmitDto } from "@/lib/api-client";
import { GuidesView } from "@/components/Guides";
import { AdminPanel } from "@/components/AdminPanel";
import { DailyView, NotebookView } from "@/components/Daily";
import { CardsView } from "@/components/Cards";
import { SavedView } from "@/components/Saved";
import { ReportsView } from "@/components/Reports";
import { BadgesView, ResultsListView, StatsView } from "@/components/Stats";
import { RatingView, TillaView } from "@/components/Rating";
import { BozorView } from "@/components/Bozor";
import { setVariantNames } from "@/lib/variants";
import { TeacherPanel } from "@/components/TeacherPanel";
import { Shell, type NavId } from "@/components/Shell";
import { SurveyView } from "@/components/Survey";
import { Logo } from "@/components/Brand";
import { LegalLine } from "@/components/LegalLine";
import { BOT_URL } from "@/lib/legal";
import { SurveyAdminView } from "@/components/SurveyAdmin";
import { IconBookmark, IconChevronLeft, IconChevronRight, IconGrid, IconLock, IconTimer, IconInfo } from "@/components/icons";

type Phase = "loading" | "welcome" | "register" | "home" | "profile" | "editProfile" | "admin" | "daily" | "blits" | "notebook" | "cards" | "saved" | "reports" | "stats" | "results" | "badges" | "rating" | "tilla" | "bozor" | "survey" | "surveyAdmin" | "teacher" | "groups" | "founder" | "announce" | "broadcast" | "mockAdmin" | "mockDone" | "mockResult" | "guides" | "exam" | "result" | "practice" | "error" | "closed" | "outside";
type SaveStatus = "idle" | "saving" | "saved" | "failed";

function fmt(sec: number) {
  const m = Math.floor(sec / 60), s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

const SAVE_TEXT: Record<SaveStatus, string> = { idle: "", saving: "Saqlanmoqda…", saved: "Saqlandi", failed: "Saqlanmadi, qayta uriniladi" };

// til tanlovi: komponentlar render paytida T() chaqiradi, shuning uchun til o'zgarsa hammasi qayta chiziladi
if (typeof window !== "undefined") initLang();

export default function ExamApp() {
  const lang = useLang();
  const [phase, setPhase] = useState<Phase>("loading");
  const [error, setError] = useState("");
  const [state, setState] = useState<AttemptState | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [idx, setIdx] = useState(0);
  const [left, setLeft] = useState(0);
  const [result, setResult] = useState<ResultDto | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [marked, setMarkedState] = useState<string[]>([]);
  const [me, setMe] = useState<MeDto | null>(null);
  const [profile, setProfile] = useState<ProfileDto | null>(null);
  const [practiceTopic, setPracticeTopic] = useState<string | null>(null);
  const [blitsResultId, setBlitsResultId] = useState<number | null>(null);
  /** ro'yxatdan o'tgandan keyingi diagnostika ("Darajangizni bilib oling", "Keyinroq" bilan) */
  const [onboardBlits, setOnboardBlits] = useState(false);
  const [isEditor, setIsEditor] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  /** "Guruhlar" sahifasidan ochilgan guruh natijasi (admin) */
  const [groupResults, setGroupResults] = useState<string | null>(null);
  const [daily, setDaily] = useState<DailyOverview | null>(null);
  const [isTeacher, setIsTeacher] = useState(false);
  const [tasks, setTasks] = useState<MyAssignment[]>([]);
  const [reportFor, setReportFor] = useState<{ variantId: string; label: string } | null>(null);
  const [exams, setExams] = useState<ExamInfo[] | null>(null);
  const [variant, setVariant] = useState<string>(() => prefs.get("variant") ?? "v07");
  const report = (variantId: string, label: string) => setReportFor({ variantId, label });
  const [toast, setToast] = useState("");
  const [backTo, setBackTo] = useState<Phase>("home"); // kartochka/daftar/natija qayerdan ochilgan
  const deadline = useRef(0);
  const pending = useRef(new Map<string, string>()); // yuborilmagan javoblar (qayta urinish uchun)
  const submitting = useRef(false);
  /** haftalik mock rejimi: imtihon ekrani bir xil, API boshqa (natija darhol ko'rsatilmaydi) */
  const mockMode = useRef(false);
  const [surveyId, setSurveyId] = useState<string | null>(null);
  const [mockDone, setMockDone] = useState<MockSubmitDto | null>(null);
  const [mockResultId, setMockResultId] = useState<number | null>(null);
  const ex = () => (mockMode.current
    ? { state: api.mockState, save: api.mockSave, mark: api.mockMark }
    : { state: api.state, save: api.save, mark: api.mark });

  /** Kim kiryapti: ro'yxatdan o'tgan -> bosh sahifa; yangi -> tanishtiruv -> anketa */
  const boot = useCallback(() => {
    api.profile()
      .then((p) => {
        setProfile(p);
        // bot xabarlari ham shu tilda bo'lishi uchun serverga yoziladi
        // getLang(): gidratatsiyada `lang` hali server qiymati (uz) bo'ladi
        if (p.language !== getLang()) api.setLanguage(getLang()).catch(() => {});
        if (p.registered) setPhase("home");
        else setPhase(prefs.get("onboarded") ? "register" : "welcome");
      })
      .catch((e: any) => {
        setError(e instanceof Error ? e.message : T("Xatolik"));
        // 401: brauzerda ochilgan (initData yo'q) yoki Telegram sessiyasi eskirgan (24 soat)
        setPhase(e?.status === 403 ? "closed" : e?.status === 401 ? "outside" : "error");
      });
  }, []);

  useEffect(() => {
    const app = tg();
    app?.ready();
    app?.expand();
    const off = syncTheme();
    // Bot xabaridagi so'rovnoma tugmasi: /exam?survey=<id> — anketa va bosh sahifasiz, to'g'ridan-to'g'ri so'rovnoma
    const sv = new URLSearchParams(window.location.search).get("survey");
    if (sv) { setSurveyId(sv); setPhase("survey"); return off; }
    boot();
    return off;
  }, [boot]);


  const begin = useCallback(async (variantId: string | null, mockId?: number) => {
    setBusy(true);
    haptic.tap("medium");
    mockMode.current = mockId !== undefined;
    try {
      const { attemptId } = mockId !== undefined ? await api.mockStart(mockId) : await api.start(variantId!);
      const s = await ex().state(attemptId);
      if (s.status !== "in_progress") {
        if (mockId !== undefined) { setMockDone(await api.mockSubmit(attemptId)); setPhase("mockDone"); return; }
        setResult(await api.result(attemptId));
        setPhase("result");
        return;
      }
      setState(s);
      setAnswers(s.answers);
      setMarkedState(s.marked ?? []);
      pending.current.clear();
      submitting.current = false;
      deadline.current = Date.now() + s.secondsLeft * 1000;
      setLeft(s.secondsLeft);
      setIdx(0);
      setSaveStatus("idle");
      setPhase("exam");
    } catch (e: any) {
      setError(e instanceof Error ? e.message : T("Xatolik"));
      setPhase(e?.status === 403 ? "closed" : "error");
    } finally {
      setBusy(false);
    }
  }, []);

  const finish = useCallback(async () => {
    if (!state || submitting.current) return;
    submitting.current = true;
    setBusy(true);
    try {
      try {
        await flush();
      } catch (e: any) {
        if (e?.status !== 409) throw e; // 409: vaqt tugagan, baribir yakunlaymiz
      }
      if (mockMode.current) {
        setMockDone(await api.mockSubmit(state.attemptId));
        haptic.success();
        setPhase("mockDone");
        window.scrollTo(0, 0);
        return;
      }
      setResult(await api.submit(state.attemptId));
      haptic.success();
      setPhase("result");
      window.scrollTo(0, 0);
    } catch (e) {
      submitting.current = false;
      setError(e instanceof Error ? e.message : T("Yakunlashda xatolik"));
    } finally {
      setBusy(false);
      setConfirming(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  // taymer: faqat ko'rsatish uchun; haqiqiy deadline serverda
  useEffect(() => {
    if (phase !== "exam") return;
    const t = setInterval(() => {
      const s = Math.max(0, Math.round((deadline.current - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) finish();
    }, 1000);
    return () => clearInterval(t);
  }, [phase, finish]);

  async function flush() {
    if (!state) return;
    for (const [key, value] of [...pending.current]) {
      await ex().save(state.attemptId, key, value);
      if (pending.current.get(key) === value) pending.current.delete(key);
    }
  }

  const onChange = useCallback(
    async (key: string, value: string) => {
      if (!state) return;
      setAnswers((a) => {
        const n = { ...a };
        if (value === "") delete n[key];
        else n[key] = value;
        return n;
      });
      pending.current.set(key, value);
      setSaveStatus("saving");
      try {
        await flush();
        setSaveStatus("saved");
      } catch (e: any) {
        if (e?.status === 409) { finish(); return; } // vaqt tugagan
        setSaveStatus("failed"); // keyingi o'zgarishda yoki "Yakunlash" da qayta uriniladi
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state, finish],
  );

  const questions = state?.questions ?? [];
  const answeredLabels = useMemo(() => {
    const set = new Set<string>();
    for (const q of questions) if (unitKeys(q).some((k) => answers[k])) set.add(q.label);
    return set;
  }, [questions, answers]);
  const fullyAnswered = useMemo(
    () => questions.filter((q) => unitKeys(q).every((k) => answers[k])).length,
    [questions, answers],
  );

  // savol almashganda sahifa boshidan ko'rsatiladi
  useEffect(() => {
    if (phase === "exam") window.scrollTo(0, 0);
  }, [idx, phase]);

  const go = (i: number) => { haptic.select(); setIdx(i); };

  // "keyin qaytaman" belgisi: darhol ko'rinadi, serverga yoziladi (xato bo'lsa qaytariladi)
  const toggleMark = async (label: string) => {
    if (!state) return;
    const on = !marked.includes(label);
    haptic.tap();
    setMarkedState((m) => (on ? [...m, label] : m.filter((x) => x !== label)));
    try {
      const r = await ex().mark(state.attemptId, label, on);
      setMarkedState(r.marked);
    } catch {
      setMarkedState((m) => (on ? m.filter((x) => x !== label) : [...m, label]));
    }
  };

  // bosh sahifa: natijalar tarixi va reyting (xato bo'lsa jim: asosiy oqimga xalaqit bermaydi)
  const loadMe = useCallback(async () => {
    api.exams().then((list) => {
      setVariantNames(list.map((e) => e.variantId));
      setExams(list);
      // tanlangan variant ro'yxatda bo'lmasa (masalan o'chirilgan) — birinchisi
      setVariant((v) => (list.some((e) => e.variantId === v) ? v : list[0]?.variantId ?? v));
    }).catch(() => setExams([]));
    api.daily().then(setDaily).catch(() => {});
    api.myAssignments().then(setTasks).catch(() => {});
    try { const m = await api.me(); setMe(m); setProfile(m.profile); } catch (e: any) { if (e?.status === 403) { setError(e.message); setPhase("closed"); } }
  }, []);
  useEffect(() => { if (phase === "home" || phase === "profile") loadMe(); }, [phase, loadMe]);
  // kontent paneliga ruxsat (403 bo'lsa jim)
  const rolesLoaded = useRef(false);
  useEffect(() => {
    if (phase !== "profile" && (phase !== "home" || rolesLoaded.current)) return;
    rolesLoaded.current = true;
    api.admin().then((r) => { setIsEditor(true); setIsAdmin(r.role === "admin"); }).catch(() => { setIsEditor(false); setIsAdmin(false); });
    api.teacher().then((r) => setIsTeacher(r.groups.length > 0)).catch(() => setIsTeacher(false));
  }, [phase]);

  const showToast = (t: string) => { setToast(t); setTimeout(() => setToast(""), 2200); };
  const reportSheet = reportFor && (
    <ReportSheet variantId={reportFor.variantId} label={reportFor.label} onClose={() => setReportFor(null)} onSent={() => { setReportFor(null); showToast(T("Rahmat! Xabaringiz yuborildi")); }} />
  );

  const openResult = async (attemptId: number) => {
    setBusy(true);
    try {
      setResult(await api.result(attemptId));
      setPhase("result");
      window.scrollTo(0, 0);
    } catch (e) {
      setError(e instanceof Error ? e.message : T("Xatolik"));
      setPhase("error");
    } finally {
      setBusy(false);
    }
  };

  if (phase === "loading")
    return <main className="state"><div className="spinner" /></main>;

  if (phase === "welcome")
    return <Onboarding onDone={() => { prefs.set("onboarded", "1"); setPhase(profile && !profile.registered ? "register" : "home"); window.scrollTo(0, 0); }} />;

  if ((phase === "register" || phase === "editProfile") && profile)
    return (
      <ProfileFormView
        p={profile}
        mode={phase === "register" ? "register" : "edit"}
        onBack={phase === "editProfile" ? () => setPhase("profile") : undefined}
        onSaved={(p) => {
          setProfile(p);
          if (phase === "register") showToast(T("Xush kelibsiz, {name}!", { name: p.displayName.split(" ")[0] }));
          else showToast(T("Saqlandi"));
          // yangi o'quvchi: darhol diagnostika (o'qituvchiga emas) — daraja va shaxsiy reja shundan
          if (phase === "register" && p.grade !== "oqituvchi") { setBlitsResultId(null); setOnboardBlits(true); setPhase("blits"); }
          else setPhase(phase === "register" ? "home" : "profile");
          window.scrollTo(0, 0);
        }}
      />
    );

  // kompyuterda (≥1024px) yon menyu va tepa qator; telefonda CSS bilan yashirin
  const wrap = (node: React.ReactNode) => (
    <Shell
      phase={phase === "teacher" && groupResults ? "groups" : phase}
      profile={profile}
      streak={daily?.streak.current ?? 0}
      notebook={daily?.notebook ?? 0}
      isTeacher={isTeacher}
      isEditor={isEditor}
      isAdmin={isAdmin}
      onNav={(id: NavId) => {
        if (id === "notebook" || id === "cards" || id === "guides") setBackTo("home");
        setPracticeTopic(null);
        if (id === "results" || id === "stats" || id === "home" || id === "profile") loadMe();
        setPhase(id); window.scrollTo(0, 0);
      }}
    >
      {node}
    </Shell>
  );

  if (phase === "teacher")
    return wrap(<TeacherPanel key={groupResults ?? "panel"} exams={exams} initialGroup={groupResults ?? undefined}
      onExit={() => { setPhase(groupResults ? "groups" : "profile"); setGroupResults(null); window.scrollTo(0, 0); }} />);

  const nav = (p: Phase) => { setPhase(p); window.scrollTo(0, 0); };
  if (phase === "daily")
    return wrap(<DailyView onExit={() => nav("home")} />);
  if (phase === "blits")
    return wrap(<BlitsView key={blitsResultId ?? "new"} resultId={blitsResultId} onboarding={onboardBlits}
      onExit={() => { setOnboardBlits(false); nav("home"); }} onExam={() => { setOnboardBlits(false); nav("home"); }}
      onPractice={(t) => { setPracticeTopic(t); nav("practice"); }} />);
  if (phase === "cards")
    return wrap(<CardsView onExit={() => nav(backTo)} />);
  if (phase === "notebook")
    return wrap(<NotebookView onExit={() => nav(backTo)} onDaily={() => nav("daily")} />);
  if (phase === "reports")
    return wrap(<ReportsView onBack={() => nav("profile")} />);
  if (phase === "saved")
    return wrap(<SavedView onExit={() => nav("profile")} onPractice={() => nav("practice")} />);
  if (phase === "stats")
    return wrap(<StatsView history={me?.history ?? []} onBack={() => nav("profile")} onPractice={() => nav("practice")} onExam={() => nav("home")} />);
  if (phase === "results")
    return wrap(<ResultsListView history={me?.history ?? []} onBack={() => nav("profile")} onExam={() => nav("home")} onOpen={(id) => { setBackTo("results"); openResult(id); }}
      extra={<MockResultsSection onOpen={(id) => { setBackTo("results"); setMockResultId(id); nav("mockResult"); }} />} />);
  if (phase === "badges")
    return wrap(<BadgesView onBack={() => nav("profile")} />);
  if (phase === "rating")
    return wrap(<RatingView profile={profile} onBack={() => nav(backTo === "profile" ? "profile" : "home")} onDaily={() => nav("daily")}
      onProfile={() => nav("editProfile")} onTilla={() => nav("tilla")} onProfileChanged={(x) => setProfile((p) => (p ? { ...p, ...x } : p))} />);
  if (phase === "tilla")
    return wrap(<TillaView onBack={() => nav("profile")} onRating={() => { setBackTo("profile"); nav("rating"); }} onBozor={() => nav("bozor")} />);
  if (phase === "survey" && surveyId)
    return <SurveyView id={surveyId} onDone={() => { setSurveyId(null); window.history.replaceState(null, "", "/exam"); setPhase("loading"); boot(); }} />;
  if (phase === "surveyAdmin")
    return wrap(<SurveyAdminView onBack={() => nav("profile")} />);
  if (phase === "bozor")
    return wrap(<BozorView onBack={() => nav("tilla")} isAdmin={isAdmin} />);

  if (phase === "guides")
    return wrap(<GuidesView onBack={() => nav(backTo)} />);
  if (phase === "founder")
    return wrap(<FounderView onBack={() => nav("profile")} />);
  if (phase === "mockAdmin")
    return wrap(<MockAdminView onBack={() => nav("profile")} />);
  if (phase === "mockResult" && mockResultId)
    return wrap(<MockResultView mockId={mockResultId} onBack={() => nav(backTo === "results" ? "results" : "home")} />);
  if (phase === "mockDone" && mockDone)
    return wrap(<MockDoneView r={mockDone} onHome={() => { setMockDone(null); setState(null); mockMode.current = false; nav("home"); }} />);
  if (phase === "announce")
    return wrap(<AnnounceAdminView onBack={() => nav("profile")} />);
  if (phase === "broadcast")
    return wrap(<BroadcastAdminView onBack={() => nav("profile")} />);
  if (phase === "groups")
    return wrap(<GroupsView onBack={() => nav("profile")} onResults={(code) => { setGroupResults(code); nav("teacher"); }} />);

  if (phase === "admin")
    return wrap(<AdminPanel onExit={() => { setPhase("profile"); window.scrollTo(0, 0); }} />);

  if (phase === "profile" && profile)
    return wrap(
      <>
        <ProfileView
          p={profile}
          history={me?.history ?? []}
          onBack={() => { setPhase("home"); window.scrollTo(0, 0); }}
          onEdit={() => { setPhase("editProfile"); window.scrollTo(0, 0); }}
          onOpenAdmin={isEditor ? () => { setPhase("admin"); window.scrollTo(0, 0); } : undefined}
          onOpenTeacher={isTeacher ? () => { setPhase("teacher"); window.scrollTo(0, 0); } : undefined}
          onOpenGroups={isAdmin ? () => { setPhase("groups"); window.scrollTo(0, 0); } : undefined}
          onOpenFounder={isAdmin ? () => { setPhase("founder"); window.scrollTo(0, 0); } : undefined}
          onOpenAnnounce={isAdmin ? () => { setPhase("announce"); window.scrollTo(0, 0); } : undefined}
          onOpenMock={isAdmin ? () => { setPhase("mockAdmin"); window.scrollTo(0, 0); } : undefined}
          onOpenBroadcast={isAdmin ? () => { setPhase("broadcast"); window.scrollTo(0, 0); } : undefined}
          onOpenSurveys={isAdmin ? () => { setPhase("surveyAdmin"); window.scrollTo(0, 0); } : undefined}
          daily={daily}
          nav={{
            onSaved: () => nav("saved"),
            onReports: () => nav("reports"),
            onStats: () => nav("stats"),
            onResults: () => nav("results"),
            onBadges: () => nav("badges"),
            onRating: () => { setBackTo("profile"); nav("rating"); },
            onTilla: () => nav("tilla"),
            onNotebook: () => { setBackTo("profile"); nav("notebook"); },
            onCards: () => { setBackTo("profile"); nav("cards"); },
            onGuides: () => { setBackTo("profile"); nav("guides"); },
          }}
          onToggleReminder={async (v) => {
            setDaily((d) => (d ? { ...d, reminder: v } : d));
            try { await api.setReminder(v); } catch { showToast(T("Saqlab bo'lmadi")); }
          }}
        />
        {toast && <Toast text={toast} />}
      </>
    );

  // 403: yopiq pilot, taklif kodi yo'q. Qayta urinish foyda bermaydi, kodni botga yuborish kerak
  if (phase === "closed")
    return (
      <main className="state enter">
        <div className="glyph"><IconLock /></div>
        <h1 className="t-title2">{T("Yopiq pilot")}</h1>
        <p className="t-sub muted">{error}</p>
        <button className="btn filled" onClick={() => tg()?.close()}>{T("Botga qaytish")}</button>
      </main>
    );

  if (phase === "outside") {
    const inside = !!tg()?.initData;
    return (
      <main className="state enter">
        <Logo height={56} />
        <h1 className="t-title2" style={{ marginTop: 12 }}>{inside ? T("Ilovani qaytadan oching") : T("Daraja Mock Telegram'da ishlaydi")}</h1>
        <p className="t-sub muted">{inside
          ? T("Ilova uzoq vaqt ochiq turgan. Yopib, botdan qaytadan oching, javoblaringiz saqlangan.")
          : T("Kirish Telegram akkauntingiz orqali, parol kerak emas. Botni ochib, «Imtihonni ochish» tugmasini bosing.")}</p>
        {inside
          ? <button className="btn filled" onClick={() => tg()?.close()}>{T("Botga qaytish")}</button>
          : <a className="btn filled" style={{ textDecoration: "none" }} href={BOT_URL}>{T("Telegram'da ochish")}</a>}
        <LegalLine />
      </main>
    );
  }

  if (phase === "error")
    return (
      <main className="state enter">
        <div className="glyph"><IconInfo /></div>
        <h1 className="t-title2">{T("Nimadir xato ketdi")}</h1>
        <p className="t-sub muted">{error}</p>
        <button className="btn filled" onClick={() => { setError(""); setPhase("loading"); boot(); }}>{T("Qaytadan urinish")}</button>
      </main>
    );

  if (phase === "home")
    return wrap(
      <>
      <Home
        busy={busy}
        me={me}
        profile={profile}
        daily={daily}
        tasks={tasks}
        onTask={(t) => {
          if (t.kind === "variant" && t.variantId) { setVariant(t.variantId); prefs.set("variant", t.variantId); window.scrollTo({ top: 0, behavior: "smooth" }); }
          else { setPhase("practice"); window.scrollTo(0, 0); }
        }}
        onDaily={() => { setPhase("daily"); window.scrollTo(0, 0); }}
        onNotebook={() => { setBackTo("home"); setPhase("notebook"); window.scrollTo(0, 0); }}
        onCards={() => { setBackTo("home"); setPhase("cards"); window.scrollTo(0, 0); }}
        onGuides={() => { setBackTo("home"); setPhase("guides"); window.scrollTo(0, 0); }}
        onBadges={() => { setPhase("badges"); window.scrollTo(0, 0); }}
        onOpenProfile={() => { setPhase("profile"); window.scrollTo(0, 0); }}
        onStats={() => { loadMe(); setPhase("stats"); window.scrollTo(0, 0); }}
        exams={exams}
        variant={variant}
        onSelectVariant={(v) => { setVariant(v); prefs.set("variant", v); }}
        onStart={() => begin(variant)}
        onOpenResult={(id) => { setBackTo("home"); openResult(id); }}
        onPractice={(t) => { setPracticeTopic(t ?? null); setPhase("practice"); window.scrollTo(0, 0); }}
        onBlits={(id) => { setBlitsResultId(id ?? null); nav("blits"); }}
        onGoalChanged={(level) => setProfile((p) => (p ? { ...p, targetLevel: level } : p))}
        onRating={() => { setBackTo("home"); nav("rating"); }}
        onMockStart={(id) => begin(null, id)}
        onMockResult={(id) => { setBackTo("home"); setMockResultId(id); nav("mockResult"); }}
        onAnnounce={(t) => {
          if (t === "blits") { setBlitsResultId(null); nav("blits"); }
          else if (t === "practice") { setPracticeTopic(null); nav("practice"); }
          else { if (t === "stats") loadMe(); setBackTo("home"); nav(t); }
        }}
      />
      {toast && <Toast text={toast} />}
      </>
    );

  if (phase === "practice")
    return wrap(
      <>
        <PracticeView topic={practiceTopic} onExit={() => { setPracticeTopic(null); setPhase("home"); window.scrollTo(0, 0); }} onReport={report} />
        {reportSheet}
        {toast && <Toast text={toast} />}
      </>
    );

  if (phase === "result" && result)
    return wrap(
      <>
        <ResultView r={result} targetLevel={profile?.targetLevel} homeLabel={backTo === "results" ? T("Natijalarimga qaytish") : undefined} onReport={report} onHome={() => { setResult(null); setState(null); setPhase(backTo === "results" ? "results" : "home"); setBackTo("home"); window.scrollTo(0, 0); }} />
        {reportSheet}
        {toast && <Toast text={toast} />}
      </>
    );

  const q = questions[idx];
  const progress = questions.length ? (answeredLabels.size / questions.length) * 100 : 0;
  return (
    <>
      <header className="navbar">
        <div className="navbar-row">
          <button className="btn plain" onClick={() => { haptic.warn(); setConfirming(true); }}>{T("Yakunlash")}</button>
          <div className="nav-title">
            <span className="t-headline">{idx + 1} / {questions.length}</span>
            <span className="t-cap" data-s={saveStatus} aria-live="polite">{SAVE_TEXT[saveStatus] && T(SAVE_TEXT[saveStatus])}</span>
          </div>
          <span className={`pill${left < 300 ? " warn" : ""}`} aria-label={T("Qolgan vaqt {time}", { time: fmt(left) })}><IconTimer />{fmt(left)}</span>
        </div>
        <div className="progress" aria-hidden="true"><i style={{ width: `${progress}%` }} /></div>
        <div style={{ height: 8 }} />
      </header>

      <main className="exam-body">
        {q && <div key={q.label} className="enter"><QuestionView q={q} answers={answers} onChange={onChange} onReport={() => state && report(state.variantId, q.label)} /></div>}
      </main>

      <div className="dock">
        <div className="toolbar">
          <button className="btn" disabled={idx === 0} onClick={() => go(idx - 1)}><IconChevronLeft size={20} />{T("Oldingi")}</button>
          <div className="mid-btns">
            <button className={`btn icon-btn${q && marked.includes(q.label) ? " marked" : ""}`} aria-pressed={!!q && marked.includes(q.label)} aria-label={q && marked.includes(q.label) ? T("Belgini olib tashlash") : T("Keyin qaytaman deb belgilash")} onClick={() => q && toggleMark(q.label)}>
              <IconBookmark filled={!!q && marked.includes(q.label)} />
            </button>
            <button className="btn icon-btn" onClick={() => { haptic.tap(); setMapOpen(true); }} aria-label={T("Savollar xaritasi")} aria-haspopup="dialog"><IconGrid /></button>
          </div>
          <button className="btn filled" disabled={idx === questions.length - 1} onClick={() => go(idx + 1)}>{T("Keyingi")}<IconChevronRight size={20} /></button>
        </div>
      </div>

      {mapOpen && (
        <>
          <div className="scrim" onClick={() => setMapOpen(false)} />
          <div className="sheet" role="dialog" aria-modal="true" aria-label={T("Savollar xaritasi")}>
            <div className="grabber" />
            <div className="sheet-head">
              <h2 className="t-title3">{T("Topshiriqlar")}</h2>
              <button className="btn small" onClick={() => setMapOpen(false)}>{T("Tayyor")}</button>
            </div>
            <div className="legend t-foot muted">
              <span><i className="done" />{T("Javob berilgan")} · {answeredLabels.size}</span>
              <span><i />{T("Qolgan")} · {questions.length - answeredLabels.size}</span>
              {marked.length > 0 && <span><i className="marked" />{T("Belgilangan")} · {marked.length}</span>}
            </div>
            <nav className="qgrid">
              {questions.map((x, i) => (
                <button
                  key={x.label}
                  className={`qcell${x.label.includes("-") ? " wide" : ""}${i === idx ? " current" : ""}${answeredLabels.has(x.label) ? " done" : ""}${marked.includes(x.label) ? " marked" : ""}`}
                  onClick={() => { go(i); setMapOpen(false); }}
                  aria-label={T("{label}-topshiriq", { label: x.label })}
                  aria-current={i === idx ? "step" : undefined}
                >{x.label}</button>
              ))}
            </nav>
          </div>
        </>
      )}

      {reportSheet}
      {toast && <Toast text={toast} />}

      {confirming && (
        <div className="alert-wrap" role="alertdialog" aria-modal="true" aria-labelledby="fin-t">
          <div className="alert">
            <div className="alert-body">
              <h3 id="fin-t">{T("Imtihonni yakunlaysizmi?")}</h3>
              <p>{T("{done} / {total} topshiriq to'liq javoblangan. Qolgan vaqt: {time}.", { done: fullyAnswered, total: questions.length, time: fmt(left) })}</p>
              {marked.length > 0 && <p style={{ color: "var(--orange)" }}>🔖 {T("{n} ta belgilangan savol: {list}", { n: marked.length, list: marked.join(", ") })}</p>}
              {error && <p className="err">{error}</p>}
            </div>
            <div className="alert-actions">
              <button onClick={() => setConfirming(false)} disabled={busy}>{T("Davom etish")}</button>
              <button onClick={finish} disabled={busy}>{busy ? "…" : T("Yakunlash")}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
