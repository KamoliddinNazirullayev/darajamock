import { and, desc, eq, inArray, isNotNull, ne, sql } from "drizzle-orm";
import { answers, attempts, exams, invites, reports, users } from "@/db/schema";
import { loadExamRows, unitIndex, type Db } from "./attempts";
import { unitsFromRows } from "./units";

const finished = ne(attempts.status, "in_progress");

/**
 * Admin statistikasi (/stats): ishtirok, o'rtacha ball, darajalar va eng qiyin birliklar.
 * Eng qiyin birlik: yakunlangan urinishlar ichida to'g'ri javob ulushi eng past (javobsiz = xato).
 * Juda past ulush ko'pincha kalitdagi xatoni bildiradi.
 */
export async function examStats(db: Db, variantId = "v07") {
  const [exam] = await db.select().from(exams).where(eq(exams.variantId, variantId));
  if (!exam) return null;

  const [u] = await db
    .select({
      total: sql<number>`count(*)::int`,
      withAccess: sql<number>`count(${users.accessGrantedAt})::int`,
      registered: sql<number>`count(${users.registeredAt})::int`,
    })
    .from(users);
  const [a] = await db
    .select({
      started: sql<number>`count(*)::int`,
      finished: sql<number>`count(*) filter (where ${attempts.status} <> 'in_progress')::int`,
      inProgress: sql<number>`count(*) filter (where ${attempts.status} = 'in_progress')::int`,
      people: sql<number>`count(distinct ${attempts.userId})::int`,
      avg: sql<number | null>`round(avg(${attempts.scaledScore}) filter (where ${attempts.status} <> 'in_progress'), 1)::float`,
      best: sql<number | null>`max(${attempts.scaledScore})::float`,
    })
    .from(attempts)
    .where(eq(attempts.examId, exam.id));
  const levels = await db
    .select({ level: attempts.level, n: sql<number>`count(*)::int` })
    .from(attempts)
    .where(and(eq(attempts.examId, exam.id), finished))
    .groupBy(attempts.level);

  const rows = await loadExamRows(db, exam.id);
  const index = unitIndex(rows);
  const units = unitsFromRows(rows);
  const correctByKey = await db
    .select({ key: answers.unitKey, n: sql<number>`count(*) filter (where ${answers.isCorrect})::int` })
    .from(answers)
    .innerJoin(attempts, eq(attempts.id, answers.attemptId))
    .where(and(eq(attempts.examId, exam.id), finished))
    .groupBy(answers.unitKey);
  const correct = new Map(correctByKey.map((r) => [r.key, r.n]));
  const hardest =
    a.finished > 0
      ? units
          .map((x) => ({ key: x.key, label: index.get(x.key)?.label ?? x.key, rate: (correct.get(x.key) ?? 0) / a.finished }))
          .sort((p, q) => p.rate - q.rate)
          .slice(0, 8)
      : [];

  const [{ openReports }] = await db
    .select({ openReports: sql<number>`count(*)::int` })
    .from(reports)
    .where(eq(reports.resolved, false));

  return { variantId, users: u, attempts: a, levels, hardest, openReports };
}

export function statsText(s: NonNullable<Awaited<ReturnType<typeof examStats>>>) {
  const order = ["A+", "A", "B+", "B", "C+", "C", "—"];
  const lv = [...s.levels].sort((x, y) => order.indexOf(x.level ?? "—") - order.indexOf(y.level ?? "—"))
    .map((l) => `${l.level ?? "—"}: ${l.n}`).join(" · ") || "—";
  const hard = s.hardest.length
    ? s.hardest.map((h) => `${h.key}${h.label !== h.key ? ` (${h.label})` : ""} — ${Math.round(h.rate * 100)}%`).join("\n")
    : "Hali yakunlangan urinish yo'q";
  return [
    `📊 Statistika (${s.variantId.toUpperCase()})`,
    "",
    `Foydalanuvchilar: ${s.users.total} (kirish bor: ${s.users.withAccess}, profil to'ldirgan: ${s.users.registered})`,
    `Imtihon boshlaganlar: ${s.attempts.people} kishi`,
    `Urinishlar: ${s.attempts.started} (yakunlangan ${s.attempts.finished}, davom etmoqda ${s.attempts.inProgress})`,
    `O'rtacha ball: ${s.attempts.avg ?? "—"} / 75 · eng yuqori: ${s.attempts.best ?? "—"}`,
    `Darajalar: ${lv}`,
    "",
    "Eng qiyin savollar (to'g'ri javob ulushi):",
    hard,
    "",
    `Ochiq xato xabarlari: ${s.openReports}${s.openReports ? " → /reports" : ""}`,
    "Natija taxminiy (rasmiy Rasch emas).",
  ].join("\n");
}

/** O'qituvchi guruhlari: o'qituvchiga biriktirilgan taklif kodlari bo'yicha o'quvchilar va eng yaxshi natijalari. */
export async function teacherGroups(db: Db, teacherTelegramId: number) {
  const codes = await db.select().from(invites).where(eq(invites.teacherId, teacherTelegramId)).orderBy(desc(invites.createdAt));
  if (!codes.length) return [];
  const members = await db
    .select({
      code: users.inviteCode,
      userId: users.id,
      name: sql<string>`coalesce(${users.fullName}, ${users.firstName}, ${users.username}, ${users.telegramId}::text)`,
      username: users.username,
      school: users.school,
      best: sql<number | null>`max(${attempts.scaledScore}) filter (where ${attempts.status} <> 'in_progress')::float`,
      tries: sql<number>`count(${attempts.id}) filter (where ${attempts.status} <> 'in_progress')::int`,
    })
    .from(users)
    .leftJoin(attempts, eq(attempts.userId, users.id))
    .where(and(inArray(users.inviteCode, codes.map((c) => c.code)), isNotNull(users.accessGrantedAt)))
    .groupBy(users.id);
  return codes.map((c) => ({
    code: c.code,
    note: c.note,
    members: members
      .filter((m) => m.code === c.code)
      .sort((x, y) => (y.best ?? -1) - (x.best ?? -1)),
  }));
}

export function groupsText(groups: Awaited<ReturnType<typeof teacherGroups>>) {
  if (!groups.length) return "Sizga hali guruh biriktirilmagan. Administrator /teacher buyrug'i bilan biriktiradi.";
  return groups
    .map((g) => {
      const done = g.members.filter((m) => m.tries > 0);
      const avg = done.length ? Math.round((done.reduce((s, m) => s + (m.best ?? 0), 0) / done.length) * 10) / 10 : null;
      const lines = g.members.length
        ? g.members.map((m, i) => `${i + 1}. ${m.name}${m.username ? ` (@${m.username})` : ""}${m.school ? `, ${m.school}` : ""} — ${m.tries ? `${m.best} ball, ${m.tries} urinish` : "hali topshirmagan"}`)
        : ["Hali hech kim qo'shilmagan"];
      return [`👥 ${g.note ?? g.code} (${g.code})`, `A'zolar: ${g.members.length} · topshirgan: ${done.length}${avg !== null ? ` · o'rtacha eng yaxshi ball: ${avg}` : ""}`, ...lines].join("\n");
    })
    .join("\n\n");
}

/** Barcha variantlar bo'yicha qisqa jadval (/stats argumentsiz). */
export async function overviewText(db: Db) {
  const [u] = await db
    .select({ total: sql<number>`count(*)::int`, withAccess: sql<number>`count(${users.accessGrantedAt})::int`, registered: sql<number>`count(${users.registeredAt})::int` })
    .from(users);
  const rows = await db
    .select({
      variantId: exams.variantId,
      finished: sql<number>`count(${attempts.id}) filter (where ${attempts.status} <> 'in_progress')::int`,
      open: sql<number>`count(${attempts.id}) filter (where ${attempts.status} = 'in_progress')::int`,
      avg: sql<number | null>`round(avg(${attempts.scaledScore}) filter (where ${attempts.status} <> 'in_progress'), 1)::float`,
    })
    .from(exams)
    .leftJoin(attempts, eq(attempts.examId, exams.id))
    .where(ne(exams.status, "draft"))
    .groupBy(exams.variantId);
  const num = (v: string) => Number(v.replace(/\D/g, "")) || 0;
  const [{ openReports }] = await db.select({ openReports: sql<number>`count(*)::int` }).from(reports).where(eq(reports.resolved, false));
  const lines = rows
    .sort((a, b) => num(a.variantId) - num(b.variantId))
    .map((r) => `${r.variantId.toUpperCase()}: yakunlangan ${r.finished}${r.open ? `, davom etmoqda ${r.open}` : ""}${r.avg !== null ? ` · o'rtacha ${r.avg}` : ""}`);
  return [
    "📊 Umumiy statistika",
    "",
    `Foydalanuvchilar: ${u.total} (kirish bor: ${u.withAccess}, profil to'ldirgan: ${u.registered})`,
    "",
    ...lines,
    "",
    `Ochiq xato xabarlari: ${openReports}${openReports ? " → /reports" : ""}`,
    "Batafsil (eng qiyin savollar bilan): /stats v08",
    "Natija taxminiy (rasmiy Rasch emas).",
  ].join("\n");
}
