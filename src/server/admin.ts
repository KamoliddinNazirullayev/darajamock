import { and, asc, desc, eq, inArray, ne, sql } from "drizzle-orm";
import { answers, attempts, exams, invites, questionEdits, questions, reports, users } from "@/db/schema";
import { gradeUnits, type AnswerMap } from "@/lib/scoring";
import { TOPIC_IDS } from "@/lib/topics";
import { adminIds } from "./access";
import { ApiError, loadExamRows, unitIndex, type Db } from "./attempts";
import { variantNames } from "./variants";
import { unitsFromRows } from "./units";
import { REPORT_REASONS, type ReportReason } from "./reports";
import { asLang, tr } from "@/lib/i18n";

/**
 * Kontent paneli: savollarni tahrirlash (kalit bilan), tekshiruv navbati, qayta hisoblash.
 * Ruxsat: ADMIN_TELEGRAM_IDS dagi adminlar va kamida bitta guruhga biriktirilgan o'qituvchilar.
 * Kalit faqat shu panel endpoint'larida qaytadi (o'quvchi endpoint'lariga hech qachon).
 */
export type EditorRole = "admin" | "teacher";

export async function editorRole(db: Db, userId: number): Promise<EditorRole | null> {
  const [u] = await db.select({ tg: users.telegramId }).from(users).where(eq(users.id, userId));
  if (!u) return null;
  if (adminIds().has(u.tg)) return "admin";
  const [t] = await db.select({ code: invites.code }).from(invites).where(eq(invites.teacherId, u.tg)).limit(1);
  return t ? "teacher" : null;
}

export async function requireEditor(db: Db, userId: number) {
  const role = await editorRole(db, userId);
  if (!role) throw new ApiError(403, "Bu bo'lim faqat admin va o'qituvchilar uchun");
  const [u] = await db.select({ tg: users.telegramId }).from(users).where(eq(users.id, userId));
  return { role, telegramId: u.tg };
}

const num = (v: string) => Number(v.replace(/\D/g, "")) || 0;

/** Panel: variantlar ro'yxati, tekshirilgan/belgilangan soni bilan. */
export async function adminExams(db: Db) {
  const rows = await db
    .select({
      variantId: exams.variantId,
      source: exams.source,
      total: sql<number>`count(${questions.id})::int`,
      verified: sql<number>`count(*) filter (where ${questions.verified})::int`,
      flagged: sql<number>`count(*) filter (where jsonb_array_length(${questions.flags}) > 0)::int`,
    })
    .from(exams)
    .leftJoin(questions, eq(questions.examId, exams.id))
    .groupBy(exams.id);
  return rows
    .map((r) => ({ variantId: r.variantId, label: ((r.source ?? {}) as any).label ?? r.variantId, total: r.total, verified: r.verified, flagged: r.flagged }))
    .sort((a, b) => num(a.variantId) - num(b.variantId));
}

/** Panel: variant savollari to'liq (kalit bilan). */
export async function adminQuestions(db: Db, variantId: string) {
  const [exam] = await db.select().from(exams).where(eq(exams.variantId, variantId));
  if (!exam) throw new ApiError(404, "Variant topilmadi");
  const rows = await loadExamRows(db, exam.id);
  return rows.map(toAdminDto(variantId));
}

const toAdminDto = (variantId: string) => (r: typeof questions.$inferSelect) => ({
  id: r.id,
  variantId,
  position: r.position,
  label: r.label,
  type: r.type,
  payload: r.payload,
  answerKey: r.answerKey,
  flags: r.flags as string[],
  verified: r.verified,
  explanation: r.explanation,
  editedAt: r.editedAt,
});

export async function adminQuestion(db: Db, id: number) {
  const [r] = await db.select().from(questions).where(eq(questions.id, id));
  if (!r) throw new ApiError(404, "Savol topilmadi");
  const [exam] = await db.select({ v: exams.variantId }).from(exams).where(eq(exams.id, r.examId));
  const history = await db.select().from(questionEdits).where(eq(questionEdits.questionId, id)).orderBy(desc(questionEdits.createdAt)).limit(20);
  return { ...toAdminDto(exam.v)(r), history: history.map((h) => ({ at: h.createdAt, by: h.editorTelegramId, keyChanged: h.keyChanged })) };
}

const str = (v: unknown, max = 4000) => (typeof v === "string" ? v.trim().slice(0, max) : null);
const L4 = ["A", "B", "C", "D"];

/**
 * Tahrirni tekshirib, payload/kalitni qayta yig'adi. Tuzilishni (savol turi, qismlar soni, variant harflari)
 * o'zgartirib bo'lmaydi — faqat matn, kalit, ball, mavzu, izoh, belgilar.
 */
export function applyEdit(row: { type: string; payload: any; answerKey: any }, input: any) {
  const p = structuredClone(row.payload);
  const k = structuredClone(row.answerKey);
  const errs: string[] = [];
  const stem = str(input.stem);
  if (stem !== null) { if (!stem) errs.push("Savol matni bo'sh bo'lmasin"); else p.stem = stem; }
  if (input.topic !== undefined) {
    if (input.topic !== null && !(TOPIC_IDS as readonly string[]).includes(input.topic)) errs.push("Noma'lum mavzu");
    else p.topic = input.topic;
  }
  const pts = (v: unknown) => (typeof v === "number" && v > 0 && v <= 10 ? Math.round(v * 10) / 10 : null);

  if (row.type === "open") {
    if (Array.isArray(input.parts)) {
      if (input.parts.length !== p.parts.length) errs.push("Qismlar soni o'zgarmaydi");
      input.parts.forEach((ip: any, i: number) => {
        const pp = p.parts[i]; const kp = k.parts.find((x: any) => x.label === pp?.label);
        if (!pp || !kp) return;
        const prompt = str(ip.prompt); if (prompt) pp.prompt = prompt;
        const pt = pts(ip.points); if (ip.points !== undefined) { if (pt === null) errs.push(`${pp.label}) ball noto'g'ri`); else pp.points = pt; }
        if (ip.accepted !== undefined) {
          const acc = (Array.isArray(ip.accepted) ? ip.accepted : []).map((a: unknown) => str(a, 200)).filter(Boolean) as string[];
          if (!acc.length) errs.push(`${pp.label}) kamida bitta to'g'ri javob kerak`);
          else if (pp.kind !== "text" && acc.some((a) => !/\d/.test(a))) errs.push(`${pp.label}) yil/son javobida raqam bo'lishi kerak`);
          else kp.accepted = [...new Set(acc)];
        }
      });
    }
  } else if (row.type === "block_matching") {
    const letters = Object.keys(p.shared_options);
    if (input.sharedOptions && typeof input.sharedOptions === "object") {
      for (const l of letters) { const t = str(input.sharedOptions[l], 500); if (t) p.shared_options[l].text = t; }
    }
    if (Array.isArray(input.subs)) {
      input.subs.forEach((is: any, i: number) => {
        const sp = p.questions[i]; if (!sp) return;
        const st = str(is.stem, 500); if (st) sp.stem = st;
        const pt = pts(is.points); if (is.points !== undefined) { if (pt === null) errs.push(`${sp.no}: ball noto'g'ri`); else sp.points = pt; }
        if (is.correct !== undefined) { if (!letters.includes(is.correct)) errs.push(`${sp.no}: javob ${letters.join("/")} dan biri`); else k.correct[String(sp.no)] = is.correct; }
      });
    }
  } else {
    if (input.options && typeof input.options === "object") {
      for (const l of L4) { const t = str(input.options[l], 1000); if (t !== null) { if (!t) errs.push(`${l} varianti bo'sh`); else p.options[l] = t; } }
    }
    if (input.correct !== undefined) { if (!L4.includes(input.correct)) errs.push("To'g'ri javob A–D dan biri"); else k.correct = input.correct; }
    if (input.points !== undefined) { const pt = pts(input.points); if (pt === null) errs.push("Ball noto'g'ri"); else p.points = pt; }
  }
  if (errs.length) throw new ApiError(400, errs.join("; "));
  // tekshiruv: birliklar tiklanadi
  unitsFromRows([{ label: "x", type: row.type, payload: p, answerKey: k }]);
  return { payload: p, answerKey: k };
}

/** Savolni saqlaydi, tarixga yozadi; kalit yoki ball o'zgarsa — variant qayta hisoblanadi. */
export async function saveQuestion(db: Db, editor: { telegramId: number }, id: number, input: any, now = new Date()) {
  const [r] = await db.select().from(questions).where(eq(questions.id, id));
  if (!r) throw new ApiError(404, "Savol topilmadi");
  const { payload, answerKey } = applyEdit(r, input ?? {});
  const explanation = input?.explanation === undefined ? r.explanation : str(input.explanation, 3000) || null;
  const verified = typeof input?.verified === "boolean" ? input.verified : r.verified;
  const flags = Array.isArray(input?.flags) ? (input.flags as unknown[]).map((f) => str(f, 500)).filter(Boolean) as string[] : (r.flags as string[]);
  const before = { payload: r.payload, answerKey: r.answerKey, explanation: r.explanation, verified: r.verified, flags: r.flags };
  const after = { payload, answerKey, explanation, verified, flags };
  if (JSON.stringify(before) === JSON.stringify(after)) return { changed: false, regraded: null };

  const scoreChanged =
    JSON.stringify(r.answerKey) !== JSON.stringify(answerKey) ||
    JSON.stringify(pointsOf(r.payload)) !== JSON.stringify(pointsOf(payload));
  await db.transaction(async (tx) => {
    await tx.update(questions).set({ payload, answerKey, explanation, verified, flags, editedAt: now, editedBy: editor.telegramId }).where(eq(questions.id, id));
    await tx.insert(questionEdits).values({ questionId: id, editorTelegramId: editor.telegramId, before, after, keyChanged: scoreChanged, createdAt: now });
  });
  const regraded = scoreChanged ? await regradeExam(db, r.examId) : null;
  return { changed: true, regraded };
}

const pointsOf = (p: any) => [p.points ?? null, ...(p.parts ?? []).map((x: any) => x.points), ...(p.questions ?? []).map((x: any) => x.points)];

/**
 * Variantning barcha yakunlangan urinishlarini joriy kalit bo'yicha qayta baholaydi.
 * Idempotent: o'zgarmagan urinishlarga tegmaydi. O'zgargan urinishlar ro'yxatini qaytaradi.
 */
export async function regradeExam(db: Db, examId: number) {
  const rows = await loadExamRows(db, examId);
  const units = unitsFromRows(rows);
  const finished = await db.select().from(attempts).where(and(eq(attempts.examId, examId), ne(attempts.status, "in_progress")));
  const changed: Array<{ attemptId: number; userId: number; before: number; after: number; level: string }> = [];
  for (const a of finished) {
    const saved = await db.select().from(answers).where(eq(answers.attemptId, a.id));
    const map: AnswerMap = Object.fromEntries(saved.map((s) => [s.unitKey, s.value]));
    const g = gradeUnits(units, map);
    const byKey = new Map(saved.map((s) => [s.unitKey, s]));
    await db.transaction(async (tx) => {
      for (const u of g.units) {
        const s = byKey.get(u.key);
        if (!s) continue;
        if (s.isCorrect !== u.correct || Number(s.pointsAwarded) !== u.awarded) {
          await tx.update(answers).set({ isCorrect: u.correct, pointsAwarded: u.awarded.toFixed(2) }).where(eq(answers.id, s.id));
        }
      }
      if (Number(a.rawScore) !== g.raw || a.level !== g.level || Number(a.scaledScore) !== g.scaled) {
        await tx.update(attempts).set({ rawScore: g.raw.toFixed(2), scaledScore: g.scaled.toFixed(1), level: g.level }).where(eq(attempts.id, a.id));
      }
    });
    if (Number(a.scaledScore) !== g.scaled) changed.push({ attemptId: a.id, userId: a.userId, before: Number(a.scaledScore), after: g.scaled, level: g.level });
  }
  const maxRaw = units.reduce((s, u) => s + u.points, 0);
  await db.update(exams).set({ maxRaw: maxRaw.toFixed(2) }).where(eq(exams.id, examId));
  return { examId, attempts: finished.length, changed };
}

/** Qayta hisobdan so'ng har bir foydalanuvchiga bitta xabar matni (telegram id bilan). */
export async function regradeMessages(db: Db, variantId: string, changed: Array<{ userId: number; before: number; after: number; level: string }>) {
  if (!changed.length) return [];
  const ids = [...new Set(changed.map((c) => c.userId))];
  const us = await db.select({ id: users.id, tg: users.telegramId, lang: users.language }).from(users).where(inArray(users.id, ids));
  const tg = new Map(us.map((u) => [u.id, u.tg]));
  const langOf = new Map(us.map((u) => [u.id, asLang(u.lang)]));
  const vn = await variantNames(db);
  return ids.map((uid) => {
    const mine = changed.filter((c) => c.userId === uid);
    const lang = langOf.get(uid) ?? "uz";
    const lines = mine.map((c) => `${c.before} → ${tr(lang, "{n} ball", { n: c.after })} (${c.level})`).join("\n");
    return {
      telegramId: tg.get(uid)!,
      text: tr(lang, "🔄 {v} da savol kaliti tuzatildi, natijangiz qayta hisoblandi:", { v: tr(lang, vn(variantId)) }) + `\n${lines}\n\n` + tr(lang, "Taxminiy natija: rasmiy Rasch hisobi emas."),
    };
  });
}

/** Tekshiruv navbati: shubha belgilari, ochiq xato xabarlari va statistik shubhali savollar. */
export async function reviewQueue(db: Db, opts: { minAttempts?: number; maxRate?: number } = {}) {
  const minAttempts = opts.minAttempts ?? 5;
  const maxRate = opts.maxRate ?? 0.15;
  const all = await db.select({ q: questions, v: exams.variantId }).from(questions).innerJoin(exams, eq(exams.id, questions.examId)).orderBy(asc(exams.variantId), asc(questions.position));
  const open = await db
    .select({ id: reports.id, v: reports.variantId, label: reports.questionLabel, reason: reports.reason, message: reports.message, createdAt: reports.createdAt })
    .from(reports).where(eq(reports.resolved, false)).orderBy(desc(reports.createdAt));

  // statistik: birlik bo'yicha to'g'ri javob ulushi
  const stats = await db
    .select({
      examId: attempts.examId, key: answers.unitKey,
      ok: sql<number>`count(*) filter (where ${answers.isCorrect})::int`,
    })
    .from(answers).innerJoin(attempts, eq(attempts.id, answers.attemptId))
    .where(ne(attempts.status, "in_progress"))
    .groupBy(attempts.examId, answers.unitKey);
  const finishedBy = new Map(
    (await db.select({ examId: attempts.examId, n: sql<number>`count(*)::int` }).from(attempts).where(ne(attempts.status, "in_progress")).groupBy(attempts.examId)).map((r) => [r.examId, r.n]),
  );
  const okBy = new Map(stats.map((s) => [`${s.examId}:${s.key}`, s.ok]));

  const byExam = new Map<number, ReturnType<typeof unitIndex>>();
  const items: Array<{ id: number; variantId: string; label: string; verified: boolean; reasons: string[]; reports: number; score: number }> = [];
  for (const { q, v } of all) {
    const reasons: string[] = [];
    for (const f of (q.flags as string[]) ?? []) reasons.push(`⚑ ${f}`);
    const rs = open.filter((r) => r.v === v && r.label === q.label);
    for (const r of rs) reasons.push(`💬 #${r.id} ${REPORT_REASONS[r.reason as ReportReason] ?? r.reason}${r.message ? `: ${r.message}` : ""}`);
    const n = finishedBy.get(q.examId) ?? 0;
    if (n >= minAttempts) {
      if (!byExam.has(q.examId)) byExam.set(q.examId, unitIndex(await loadExamRows(db, q.examId)));
      const idx = byExam.get(q.examId)!;
      for (const [key, meta] of idx) {
        if (meta.label !== q.label) continue;
        const rate = (okBy.get(`${q.examId}:${key}`) ?? 0) / n;
        if (rate <= maxRate) reasons.push(`📉 ${key}: ${Math.round(rate * 100)}% to'g'ri (${n} urinish)`);
      }
    }
    if (!reasons.length || (q.verified && !rs.length)) continue;
    items.push({ id: q.id, variantId: v, label: q.label, verified: q.verified, reasons, reports: rs.length, score: rs.length * 3 + reasons.length });
  }
  items.sort((a, b) => b.score - a.score);
  return { total: items.length, items };
}

/** Panel: savolga tegishli ochiq xato xabarlarini hal qilingan deb belgilash. */
export async function resolveQuestionReports(db: Db, variantId: string, label: string, now = new Date()) {
  const rows = await db.update(reports).set({ resolved: true, resolvedAt: now })
    .where(and(eq(reports.variantId, variantId), eq(reports.questionLabel, label), eq(reports.resolved, false)))
    .returning({ id: reports.id });
  return { resolved: rows.length, ids: rows.map((r) => r.id) };
}
