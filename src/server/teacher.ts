import { and, desc, eq, gte, inArray, isNotNull, isNull, ne, sql } from "drizzle-orm";
import writeXlsxFile from "write-excel-file/node";
import { answers, assignments, attempts, exams, invites, practiceLog, users } from "@/db/schema";
import { GRADES, REGIONS } from "@/lib/profile";
import { TOPIC_IDS, topicLabel } from "@/lib/topics";
import { adminIds } from "./access";
import { ApiError, getResult, loadExamRows, unitIndex, type Db } from "./attempts";
import { variantNames } from "./variants";
import { history } from "./me";
import { tashkentDay } from "./daily";
import { TILLA, awardCapped } from "./tilla";

const dayOf = (col: unknown) => sql`to_char((${col} at time zone 'UTC') + interval '5 hours', 'YYYY-MM-DD')`;
import { unitsFromRows } from "./units";
import { asLang, tr, type Lang } from "@/lib/i18n";

/**
 * O'qituvchi paneli: o'z guruhlari (taklif kodlari, invites.teacher_id), o'quvchilar natijasi,
 * mavzular bo'yicha "issiqlik xaritasi", Excel eksport, uyga vazifa.
 * Ruxsat: o'qituvchi faqat o'ziga biriktirilgan guruhlarni ko'radi; admin — barchasini.
 */

async function me(db: Db, userId: number) {
  const [u] = await db.select({ tg: users.telegramId }).from(users).where(eq(users.id, userId));
  if (!u) throw new ApiError(404, "Foydalanuvchi topilmadi");
  return { tg: u.tg, admin: adminIds().has(u.tg) };
}

/** Ko'rish mumkin bo'lgan guruhlar. */
export async function myGroups(db: Db, userId: number) {
  const m = await me(db, userId);
  const rows = await db.select().from(invites).where(m.admin ? undefined : eq(invites.teacherId, m.tg)).orderBy(desc(invites.createdAt));
  if (!m.admin && !rows.length) throw new ApiError(403, "Sizga hali guruh biriktirilmagan");
  return { ...m, groups: rows };
}

async function requireGroup(db: Db, userId: number, code: string) {
  const { groups, tg } = await myGroups(db, userId);
  const g = groups.find((x) => x.code === code);
  if (!g) throw new ApiError(403, "Bu guruh sizga tegishli emas");
  return { group: g, teacherTg: tg };
}

/** O'quvchi o'qituvchining guruhidami (natijani ko'rish uchun). */
async function requireStudent(db: Db, userId: number, studentId: number) {
  const [s] = await db.select({ code: users.inviteCode }).from(users).where(eq(users.id, studentId));
  if (!s?.code) throw new ApiError(403, "Bu o'quvchi sizning guruhingizda emas");
  await requireGroup(db, userId, s.code).catch(() => { throw new ApiError(403, "Bu o'quvchi sizning guruhingizda emas"); });
}

/** Guruh a'zolari + mavzular bo'yicha foiz (yakunlangan urinishlar, javobsiz = xato). */
async function groupData(db: Db, code: string) {
  const members = await db
    .select({ id: users.id, tg: users.telegramId, name: sql<string>`coalesce(${users.fullName}, ${users.firstName}, ${users.username}, ${users.telegramId}::text)`, username: users.username, school: users.school, region: users.region, grade: users.grade })
    .from(users)
    .where(and(eq(users.inviteCode, code), isNotNull(users.accessGrantedAt)));
  const ids = members.map((m) => m.id);
  const att = ids.length
    ? await db.select({ id: attempts.id, userId: attempts.userId, examId: attempts.examId, score: sql<number>`${attempts.scaledScore}::float`, level: attempts.level, at: attempts.submittedAt })
        .from(attempts).where(and(inArray(attempts.userId, ids), ne(attempts.status, "in_progress"))).orderBy(desc(attempts.submittedAt))
    : [];
  const ans = att.length ? await db.select({ attemptId: answers.attemptId, key: answers.unitKey, ok: answers.isCorrect }).from(answers).where(inArray(answers.attemptId, att.map((a) => a.id))) : [];
  const okSet = new Set(ans.filter((a) => a.ok).map((a) => `${a.attemptId}:${a.key}`));
  const examUnits = new Map<number, Array<{ key: string; topic: string | null }>>();
  for (const examId of new Set(att.map((a) => a.examId))) {
    const rows = await loadExamRows(db, examId);
    const idx = unitIndex(rows);
    examUnits.set(examId, unitsFromRows(rows).map((u) => ({ key: u.key, topic: idx.get(u.key)?.topic ?? null })));
  }
  const lastActive = ids.length
    ? new Map((await db.select({ u: practiceLog.userId, at: sql<Date>`max(${practiceLog.at})` }).from(practiceLog).where(inArray(practiceLog.userId, ids)).groupBy(practiceLog.userId)).map((r) => [r.u, new Date(r.at)]))
    : new Map<number, Date>();

  const rows = members.map((m) => {
    const mine = att.filter((a) => a.userId === m.id);
    const topics: Record<string, { ok: number; total: number }> = {};
    for (const a of mine) for (const u of examUnits.get(a.examId) ?? []) {
      const t = u.topic ?? "other";
      topics[t] ??= { ok: 0, total: 0 };
      topics[t].total++;
      if (okSet.has(`${a.id}:${u.key}`)) topics[t].ok++;
    }
    const last = [mine[0]?.at, lastActive.get(m.id)].filter(Boolean).sort((x, y) => +y! - +x!)[0] ?? null;
    return {
      userId: m.id, name: m.name, username: m.username, school: m.school, region: m.region, grade: m.grade,
      attempts: mine.length,
      best: mine.length ? Math.max(...mine.map((a) => a.score)) : null,
      last: mine[0] ? { score: mine[0].score, level: mine[0].level, at: mine[0].at } : null,
      lastActive: last,
      topics: Object.fromEntries(Object.entries(topics).map(([t, v]) => [t, Math.round((v.ok / v.total) * 100)])),
    };
  });
  rows.sort((a, b) => (b.best ?? -1) - (a.best ?? -1));
  const topicIds = (TOPIC_IDS as readonly string[]).filter((t) => rows.some((r) => t in r.topics));
  return { members: rows, topics: topicIds.map((id) => ({ id, label: topicLabel(id) })) };
}

/**
 * Panel ro'yxati: faqat o'ziga biriktirilgan faol guruhlar — admin uchun ham (admin barcha guruhlarni
 * "Guruhlar" sahifasida boshqaradi va natijasini o'sha yerdan ochadi; teacherGroup admin uchun hammasiga ruxsat beradi).
 * Admin o'qituvchi bo'lmasa — bo'sh ro'yxat (menyuda panel ko'rinmaydi).
 */
export async function teacherOverview(db: Db, userId: number) {
  const { tg, admin } = await me(db, userId);
  const groups = await db.select().from(invites).where(and(eq(invites.teacherId, tg), eq(invites.disabled, false))).orderBy(desc(invites.createdAt));
  if (!admin && !groups.length) throw new ApiError(403, "Sizga hali guruh biriktirilmagan");
  const out = [];
  for (const g of groups) {
    const d = await groupData(db, g.code);
    const done = d.members.filter((m) => m.attempts);
    out.push({
      code: g.code, note: g.note, size: d.members.length, active: done.length,
      avgBest: done.length ? Math.round((done.reduce((s, m) => s + (m.best ?? 0), 0) / done.length) * 10) / 10 : null,
    });
  }
  return { admin, groups: out };
}

export async function teacherGroup(db: Db, userId: number, code: string) {
  const { group } = await requireGroup(db, userId, code);
  const d = await groupData(db, code);
  return { code: group.code, note: group.note, ...d, assignments: await assignmentProgress(db, code) };
}

export async function teacherStudent(db: Db, userId: number, studentId: number) {
  await requireStudent(db, userId, studentId);
  const [s] = await db.select().from(users).where(eq(users.id, studentId));
  return { userId: s.id, name: s.fullName ?? s.firstName ?? s.username ?? String(s.telegramId), school: s.school, history: await history(db, studentId) };
}

export async function teacherResult(db: Db, userId: number, attemptId: number) {
  const [a] = await db.select({ u: attempts.userId }).from(attempts).where(eq(attempts.id, attemptId));
  if (!a) throw new ApiError(404, "Urinish topilmadi");
  await requireStudent(db, userId, a.u);
  return getResult(db, a.u, attemptId);
}

/** Guruh natijalari Excel (.xlsx) fayli. */
export async function groupXlsx(db: Db, userId: number, code: string) {
  const g = await teacherGroup(db, userId, code);
  const head = (v: string) => ({ value: v, fontWeight: "bold" as const });
  const header = [head("№"), head("Ism"), head("Maktab"), head("Viloyat"), head("Kim"), head("Urinishlar"), head("Eng yaxshi"), head("Oxirgi"), head("Daraja"),
    ...g.topics.map((t) => head(`${t.label}, %`))];
  const rows = g.members.map((m, i) => [
    { value: i + 1 }, { value: m.name }, { value: m.school ?? "" },
    { value: m.region ? (REGIONS as Record<string, string>)[m.region] ?? m.region : "" },
    { value: m.grade ? (GRADES as Record<string, string>)[m.grade] ?? m.grade : "" },
    { value: m.attempts }, { value: m.best ?? undefined }, { value: m.last?.score ?? undefined }, { value: m.last?.level ?? "" },
    ...g.topics.map((t) => ({ value: m.topics[t.id] ?? undefined })),
  ]);
  const note = [[{ value: "Natijalar taxminiy (rasmiy Rasch hisobi emas). DARAJA mock imtihoni." }]];
  const buffer = await writeXlsxFile([header, ...rows, [], ...note] as any, { columns: [{ width: 5 }, { width: 28 }, { width: 22 }, { width: 16 }, { width: 14 }] } as any).toBuffer();
  const safe = (g.note ?? code).replace(/[^\p{L}\p{N}-]+/gu, "_").slice(0, 40);
  return { buffer: buffer as Buffer, fileName: `DARAJA_${safe}_${tashkentDay(new Date())}.xlsx` };
}

// ---------------- Uyga vazifa ----------------

export async function createAssignment(db: Db, userId: number, input: any, now = new Date()) {
  const code = String(input?.code ?? "");
  const { teacherTg } = await requireGroup(db, userId, code);
  const kind = input?.kind === "topic" ? "topic" : input?.kind === "variant" ? "variant" : null;
  if (!kind) throw new ApiError(400, "Vazifa turini tanlang");
  let variantId: string | null = null, topic: string | null = null, target = 1;
  if (kind === "variant") {
    variantId = String(input?.variantId ?? "");
    const [e] = await db.select({ id: exams.id }).from(exams).where(and(eq(exams.variantId, variantId), ne(exams.status, "draft")));
    if (!e) throw new ApiError(400, "Variant topilmadi");
  } else {
    topic = String(input?.topic ?? "");
    if (!(TOPIC_IDS as readonly string[]).includes(topic)) throw new ApiError(400, "Mavzuni tanlang");
    target = Math.round(Number(input?.target ?? 10));
    if (!(target >= 3 && target <= 50)) throw new ApiError(400, "Savollar soni 3–50");
  }
  const due = String(input?.dueDay ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(due) || due < tashkentDay(now)) throw new ApiError(400, "Muddat bugundan oldin bo'lmasin");
  const note = typeof input?.note === "string" ? input.note.trim().slice(0, 300) || null : null;
  const [a] = await db.insert(assignments).values({ inviteCode: code, teacherTelegramId: teacherTg, kind, variantId, topic, target, note, dueDay: due, createdAt: now }).returning();
  return a;
}

export function assignmentTitle(a: { kind: string; variantId: string | null; topic: string | null; target: number }, vn: (id: string | null) => string = (id) => id?.toUpperCase() ?? "") {
  return a.kind === "variant" ? `${vn(a.variantId)}ni to'liq yechish` : `${topicLabel(a.topic)}: ${a.target} ta mashq savoli`;
}

/** Vazifa bo'yicha har bir a'zoning bajarilishi (avtomatik: variant — yakunlangan urinish; mavzu — mashqdagi turli savollar soni). */
async function progressFor(db: Db, a: typeof assignments.$inferSelect, memberIds: number[]) {
  const res = new Map<number, { done: boolean; progress: number }>();
  if (!memberIds.length) return res;
  if (a.kind === "variant") {
    const rows = await db.select({ u: attempts.userId }).from(attempts).innerJoin(exams, eq(exams.id, attempts.examId))
      .where(and(inArray(attempts.userId, memberIds), eq(exams.variantId, a.variantId!), ne(attempts.status, "in_progress"), gte(attempts.submittedAt, a.createdAt)));
    const done = new Set(rows.map((r) => r.u));
    for (const id of memberIds) res.set(id, { done: done.has(id), progress: done.has(id) ? 1 : 0 });
  } else {
    const rows = await db.select({ u: practiceLog.userId, n: sql<number>`count(distinct ${practiceLog.variantId} || ':' || ${practiceLog.label})::int` })
      .from(practiceLog).where(and(inArray(practiceLog.userId, memberIds), eq(practiceLog.topic, a.topic!), gte(practiceLog.at, a.createdAt))).groupBy(practiceLog.userId);
    const n = new Map(rows.map((r) => [r.u, r.n]));
    for (const id of memberIds) { const p = Math.min(a.target, n.get(id) ?? 0); res.set(id, { done: p >= a.target, progress: p }); }
  }
  return res;
}

async function memberIds(db: Db, code: string) {
  return (await db.select({ id: users.id }).from(users).where(and(eq(users.inviteCode, code), isNotNull(users.accessGrantedAt)))).map((r) => r.id);
}

export async function assignmentProgress(db: Db, code: string) {
  const vn = await variantNames(db);
  const list = await db.select().from(assignments).where(eq(assignments.inviteCode, code)).orderBy(desc(assignments.createdAt)).limit(20);
  const ids = await memberIds(db, code);
  const out = [];
  for (const a of list) {
    const p = await progressFor(db, a, ids);
    out.push({ id: a.id, title: assignmentTitle(a, vn), note: a.note, dueDay: a.dueDay, kind: a.kind, target: a.target, done: [...p.values()].filter((x) => x.done).length, total: ids.length, members: Object.fromEntries(p) });
  }
  return out;
}

/** O'quvchining vazifalari (o'z guruhidan, muddati o'tmagan yoki 3 kun ichida o'tgan). */
export async function myAssignments(db: Db, userId: number, now = new Date()) {
  const vn = await variantNames(db);
  const [u] = await db.select({ code: users.inviteCode }).from(users).where(eq(users.id, userId));
  if (!u?.code) return [];
  const since = new Date(Date.parse(tashkentDay(now) + "T00:00:00Z") - 3 * 86400_000).toISOString().slice(0, 10);
  const list = await db.select().from(assignments).where(and(eq(assignments.inviteCode, u.code), gte(assignments.dueDay, since))).orderBy(assignments.dueDay);
  const out = [];
  for (const a of list) {
    const p = (await progressFor(db, a, [userId])).get(userId)!;
    out.push({ id: a.id, title: assignmentTitle(a, vn), note: a.note, dueDay: a.dueDay, kind: a.kind, variantId: a.variantId, topic: a.topic, target: a.target, ...p, overdue: a.dueDay < tashkentDay(now) && !p.done });
  }
  return out;
}

/** Yangi vazifa haqida guruhga xabar matnlari. */
export async function assignmentMessages(db: Db, a: typeof assignments.$inferSelect) {
  const vn = await variantNames(db);
  const rows = await db.select({ tg: users.telegramId, lang: users.language }).from(users).where(and(eq(users.inviteCode, a.inviteCode), isNotNull(users.accessGrantedAt)));
  const text = (lang: Lang) => tr(lang, "📝 Yangi uyga vazifa: {t}\nMuddat: {d}", { t: tr(lang, assignmentTitle(a, vn)), d: a.dueDay.split("-").reverse().join(".") })
    + (a.note ? `\n${tr(lang, "Izoh")}: ${a.note}` : "") + "\n\n" + tr(lang, "Ilovada \"Vazifalar\" bo'limida ko'ring.");
  return rows.map((r) => ({ telegramId: r.tg, text: text(asLang(r.lang)) }));
}

/** Ertaga muddati tugaydigan, hali bajarmaganlarga eslatma (kunlik cron). Har vazifa uchun bir marta. */
export async function dueReminders(db: Db, now = new Date()) {
  const vn = await variantNames(db);
  const tomorrow = new Date(Date.parse(tashkentDay(now) + "T00:00:00Z") + 86400_000).toISOString().slice(0, 10);
  const list = await db.select().from(assignments).where(and(eq(assignments.dueDay, tomorrow), isNull(assignments.remindedAt)));
  const out: Array<{ telegramId: number; text: string }> = [];
  for (const a of list) {
    const ids = await memberIds(db, a.inviteCode);
    const p = await progressFor(db, a, ids);
    const todo = ids.filter((id) => !p.get(id)?.done);
    if (todo.length) {
      const tgs = await db.select({ tg: users.telegramId, lang: users.language }).from(users).where(inArray(users.id, todo));
      for (const t of tgs) out.push({ telegramId: t.tg, text: tr(asLang(t.lang), "⏰ Eslatma: ertaga uyga vazifa muddati tugaydi — {t}.", { t: tr(asLang(t.lang), assignmentTitle(a, vn)) }) });
    }
    await db.update(assignments).set({ remindedAt: now }).where(eq(assignments.id, a.id));
  }
  return out;
}

/** Mashq javobini jurnalga yozish. */
export async function logPractice(db: Db, userId: number, variantId: string, label: string, topic: string | null, correct: boolean, now = new Date()) {
  // Tilla: bir savol uchun kuniga bir marta (bir savolni qayta-qayta yechib to'plab bo'lmaydi)
  const already = correct && (await db.select({ id: practiceLog.id }).from(practiceLog)
    .where(and(eq(practiceLog.userId, userId), eq(practiceLog.variantId, variantId), eq(practiceLog.label, label), eq(practiceLog.correct, true),
      sql`${dayOf(practiceLog.at)} = ${tashkentDay(now)}`)).limit(1)).length > 0;
  await db.insert(practiceLog).values({ userId, variantId, label, topic, correct, at: now });
  if (correct && !already) await awardCapped(db, userId, "practice", TILLA.practice, TILLA.practiceCap, now);
}
