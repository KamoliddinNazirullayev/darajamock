"use client";
import { tg } from "./tg";
import { getLang, T } from "./i18n";
import type { FeedbackDto } from "./feedback";
import type { AdminAnnouncementDto, AnnouncementDto } from "./announce";
export type { AdminAnnouncementDto, AnnouncementDto };
import type { MockCardDto } from "./mock";
export type { MockCardDto };
export type AdminMockDto = import("@/server/mock").AdminMockPayload;
export type MockSubmitDto = { mockId: number; title: string; answered: number; endsAt: string };
export type MockResultDto = Awaited<ReturnType<typeof import("@/server/mock-results").myMockResult>>;
export type MockRatingDto = Awaited<ReturnType<typeof import("@/server/mock-results").mockRating>>;
export type MockResultBrief = import("./mock").MockResultBrief;
export type AdminMockResultsDto = import("@/server/mock-results").AdminMockResults;
export type AdminBroadcastDto = import("@/server/broadcast").AdminBroadcastDto;
export type BroadcastMedia = import("@/server/broadcast").BroadcastMedia;
export type BroadcastList = { items: AdminBroadcastDto[]; counts: Record<"all" | "registered" | "beta", number> };


export type QuestionDto = { position: number; label: string; type: string; payload: any; variantId?: string; explanation?: string | null };
export type AttemptState = {
  attemptId: number;
  variantId: string;
  status: "in_progress" | "submitted" | "expired";
  title: string;
  durationMin: number;
  secondsLeft: number;
  questions: QuestionDto[];
  answers: Record<string, string>;
  marked?: string[];
};
export type UnitDto = { key: string; no: number; label: string; topic: string | null; points: number; given: string | null; correct: boolean; awarded: number; expected: string };
export type TopicDto = { id: string; label: string; score: number; max: number; percent: number; correct: number; total: number };
export type ResultDto = {
  attemptId: number;
  variantId: string;
  variantName: string;
  status: string;
  rawScore: number;
  maxRaw: number;
  scaledScore: number;
  level: string;
  disclaimer: string;
  submittedAt: string | null;
  units: UnitDto[];
  topics: TopicDto[];
  questions: QuestionDto[];
  compare: CompareDto | null;
};
export type CompareDto = { attemptNo: number; prevAttemptId: number; prevSubmittedAt: string | null; prevScore: number; prevLevel: string | null; delta: number; fixed: string[]; lost: string[]; topics: Array<{ id: string; label: string; before: number; after: number }> };
export type HistoryItem = { attemptId: number; variantId: string; status: string; submittedAt: string | null; scaledScore: number; level: string | null };
export type RatingDto = { group: string | null; rows: Array<{ place: number; name: string; best: number; isMe: boolean }>; me: { place: number; best: number } | null; size: number };
export type ProfileDto = {
  telegramId: number; username: string | null; firstName: string | null; lastName: string | null; photoUrl: string | null;
  fullName: string | null; displayName: string; region: string | null; district?: string | null; school: string | null; grade: string | null; targetLevel: string | null; examDate?: string | null;
  registered: boolean; registeredAt: string | null; memberSince: string; group: string | null; showInRating: boolean; language?: string;
};
export type ProfileForm = { fullName: string; region: string; district: string | null; school: string; grade: string; targetLevel: string | null; examDate: string | null };
export type TillaScope = "uz" | "region" | "district" | "grade" | "group";
export type TillaPeriod = "week" | "all";
export type BozorDto = { open: boolean; goal: number; users: number; gifts: import("@/lib/bozor").Gift[]; balance: { kumush: number; tilla: number; olmos: number } };
export type TillaBalance = { today: number; week: number; all: number; kumush: number; olmos: number; kumushToday: number };
export type TillaRow = { place: number; total: number; isMe: boolean; name: string | null; photo: string | null; region: string | null };
export type TillaBoard = {
  scope: TillaScope; period: TillaPeriod; week: { start: string; end: string }; balance: TillaBalance; showInRating: boolean;
  district: string | null; region: string | null; eligible: boolean;
  needs: "profile" | "district" | "group" | null; title: string | null; rows: TillaRow[]; me: TillaRow | null; size: number;
};
export type TillaHistory = { balance: TillaBalance; items: Array<{ amount: number; reason: string; currency: string; day: string; at: string }>; medals: Array<{ week: string; scope: string; place: number }> };
export type MeDto = { showInRating: boolean; profile: ProfileDto; history: HistoryItem[]; rating: RatingDto };
export type PracticeDto = { variantId: string; hidden?: number; topics: Array<{ id: string; label: string; count: number }>; questions: QuestionDto[] };
export type CheckDto = { label: string; explanation?: string | null; units: Array<{ key: string; given: string | null; correct: boolean; expected: string }> };
export type ExamInfo = { variantId: string; label: string; durationMin: number; questions: number; best: number | null; attempts: number; inProgress: boolean };
export type AdminExam = { variantId: string; label: string; total: number; verified: number; flagged: number };
export type AdminQuestion = { id: number; variantId: string; position: number; label: string; type: string; payload: any; answerKey: any; flags: string[]; verified: boolean; explanation: string | null; editedAt: string | null; history?: Array<{ at: string; by: number; keyChanged: boolean }> };
export type QueueItem = { id: number; variantId: string; label: string; verified: boolean; reasons: string[]; reports: number };
export type DailyOverview = { today: { status: "submitted" | "expired" | "in_progress"; correct: number | null; total: number } | null; streak: { current: number; best: number; doneToday: boolean }; last: Array<{ day: string; correct: number | null; total: number }>; reminder: boolean; notebook: number; cards?: { due: number; fresh: number; learned: number; total: number } };
export type DailyState = { id: number; day: string; status: "submitted" | "in_progress"; secondsLeft: number; questions: Array<QuestionDto & { index: number }>; answers: Record<string, string>; result?: DailyResult };
export type DailyResult = { correct: number; total: number; items: Array<{ index: number; variantId: string; label: string; correct: boolean; given: string | null; expected: string | null; explanation: string | null }>; streak?: { current: number; best: number } };
export type BlitsState = { id: number; kind?: "blits" | "practice"; status: "submitted" | "in_progress"; secondsLeft: number; questions: Array<QuestionDto & { index: number }>; answers: Record<string, string> };
export type BlitsTopic = { id: string; label: string; correct: number; total: number };
export type BlitsResult = DailyResult & { id: number; kind?: "blits" | "practice"; scaled: number; level: string; topics: BlitsTopic[]; weak: BlitsTopic[]; state?: BlitsState };
export type BlitsOverview = { inProgress: boolean; count: number; last: { id: number; correct: number; total: number; level: string; scaled: number; weak: Array<{ id: string; label: string }>; at: string } | null };
export type NotebookDto = { count: number; cleared: number; topics: Array<{ id: string; label: string; count: number }>; items: Array<{ variantId: string; label: string; topic: string | null; streak: number; misses: number }> };
export type NotebookCheck = CheckDto & { allCorrect: boolean; streak: number; cleared: boolean; need: number };
export type TeacherMember = { userId: number; name: string; username: string | null; school: string | null; attempts: number; best: number | null; last: { score: number; level: string | null; at: string } | null; lastActive: string | null; topics: Record<string, number> };
export type TeacherAssignment = { id: number; title: string; note: string | null; dueDay: string; kind: string; target: number; done: number; total: number; members: Record<string, { done: boolean; progress: number }> };
export type TeacherGroup = { code: string; note: string | null; members: TeacherMember[]; topics: Array<{ id: string; label: string }>; assignments: TeacherAssignment[] };
export type MyAssignment = { id: number; title: string; note: string | null; dueDay: string; kind: "variant" | "topic"; variantId: string | null; topic: string | null; target: number; done: boolean; progress: number; overdue: boolean };
export type CardsOverview = { total: number; learned: number; due: number; fresh: number; hidden: number; boxes: number[] };
export type FlashCard = { id: string; text: string; textRu?: string | null; topic: string | null; topicLabel: string | null; variantIds: string[]; box: number };
export type CardCheck = { id: string; correct: boolean; given: number | null; year: number; box: number; dueDay: string; diff: number | null };
export type AdminGroup = {
  code: string; note: string | null; maxUses: number; usedCount: number; disabled: boolean; createdAt: string;
  teacher: { telegramId: number; name: string } | null; link: string | null; teacherLink: string | null;
};
export type FounderDto = import("@/server/founder").FounderStats;
export type GuideSection = { id: string; title: string; items: Array<{ id: string; title: string; description: string | null; available: boolean; sizeKb: number | null }> };
export type ParentsDto = { parents: Array<{ id: number; name: string; since: string }>; code: { code: string; expiresAt: string } | null; max: number; link: string | null; startCommand: string | null };
export type Badge = { id: string; emoji: string; title: string; desc: string; earned: boolean; earnedAt: string | null; progress: number; goal: number };
export type GoalPlanItem = { id: "daily" | "exam" | "practice"; title: string; done: number; target: number; unit: string; topic?: string | null };
export type GoalDto = {
  level: string | null; min: number | null; examDate: string | null; daysLeft: number | null;
  current: number | null; currentLevel: string | null; source: "exam" | "blits" | null; diagnosed: boolean; intensity: "low" | "mid" | "high";
  best: number | null; exams: number; gap: number | null; reached: boolean; perWeek: number | null;
  weak: Array<{ id: string; label: string; percent: number }>;
  week: { start: string; end: string; plan: GoalPlanItem[]; done: number };
};
export type BadgesDto = { badges: Badge[]; earned: number; total: number; fresh: string[] };
export type MyStats = {
  exams: number; best: number | null; avg: number | null; last: number | null; first: number | null;
  trend: Array<{ attemptId: number; score: number; level: string | null; at: string | null; variant: string }>;
  parts: Array<{ id: string; label: string; correct: number; total: number; percent: number }>;
  topics: Array<{ id: string; label: string; correct: number; total: number; percent: number }>;
  unansweredPct: number;
  daily: { days: number; percent: number; streakBest: number; streak: number };
  practice: { count: number; percent: number };
  cards: { learned: number; total: number };
};
export type SavedItem = QuestionDto & { variantId: string; topicLabel: string; savedAt: string };
export type SavedDto = { items: SavedItem[]; hidden: number; total: number };
export type SavedCheck = { allCorrect: boolean; units: Array<{ key: string; given: string | null; correct: boolean; expected: string }>; explanation: string | null };
export type MyReport = { id: number; variantId: string; variantName: string; label: string; reason: string; message: string | null; status: "open" | "fixed" | "reviewed"; createdAt: string; resolvedAt: string | null; fresh: boolean };
export type MyReportsDto = { items: MyReport[]; open: number; fixed: number; fresh: number };
export type ReportReason = "question" | "options" | "answer" | "image" | "other";

export type SurveyStateDto = { survey: import("@/lib/survey").Survey; answers: Record<string, import("@/lib/survey").SurveyAnswer>; finished: boolean; closed: boolean };
export type SurveyListItem = { id: string; title: import("@/lib/survey").SurveyText; active: boolean; questions: number; opened: number; finished: number };
export type SurveyResultsDto = {
  survey: { id: string; title: import("@/lib/survey").SurveyText; active: boolean };
  totals: { opened: number; finished: number; unfinished: number }; selected: number;
  segments: Array<{ id: string; label: string; count: number }>;
  questions: Array<{ id: string; text: import("@/lib/survey").SurveyText; answered: number; options: Array<{ id: string; text: import("@/lib/survey").SurveyText; count: number }>; others: string[] }>;
};

function headers(): HeadersInit {
  const initData = tg()?.initData ?? "";
  const h: Record<string, string> = { "content-type": "application/json", "x-lang": getLang() };
  if (initData) h.authorization = `tma ${initData}`; // lokal devda server DEV_TELEGRAM_ID dan foydalanadi
  return h;
}

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, headers: headers(), cache: "no-store" });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    // server xabarlari o'zbekcha — joriy tilga o'giriladi
    const fields = body.fields ? Object.fromEntries(Object.entries(body.fields as Record<string, string>).map(([k, v]) => [k, T(v)])) : undefined;
    throw Object.assign(new Error(T(body.error ?? "Xatolik")), { status: res.status, fields });
  }
  return body as T;
}

export const api = {
  start: (variantId = "v07") => call<{ attemptId: number; resumed: boolean }>("/api/attempts", { method: "POST", body: JSON.stringify({ variantId }) }),
  state: (id: number) => call<AttemptState>(`/api/attempts/${id}`),
  save: (id: number, key: string, value: string) => call<{ ok: true }>(`/api/attempts/${id}/answer`, { method: "PUT", body: JSON.stringify({ key, value }) }),
  mark: (id: number, label: string, on: boolean) => call<{ marked: string[] }>(`/api/attempts/${id}/mark`, { method: "PUT", body: JSON.stringify({ label, on }) }),
  pdf: (id: number) => call<{ ok: true; fileName: string }>(`/api/attempts/${id}/pdf`, { method: "POST" }),
  submit: (id: number) => call<ResultDto>(`/api/attempts/${id}/submit`, { method: "POST" }),
  result: (id: number) => call<ResultDto>(`/api/attempts/${id}/result`),
  me: () => call<MeDto>("/api/me"),
  myStats: () => call<MyStats>("/api/me/stats"),
  feedback: (attemptId: number) => call<{ feedback: FeedbackDto | null }>(`/api/attempts/${attemptId}/feedback`),
  sendFeedback: (attemptId: number, f: FeedbackDto) => call<{ feedback: FeedbackDto }>(`/api/attempts/${attemptId}/feedback`, { method: "PUT", body: JSON.stringify(f) }),
  goal: () => call<GoalDto>("/api/me/goal"),
  setGoal: (level: string | null, examDate: string | null) => call<GoalDto>("/api/me/goal", { method: "PUT", body: JSON.stringify({ level, examDate }) }),
  myReports: () => call<MyReportsDto>("/api/me/reports"),
  myReportsSeen: () => call<{ ok: true }>("/api/me/reports/seen", { method: "POST" }),
  saved: () => call<SavedDto>("/api/saved"),
  savedKeys: () => call<{ keys: string[] }>("/api/saved?keys=1"),
  saveQuestion: (variantId: string, label: string) => call<{ saved: boolean }>("/api/saved", { method: "POST", body: JSON.stringify({ variantId, label }) }),
  unsave: (variantId: string, label: string) => call<{ saved: boolean }>("/api/saved", { method: "DELETE", body: JSON.stringify({ variantId, label }) }),
  savedCheck: (variantId: string, label: string, answers: Record<string, string>) => call<SavedCheck>("/api/saved/check", { method: "POST", body: JSON.stringify({ variantId, label, answers }) }),
  profile: () => call<ProfileDto>("/api/profile"),
  saveProfile: (f: Partial<ProfileForm>) => call<ProfileDto>("/api/profile", { method: "PUT", body: JSON.stringify(f) }),
  setLanguage: (language: string) => call<{ language: string }>("/api/me", { method: "PUT", body: JSON.stringify({ language }) }),
  setShowInRating: (v: boolean) => call<{ showInRating: boolean }>("/api/me", { method: "PUT", body: JSON.stringify({ showInRating: v }) }),
  setDistrict: (district: string | null) => call<{ district: string | null }>("/api/me", { method: "PUT", body: JSON.stringify({ district }) }),
  tilla: (scope: TillaScope, period: TillaPeriod) => call<TillaBoard>(`/api/tilla?scope=${scope}&period=${period}`),
  tillaHistory: () => call<TillaHistory>("/api/tilla/history"),
  bozor: () => call<BozorDto>("/api/bozor"),
  setBozorOpen: (open: boolean) => call<{ open: boolean }>("/api/admin/bozor", { method: "PUT", body: JSON.stringify({ open }) }),
  exams: () => call<ExamInfo[]>("/api/exams"),
  teacher: () => call<{ admin: boolean; groups: Array<{ code: string; note: string | null; size: number; active: number; avgBest: number | null }> }>("/api/teacher"),
  teacherGroup: (code: string) => call<TeacherGroup>(`/api/teacher/group?code=${encodeURIComponent(code)}`),
  teacherStudent: (id: number) => call<{ userId: number; name: string; school: string | null; history: HistoryItem[] }>(`/api/teacher/student?id=${id}`),
  teacherResult: (attemptId: number) => call<ResultDto>(`/api/teacher/result?attempt=${attemptId}`),
  teacherExport: (code: string) => call<{ ok: true; fileName: string }>("/api/teacher/export", { method: "POST", body: JSON.stringify({ code }) }),
  teacherAssign: (body: { code: string; kind: "variant" | "topic"; variantId?: string; topic?: string; target?: number; dueDay: string; note?: string }) =>
    call<{ notified: number; list: TeacherAssignment[] }>("/api/teacher/assignments", { method: "POST", body: JSON.stringify(body) }),
  myAssignments: () => call<MyAssignment[]>("/api/assignments"),
  daily: () => call<DailyOverview>("/api/daily"),
  dailyStart: () => call<DailyState>("/api/daily", { method: "POST" }),
  dailyAnswer: (index: number, value: string) => call<{ ok: true }>("/api/daily/answer", { method: "PUT", body: JSON.stringify({ index, value }) }),
  blits: () => call<BlitsOverview>("/api/blits"),
  blitsStart: () => call<BlitsState>("/api/blits", { method: "POST" }),
  blitsAnswer: (id: number, index: number, value: string) => call<{ ok: true }>(`/api/blits/${id}/answer`, { method: "PUT", body: JSON.stringify({ index, value }) }),
  blitsSubmit: (id: number) => call<BlitsResult>(`/api/blits/${id}/submit`, { method: "POST" }),
  blitsResult: (id: number) => call<BlitsResult>(`/api/blits/${id}`),
  dailySubmit: () => call<DailyResult>("/api/daily/submit", { method: "POST" }),
  setReminder: (reminder: boolean) => call<{ reminder: boolean }>("/api/daily", { method: "PUT", body: JSON.stringify({ reminder }) }),
  notebook: () => call<NotebookDto>("/api/notebook"),
  cards: () => call<CardsOverview>("/api/cards"),
  badges: () => call<BadgesDto>("/api/badges"),
  badgesSeen: () => call<{ ok: true }>("/api/badges/seen", { method: "POST" }),
  guides: () => call<{ sections: GuideSection[] }>("/api/guides"),
  sendGuide: (id: string) => call<{ ok: true }>(`/api/guides/${encodeURIComponent(id)}`, { method: "POST" }),
  /** brauzerda yuklab olish (Authorization sarlavhasi bilan, shuning uchun oddiy havola emas) */
  downloadGuide: async (id: string, fileName: string) => {
    const res = await fetch(`/api/guides/${encodeURIComponent(id)}`, { headers: headers() });
    if (!res.ok) throw new Error(T(((await res.json().catch(() => ({}))) as { error?: string }).error ?? "Xatolik"));
    const url = URL.createObjectURL(await res.blob());
    const a = document.createElement("a");
    a.href = url; a.download = fileName; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  },
  survey: (id: string) => call<SurveyStateDto>(`/api/survey/${encodeURIComponent(id)}`),
  surveyAnswer: (id: string, q: string, o: string, other?: string) => call<{ answers: SurveyStateDto["answers"] }>(`/api/survey/${encodeURIComponent(id)}/answer`, { method: "POST", body: JSON.stringify({ q, o, other }) }),
  surveySubmit: (id: string) => call<{ finished: true }>(`/api/survey/${encodeURIComponent(id)}/submit`, { method: "POST" }),
  surveys: () => call<{ items: SurveyListItem[] }>("/api/admin/surveys"),
  surveyResults: (id: string, f: { segment?: string | null; status?: string | null; q1?: string | null }) => {
    const qs = new URLSearchParams(Object.entries(f).filter(([, v]) => v) as Array<[string, string]>).toString();
    return call<SurveyResultsDto>(`/api/admin/surveys/${encodeURIComponent(id)}${qs ? `?${qs}` : ""}`);
  },
  surveyExcel: (id: string) => call<{ ok: true; fileName: string }>(`/api/admin/surveys/${encodeURIComponent(id)}/excel`, { method: "POST" }),
  downloadSurveyExcel: async (id: string) => {
    const res = await fetch(`/api/admin/surveys/${encodeURIComponent(id)}/excel`, { headers: headers() });
    if (!res.ok) throw new Error(T(((await res.json().catch(() => ({}))) as { error?: string }).error ?? "Xatolik"));
    const url = URL.createObjectURL(await res.blob());
    const a = document.createElement("a");
    a.href = url; a.download = `DarajaMock_Sorovnoma.xlsx`; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  },
  parents: () => call<ParentsDto>("/api/parents"),
  parentCode: () => call<ParentsDto>("/api/parents", { method: "POST" }),
  removeParent: (id: number) => call<ParentsDto>("/api/parents", { method: "DELETE", body: JSON.stringify({ id }) }),
  cardsSession: () => call<{ cards: FlashCard[] }>("/api/cards/session"),
  cardsCheck: (id: string, answer: string) => call<CardCheck>("/api/cards/check", { method: "POST", body: JSON.stringify({ id, answer }) }),
  notebookQuestions: (topic?: string) => call<Array<QuestionDto & { streak: number }>>(`/api/notebook/questions${topic ? `?topic=${encodeURIComponent(topic)}` : ""}`),
  notebookCheck: (variantId: string, label: string, answers: Record<string, string>) => call<NotebookCheck>("/api/notebook/check", { method: "POST", body: JSON.stringify({ variantId, label, answers }) }),
  admin: () => call<{ role: "admin" | "teacher"; exams: AdminExam[] }>("/api/admin"),
  resetMe: () => call<Record<string, number>>("/api/admin/reset-me", { method: "POST" }),
  custdev: () => call<{ ok: true; fileName: string; total: number; counts: Record<string, number> }>("/api/admin/custdev", { method: "POST" }),
  founder: (days: number) => call<FounderDto>(`/api/admin/founder?days=${days}`),
  groups: () => call<{ groups: AdminGroup[] }>("/api/admin/groups"),
  mock: () => call<{ mock: MockCardDto | null }>("/api/mock"),
  mockRedeem: (key: string) => call<{ mock: MockCardDto }>("/api/mock", { method: "POST", body: JSON.stringify({ key }) }),
  mockStart: (id: number) => call<{ attemptId: number }>(`/api/mock/${id}/start`, { method: "POST" }),
  mockState: (id: number) => call<AttemptState>(`/api/mock/attempts/${id}`),
  mockSave: (id: number, key: string, value: string) => call<{ ok: true }>(`/api/mock/attempts/${id}/answer`, { method: "PUT", body: JSON.stringify({ key, value }) }),
  mockMark: (id: number, label: string, on: boolean) => call<{ marked: string[] }>(`/api/mock/attempts/${id}/mark`, { method: "PUT", body: JSON.stringify({ label, on }) }),
  mockSubmit: (id: number) => call<MockSubmitDto>(`/api/mock/attempts/${id}/submit`, { method: "POST" }),
  adminMock: () => call<AdminMockDto>("/api/admin/mock"),
  adminMockAccess: (body: { mode?: string; ids?: number[] }) => call<AdminMockDto>("/api/admin/mock/access", { method: "PUT", body: JSON.stringify(body) }),
  createMock: (body: Record<string, unknown>) => call<AdminMockDto & { id: number }>("/api/admin/mock", { method: "POST", body: JSON.stringify(body) }),
  updateMock: (id: number, body: Record<string, unknown>) => call<AdminMockDto>(`/api/admin/mock/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  deleteMock: (id: number) => call<AdminMockDto>(`/api/admin/mock/${id}`, { method: "DELETE" }),
  mockKeys: (id: number, count: number, note: string) => call<AdminMockDto & { codes: string[] }>(`/api/admin/mock/${id}/keys`, { method: "POST", body: JSON.stringify({ count, note }) }),
  mockResult: (id: number) => call<MockResultDto>(`/api/mock/${id}/result`),
  mockPdf: (id: number) => call<{ ok: true; fileName: string }>(`/api/mock/${id}/pdf`, { method: "POST" }),
  mockRating: (id: number) => call<MockRatingDto>(`/api/mock/${id}/rating`),
  mockResults: () => call<{ results: MockResultBrief[] }>("/api/mock/results"),
  adminMockResults: (id: number) => call<AdminMockResultsDto>(`/api/admin/mock/${id}/results`),
  computeMockResults: (id: number) => call<AdminMockResultsDto>(`/api/admin/mock/${id}/results`, { method: "POST" }),
  publishMockResults: (id: number) => call<AdminMockResultsDto>(`/api/admin/mock/${id}/publish`, { method: "POST" }),
  notifyMockResults: (id: number) => call<AdminMockResultsDto & { sent: { ok: number; skipped: number } }>(`/api/admin/mock/${id}/notify`, { method: "POST" }),
  revokeMockKey: (keyId: number) => call<AdminMockDto>(`/api/admin/mock/keys/${keyId}`, { method: "DELETE" }),
  announcements: () => call<{ items: AnnouncementDto[] }>("/api/announcements"),
  announceClick: (id: number) => call<{ ok: true }>(`/api/announcements/${id}/click`, { method: "POST" }),
  adminBroadcasts: () => call<BroadcastList>("/api/admin/broadcasts"),
  broadcastMedia: () => call<{ media: (BroadcastMedia & { at: string }) | null }>("/api/admin/broadcasts/media"),
  createBroadcast: (b: Record<string, unknown>) => call<BroadcastList & { id: number }>("/api/admin/broadcasts", { method: "POST", body: JSON.stringify(b) }),
  updateBroadcast: (id: number, b: Record<string, unknown>) => call<BroadcastList>(`/api/admin/broadcasts/${id}`, { method: "PUT", body: JSON.stringify(b) }),
  deleteBroadcast: (id: number) => call<BroadcastList>(`/api/admin/broadcasts/${id}`, { method: "DELETE" }),
  broadcastAction: <R = AdminBroadcastDto>(id: number, action: "test" | "start" | "pump" | "cancel") => call<R>(`/api/admin/broadcasts/${id}`, { method: "POST", body: JSON.stringify({ action }) }),
  adminAnnouncements: () => call<{ items: AdminAnnouncementDto[] }>("/api/admin/announcements"),
  createAnnouncement: (body: Record<string, unknown>) => call<{ id: number; items: AdminAnnouncementDto[] }>("/api/admin/announcements", { method: "POST", body: JSON.stringify(body) }),
  updateAnnouncement: (id: number, body: Record<string, unknown>) => call<{ items: AdminAnnouncementDto[] }>(`/api/admin/announcements/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  deleteAnnouncement: (id: number) => call<{ items: AdminAnnouncementDto[] }>(`/api/admin/announcements/${id}`, { method: "DELETE" }),
  createGroup: (note: string, maxUses: number) => call<{ code: string; groups: AdminGroup[] }>("/api/admin/groups", { method: "POST", body: JSON.stringify({ note, maxUses }) }),
  updateGroup: (code: string, body: { note?: string; maxUses?: number; disabled?: boolean }) => call<{ groups: AdminGroup[] }>(`/api/admin/groups/${encodeURIComponent(code)}`, { method: "PATCH", body: JSON.stringify(body) }),
  groupTeacherLink: (code: string) => call<{ groups: AdminGroup[] }>(`/api/admin/groups/${encodeURIComponent(code)}/teacher`, { method: "POST" }),
  removeGroupTeacher: (code: string) => call<{ groups: AdminGroup[] }>(`/api/admin/groups/${encodeURIComponent(code)}/teacher`, { method: "DELETE" }),
  adminQuestions: (variant: string) => call<AdminQuestion[]>(`/api/admin/questions?variant=${encodeURIComponent(variant)}`),
  adminQuestion: (id: number) => call<AdminQuestion>(`/api/admin/questions/${id}`),
  adminSave: (id: number, body: unknown) => call<{ changed: boolean; regraded: { attempts: number; changed: number } | null; question: AdminQuestion }>(`/api/admin/questions/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  adminQueue: () => call<{ total: number; items: QueueItem[] }>("/api/admin/queue"),
  adminResolve: (variantId: string, label: string) => call<{ resolved: number }>("/api/admin/reports", { method: "POST", body: JSON.stringify({ variantId, label }) }),
  report: (variantId: string, label: string, reason: ReportReason, message: string) =>
    call<{ ok: true; id: number }>("/api/reports", { method: "POST", body: JSON.stringify({ variantId, label, reason, message }) }),
  practice: (topic?: string, count?: number) => call<PracticeDto>(`/api/practice${topic ? `?topic=${encodeURIComponent(topic)}${count ? `&count=${count}` : ""}` : ""}`),
  practiceSession: (topics: string[], count: number) => call<BlitsState>("/api/practice/session", { method: "POST", body: JSON.stringify({ topics, count }) }),
  check: (variantId: string, label: string, answers: Record<string, string>) =>
    call<CheckDto>("/api/practice/check", { method: "POST", body: JSON.stringify({ variantId, label, answers }) }),
};

/** Savol tarkibidagi baholanadigan birlik kalitlari (server bilan bir xil: units.ts). */
export function unitKeys(q: QuestionDto): string[] {
  if (q.type === "open") return q.payload.parts.map((p: any) => `${q.label}${p.label}`);
  if (q.type === "block_matching") return q.payload.questions.map((s: any) => String(s.no));
  return [q.label];
}
