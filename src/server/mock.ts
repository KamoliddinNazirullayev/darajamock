import { randomInt } from "node:crypto";
import { and, asc, desc, eq, gt, inArray, isNull, lt, or, sql } from "drizzle-orm";
import { REWARDS, award } from "./tilla";
import { exams, meta, mockAnswers, mockAttempts, mockKeys, mocks, users } from "@/db/schema";
import { normalizeMockKey, type AccessMode, type MockCardDto, type MockPhase } from "@/lib/mock";
import { parseLink } from "@/lib/announce";
import { adminIds } from "./access";
import { ApiError, GRACE_SEC, loadExamRows, validateValue, type Db } from "./attempts";
import { unitsFromRows } from "./units";
import { variantNames } from "./variants";
import { myMockResults } from "./mock-results";
import { tashkentDay } from "./daily";
import { getMeta, setMeta } from "./monitor";
import { asLang, tr } from "@/lib/i18n";

/**
 * Haftalik jonli mock (2-bosqich): ko'rinish (admin / sinov guruhi / hamma), kalitlar, ro'yxat, vaqt oynasi.
 * Vaqt faqat serverda: boshlash starts_at..ends_at oralig'ida, deadline = ends_at (hamma uchun bir xil).
 * Yakunda o'quvchi faqat "javoblar qabul qilindi" ni ko'radi; ball va kalit admin e'lon qilgach (`mock-results.ts`).
 */

// ---------------- ko'rinish ----------------
const ACCESS_KEY = "mock.access";
/** Admin sozlamani saqlaguncha: sinov guruhi — asoschi bergan ikki foydalanuvchi (2026-12-08). */
const DEFAULT_ACCESS: Access = { mode: "beta", ids: [5036218937, 8747048731] };
export type Access = { mode: AccessMode; ids: number[] };

export async function getAccess(db: Db): Promise<Access> {
  const [row] = await db.select({ value: meta.value }).from(meta).where(eq(meta.key, ACCESS_KEY));
  const v = (row?.value ?? DEFAULT_ACCESS) as Partial<Access>;
  const mode: AccessMode = v.mode === "beta" || v.mode === "all" ? v.mode : "admin";
  const ids = Array.isArray(v.ids) ? v.ids.filter((x): x is number => Number.isSafeInteger(x) && x > 0) : [];
  return { mode, ids };
}

export async function setAccess(db: Db, input: { mode?: unknown; ids?: unknown }) {
  const cur = await getAccess(db);
  const mode = input.mode === undefined ? cur.mode : input.mode;
  if (mode !== "admin" && mode !== "beta" && mode !== "all") throw new ApiError(400, "Ko'rinish rejimi noto'g'ri");
  let ids = cur.ids;
  if (input.ids !== undefined) {
    if (!Array.isArray(input.ids)) throw new ApiError(400, "Telegram ID noto'g'ri");
    ids = [...new Set(input.ids.map(Number))];
    if (ids.some((x) => !Number.isSafeInteger(x) || x <= 0)) throw new ApiError(400, "Telegram ID noto'g'ri");
    if (ids.length > 50) throw new ApiError(400, "Sinov guruhi juda katta");
  }
  const value = { mode, ids };
  await db.insert(meta).values({ key: ACCESS_KEY, value, updatedAt: new Date() })
    .onConflictDoUpdate({ target: meta.key, set: { value, updatedAt: new Date() } });
  return value as Access;
}

/** Foydalanuvchi yangi funksiyani ko'radimi: admin doim; "beta" — sinov guruhi; "all" — hamma. */
export async function canSeeMock(db: Db, telegramId: number, access?: Access) {
  if (adminIds().has(telegramId)) return true;
  const a = access ?? (await getAccess(db));
  return a.mode === "all" || (a.mode === "beta" && a.ids.includes(telegramId));
}

async function tgOf(db: Db, userId: number) {
  const [u] = await db.select({ tg: users.telegramId }).from(users).where(eq(users.id, userId));
  if (!u) throw new ApiError(404, "Foydalanuvchi topilmadi");
  return u.tg;
}

async function requireSee(db: Db, userId: number) {
  if (!(await canSeeMock(db, await tgOf(db, userId)))) throw new ApiError(404, "Mock topilmadi");
}

// ---------------- o'quvchi ----------------
type MockRow = typeof mocks.$inferSelect;

export function phaseOf(m: Pick<MockRow, "startsAt" | "endsAt" | "regClosesAt">, now: Date): MockPhase {
  if (now >= m.endsAt) return "ended";
  if (now >= m.startsAt) return "live";
  if (now >= m.regClosesAt) return "closed";
  return "open";
}

/**
 * Bosh sahifa kartasi: eng yaqin tugamagan mock; bo'lmasa — o'quvchi ro'yxatda bo'lgan, 3 kun ichida tugagan
 * yoki 7 kun ichida natijasi e'lon qilingan mock. Natijasi bor qatnashchiga ko'rinish rejimi o'zgarsa ham ko'rinadi.
 */
export async function currentMock(db: Db, userId: number, now = new Date()): Promise<MockCardDto | null> {
  const see = await canSeeMock(db, await tgOf(db, userId));
  let [m] = see ? await db.select().from(mocks).where(gt(mocks.endsAt, now)).orderBy(asc(mocks.startsAt)).limit(1) : [];
  if (!m) {
    const ended = new Date(now.getTime() - 3 * 86400_000), published = new Date(now.getTime() - 7 * 86400_000);
    [m] = await db.select({ m: mocks }).from(mocks)
      .innerJoin(mockKeys, and(eq(mockKeys.mockId, mocks.id), eq(mockKeys.userId, userId), eq(mockKeys.revoked, false)))
      .where(and(lt(mocks.endsAt, now), see ? or(gt(mocks.endsAt, ended), gt(mocks.publishedAt, published)) : gt(mocks.publishedAt, published)))
      .orderBy(desc(mocks.endsAt)).limit(1).then((r) => r.map((x) => x.m));
  }
  if (!m) return null;
  return cardDto(db, m, userId, now);
}

async function cardDto(db: Db, m: MockRow, userId: number, now: Date): Promise<MockCardDto> {
  const [key] = await db.select({ id: mockKeys.id }).from(mockKeys)
    .where(and(eq(mockKeys.mockId, m.id), eq(mockKeys.userId, userId), eq(mockKeys.revoked, false)));
  let [a] = await db.select().from(mockAttempts).where(and(eq(mockAttempts.mockId, m.id), eq(mockAttempts.userId, userId)));
  if (a && (await expireIfNeeded(db, a, now))) [a] = await db.select().from(mockAttempts).where(eq(mockAttempts.id, a.id));
  return {
    id: m.id, title: m.title, startsAt: m.startsAt.toISOString(), endsAt: m.endsAt.toISOString(), regClosesAt: m.regClosesAt.toISOString(),
    durationMin: Math.round((m.endsAt.getTime() - m.startsAt.getTime()) / 60000), price: m.price, contact: m.contact,
    phase: phaseOf(m, now), registered: !!key,
    attempt: a ? { id: a.id, status: a.status as "in_progress" | "submitted" | "expired" } : null,
    serverNow: now.toISOString(),
    ...(await resultsFor(db, m, userId, now)),
  };
}

async function resultsFor(db: Db, m: MockRow, userId: number, now: Date) {
  const mine = await myMockResults(db, userId);
  const since = now.getTime() - 14 * 86400_000;
  return {
    result: mine.find((r) => r.mockId === m.id) ?? null,
    lastResult: mine.find((r) => r.mockId !== m.id && +new Date(r.startsAt) > since) ?? null,
  };
}

/** Kalitni kiritish = ro'yxatdan o'tish. Kalit shu akkauntga bog'lanadi; mock tugaguncha kiritish mumkin. */
export async function redeemMockKey(db: Db, userId: number, raw: unknown, now = new Date()) {
  await requireSee(db, userId);
  const code = normalizeMockKey(raw);
  if (!code) throw new ApiError(400, "Kalit 8 ta belgidan iborat bo'lishi kerak");
  const [k] = await db.select({ k: mockKeys, m: mocks }).from(mockKeys).innerJoin(mocks, eq(mocks.id, mockKeys.mockId)).where(eq(mockKeys.code, code));
  if (!k || k.k.revoked) throw new ApiError(404, "Kalit topilmadi yoki bekor qilingan");
  if (now >= k.m.endsAt) throw new ApiError(409, "Bu mock allaqachon tugagan");
  if (k.k.userId === userId) return cardDto(db, k.m, userId, now);
  if (k.k.userId) throw new ApiError(409, "Bu kalit boshqa akkauntda ishlatilgan");
  const [mine] = await db.select({ id: mockKeys.id }).from(mockKeys)
    .where(and(eq(mockKeys.mockId, k.m.id), eq(mockKeys.userId, userId), eq(mockKeys.revoked, false)));
  if (mine) throw new ApiError(409, "Siz bu mockka allaqachon ro'yxatdan o'tgansiz");
  const done = await db.update(mockKeys).set({ userId, redeemedAt: now })
    .where(and(eq(mockKeys.id, k.k.id), isNull(mockKeys.userId), eq(mockKeys.revoked, false))).returning({ id: mockKeys.id });
  if (!done.length) throw new ApiError(409, "Bu kalit boshqa akkauntda ishlatilgan");
  return cardDto(db, k.m, userId, now);
}

async function loadMock(db: Db, mockId: number) {
  const [m] = await db.select().from(mocks).where(eq(mocks.id, mockId));
  if (!m) throw new ApiError(404, "Mock topilmadi");
  return m;
}

/** Testni boshlash/davom ettirish: faqat kalit egasi, faqat starts_at..ends_at oralig'ida. Deadline = ends_at. */
export async function startMock(db: Db, userId: number, mockId: number, now = new Date()) {
  await requireSee(db, userId);
  const m = await loadMock(db, mockId);
  const [key] = await db.select({ id: mockKeys.id }).from(mockKeys)
    .where(and(eq(mockKeys.mockId, m.id), eq(mockKeys.userId, userId), eq(mockKeys.revoked, false)));
  if (!key) throw new ApiError(403, "Avval kalitni kiriting");
  const [a] = await db.select().from(mockAttempts).where(and(eq(mockAttempts.mockId, m.id), eq(mockAttempts.userId, userId)));
  if (a) return { attemptId: a.id };
  if (now < m.startsAt) throw new ApiError(409, "Test hali boshlanmagan");
  if (now >= m.endsAt) throw new ApiError(409, "Test vaqti tugagan");
  const [created] = await db.insert(mockAttempts).values({ mockId: m.id, userId, startedAt: now, deadlineAt: m.endsAt })
    .onConflictDoNothing().returning({ id: mockAttempts.id });
  if (created) return { attemptId: created.id };
  const [again] = await db.select({ id: mockAttempts.id }).from(mockAttempts).where(and(eq(mockAttempts.mockId, m.id), eq(mockAttempts.userId, userId)));
  return { attemptId: again.id };
}

type AttemptRow = typeof mockAttempts.$inferSelect;

async function expireIfNeeded(db: Db, a: AttemptRow, now: Date) {
  if (a.status === "in_progress" && now.getTime() > a.deadlineAt.getTime() + GRACE_SEC * 1000) {
    const done = await db.update(mockAttempts).set({ status: "expired", submittedAt: a.deadlineAt })
      .where(and(eq(mockAttempts.id, a.id), eq(mockAttempts.status, "in_progress"))).returning({ id: mockAttempts.id });
    if (done.length) await award(db, a.userId, "mock", String(a.mockId), REWARDS.mock, now); // vaqt tugasa ham qatnashgan
    return true;
  }
  return false;
}

async function loadAttempt(db: Db, userId: number, attemptId: number, now: Date) {
  let [a] = await db.select().from(mockAttempts).where(eq(mockAttempts.id, attemptId));
  if (!a || a.userId !== userId) throw new ApiError(404, "Urinish topilmadi");
  if (await expireIfNeeded(db, a, now)) [a] = await db.select().from(mockAttempts).where(eq(mockAttempts.id, attemptId));
  const m = await loadMock(db, a.mockId);
  return { a, m };
}

/** Imtihon holati — oddiy imtihon bilan bir xil shaklda (klient bir xil ekranni ishlatadi), kalitsiz. */
export async function mockState(db: Db, userId: number, attemptId: number, now = new Date()) {
  const { a, m } = await loadAttempt(db, userId, attemptId, now);
  const [exam] = await db.select().from(exams).where(eq(exams.id, m.examId));
  const rows = await loadExamRows(db, m.examId);
  const saved = await db.select().from(mockAnswers).where(eq(mockAnswers.attemptId, a.id));
  return {
    attemptId: a.id,
    variantId: exam.variantId,
    variantName: m.title,
    status: a.status,
    title: m.title,
    durationMin: Math.round((m.endsAt.getTime() - m.startsAt.getTime()) / 60000),
    deadlineAt: a.deadlineAt,
    serverNow: now,
    secondsLeft: Math.max(0, Math.floor((a.deadlineAt.getTime() - now.getTime()) / 1000)),
    questions: a.status === "in_progress" ? rows.map((r) => ({ position: r.position, label: r.label, type: r.type, payload: r.payload })) : [],
    answers: Object.fromEntries(saved.map((s) => [s.unitKey, s.value])) as Record<string, string>,
    marked: (a.marked as string[]) ?? [],
  };
}

async function openAttempt(db: Db, userId: number, attemptId: number, now: Date) {
  const { a, m } = await loadAttempt(db, userId, attemptId, now);
  if (a.status !== "in_progress") throw new ApiError(409, "Vaqt tugadi");
  return { a, m };
}

export async function mockSaveAnswer(db: Db, userId: number, attemptId: number, unitKey: string, value: string, now = new Date()) {
  const { a, m } = await openAttempt(db, userId, attemptId, now);
  const unit = unitsFromRows(await loadExamRows(db, m.examId)).find((u) => u.key === unitKey);
  if (!unit) throw new ApiError(400, "Noma'lum topshiriq");
  const clean = validateValue(unit, value);
  if (clean === "") await db.delete(mockAnswers).where(and(eq(mockAnswers.attemptId, a.id), eq(mockAnswers.unitKey, unitKey)));
  else await db.insert(mockAnswers).values({ attemptId: a.id, unitKey, value: clean, updatedAt: now })
    .onConflictDoUpdate({ target: [mockAnswers.attemptId, mockAnswers.unitKey], set: { value: clean, updatedAt: now } });
  return { ok: true };
}

export async function mockSetMarked(db: Db, userId: number, attemptId: number, label: unknown, on: unknown, now = new Date()) {
  const { a, m } = await openAttempt(db, userId, attemptId, now);
  if (typeof label !== "string" || typeof on !== "boolean") throw new ApiError(400, "label va on kerak");
  const rows = await loadExamRows(db, m.examId);
  if (!rows.some((r) => r.label === label)) throw new ApiError(400, "Noma'lum topshiriq");
  const cur = new Set((a.marked as string[]) ?? []);
  if (on) cur.add(label); else cur.delete(label);
  const order = new Map(rows.map((r) => [r.label, r.position]));
  const marked = [...cur].sort((x, y) => (order.get(x) ?? 0) - (order.get(y) ?? 0));
  await db.update(mockAttempts).set({ marked }).where(eq(mockAttempts.id, a.id));
  return { marked };
}

/** Yakunlash: javoblar qabul qilinadi; ball va kalit natija e'lon qilinguncha ko'rsatilmaydi. */
export async function mockSubmit(db: Db, userId: number, attemptId: number, now = new Date()) {
  const { a, m } = await loadAttempt(db, userId, attemptId, now);
  if (a.status === "in_progress") {
    const done = await db.update(mockAttempts).set({ status: "submitted", submittedAt: now })
      .where(and(eq(mockAttempts.id, a.id), eq(mockAttempts.status, "in_progress"))).returning({ id: mockAttempts.id });
    if (done.length) await award(db, userId, "mock", String(m.id), REWARDS.mock, now); // 💎 qatnashish
  }
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(mockAnswers).where(eq(mockAnswers.attemptId, a.id));
  return { mockId: m.id, title: m.title, answered: n, endsAt: m.endsAt.toISOString() };
}

// ---------------- eslatma (kunlik cron, 09:00 Toshkent) ----------------
const hhmm = (d: Date) => d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Tashkent" });

/**
 * Mock kuni ertalab: kalitini kiritgan (ro'yxatdagi) o'quvchilarga eslatma. Har bir mock uchun bir marta (`meta`).
 * Cron kuniga 1 marta (Hobby) — shuning uchun aniq vaqtli eslatma emas, kun boshidagi xabar.
 */
export async function mockDayReminders(db: Db, now = new Date()) {
  const today = tashkentDay(now);
  const list = await db.select().from(mocks).where(gt(mocks.startsAt, now));
  const out: Array<{ telegramId: number; text: string }> = [];
  for (const m of list.filter((x) => tashkentDay(x.startsAt) === today)) {
    const key = `mock.reminded.${m.id}`;
    if ((await getMeta(db, key))?.value) continue;
    await setMeta(db, key, true, now);
    const regs = await db.select({ tg: users.telegramId, lang: users.language }).from(mockKeys)
      .innerJoin(users, eq(users.id, mockKeys.userId)).where(and(eq(mockKeys.mockId, m.id), eq(mockKeys.revoked, false)));
    for (const r of regs) {
      out.push({
        telegramId: r.tg,
        text: tr(asLang(r.lang), "🗓 Bugun {t} da «{title}» boshlanadi ({min} daqiqa). Siz ro'yxatdasiz — vaqti kelganda ilovaning bosh sahifasida «Testni boshlash» tugmasi chiqadi.\n\nKech kirsangiz ham test hamma uchun {end} da tugaydi. Omad!", {
          t: hhmm(m.startsAt), title: m.title, min: Math.round((m.endsAt.getTime() - m.startsAt.getTime()) / 60000), end: hhmm(m.endsAt),
        }),
      });
    }
  }
  return out;
}

// ---------------- admin ----------------
const KEY_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // 0/O, 1/I yo'q
const newCode = () => {
  const s = Array.from({ length: 8 }, () => KEY_ALPHABET[randomInt(KEY_ALPHABET.length)]).join("");
  return `${s.slice(0, 4)}-${s.slice(4)}`;
};

function cleanMockInput(input: Record<string, unknown>, partial: boolean) {
  const set: Partial<typeof mocks.$inferInsert> = {};
  const date = (v: unknown, label: string) => {
    const d = new Date(String(v));
    if (v === null || v === undefined || v === "" || Number.isNaN(d.getTime())) throw new ApiError(400, label);
    return d;
  };
  if (input.title !== undefined) {
    const t = typeof input.title === "string" ? input.title.trim().slice(0, 60) : "";
    if (!t) throw new ApiError(400, "Mock nomini yozing");
    set.title = t;
  }
  if (input.startsAt !== undefined || !partial) set.startsAt = date(input.startsAt, "Boshlanish vaqti noto'g'ri");
  if (input.durationMin !== undefined || !partial) {
    const n = Number(input.durationMin);
    if (!Number.isInteger(n) || n < 10 || n > 300) throw new ApiError(400, "Davomiylik 10–300 daqiqa bo'lishi kerak");
    (set as { durationMin?: number }).durationMin = n;
  }
  if (input.regCloseHours !== undefined || !partial) {
    const h = Number(input.regCloseHours);
    if (!Number.isFinite(h) || h < 0 || h > 72) throw new ApiError(400, "Ro'yxat yopilishi 0–72 soat oldin bo'lishi kerak");
    (set as { regCloseHours?: number }).regCloseHours = h;
  }
  if (input.price !== undefined) {
    const p = Number(input.price);
    if (!Number.isInteger(p) || p < 0 || p > 10_000_000) throw new ApiError(400, "Narx noto'g'ri");
    set.price = p;
  }
  if (input.contact !== undefined) {
    const c = typeof input.contact === "string" ? input.contact.trim() : "";
    if (parseLink(c)?.type !== "url") throw new ApiError(400, "Havola https:// bilan boshlanishi kerak");
    set.contact = c;
  }
  return set as Partial<typeof mocks.$inferInsert> & { durationMin?: number; regCloseHours?: number };
}

async function examIdOf(db: Db, variantId: unknown) {
  const [e] = typeof variantId === "string" ? await db.select({ id: exams.id }).from(exams).where(eq(exams.variantId, variantId)) : [];
  if (!e) throw new ApiError(400, "Variantni tanlang");
  return e.id;
}

export async function createMock(db: Db, input: Record<string, unknown>) {
  const { durationMin, regCloseHours, ...set } = cleanMockInput(input, false);
  const startsAt = set.startsAt!;
  const [m] = await db.insert(mocks).values({
    ...set, startsAt, examId: await examIdOf(db, input.variantId),
    endsAt: new Date(startsAt.getTime() + durationMin! * 60000),
    regClosesAt: new Date(startsAt.getTime() - regCloseHours! * 3600_000),
  }).returning({ id: mocks.id });
  return m.id;
}

export async function updateMock(db: Db, id: number, input: Record<string, unknown>) {
  const m = await loadMock(db, id);
  const { durationMin, regCloseHours, ...set } = cleanMockInput(input, true);
  const startsAt = set.startsAt ?? m.startsAt;
  const dur = durationMin ?? Math.round((m.endsAt.getTime() - m.startsAt.getTime()) / 60000);
  const hours = regCloseHours ?? (m.startsAt.getTime() - m.regClosesAt.getTime()) / 3600_000;
  const [started] = await db.select({ id: mockAttempts.id }).from(mockAttempts).where(eq(mockAttempts.mockId, id)).limit(1);
  if (input.variantId !== undefined) {
    const examId = await examIdOf(db, input.variantId);
    if (examId !== m.examId && started) throw new ApiError(409, "Test boshlangan — variantni o'zgartirib bo'lmaydi");
    set.examId = examId;
  }
  if (started && (startsAt.getTime() !== m.startsAt.getTime() || dur * 60000 !== m.endsAt.getTime() - m.startsAt.getTime()))
    throw new ApiError(409, "Test boshlangan — vaqtni o'zgartirib bo'lmaydi");
  await db.update(mocks).set({
    ...set, startsAt, endsAt: new Date(startsAt.getTime() + dur * 60000), regClosesAt: new Date(startsAt.getTime() - hours * 3600_000),
  }).where(eq(mocks.id, id));
}

export async function deleteMock(db: Db, id: number) {
  await loadMock(db, id);
  const [used] = await db.select({ id: mockKeys.id }).from(mockKeys).where(and(eq(mockKeys.mockId, id), sql`${mockKeys.userId} is not null`)).limit(1);
  if (used) throw new ApiError(409, "Kalit ishlatilgan — mockni o'chirib bo'lmaydi");
  await db.delete(mocks).where(eq(mocks.id, id));
}

export async function createKeys(db: Db, mockId: number, input: { count?: unknown; note?: unknown }) {
  await loadMock(db, mockId);
  const count = input.count === undefined ? 1 : Number(input.count);
  if (!Number.isInteger(count) || count < 1 || count > 50) throw new ApiError(400, "Kalitlar soni 1 dan 50 gacha");
  const note = typeof input.note === "string" ? input.note.trim().slice(0, 80) || null : null;
  const codes: string[] = [];
  while (codes.length < count) {
    const [r] = await db.insert(mockKeys).values({ mockId, code: newCode(), note }).onConflictDoNothing().returning({ code: mockKeys.code });
    if (r) codes.push(r.code);
  }
  return codes;
}

/** Kalitni bekor qilish. Test boshlangan bo'lsa — bekor qilib bo'lmaydi. */
export async function revokeKey(db: Db, keyId: number) {
  const [k] = await db.select().from(mockKeys).where(eq(mockKeys.id, keyId));
  if (!k) throw new ApiError(404, "Kalit topilmadi");
  if (k.userId) {
    const [a] = await db.select({ id: mockAttempts.id }).from(mockAttempts).where(and(eq(mockAttempts.mockId, k.mockId), eq(mockAttempts.userId, k.userId)));
    if (a) throw new ApiError(409, "O'quvchi testni boshlagan — kalitni bekor qilib bo'lmaydi");
  }
  await db.update(mockKeys).set({ revoked: true }).where(eq(mockKeys.id, keyId));
  return k.mockId;
}

const nameOf = (u: { first: string | null; last: string | null; username: string | null; tg: number }) =>
  [u.first, u.last].filter(Boolean).join(" ") || (u.username ? `@${u.username}` : String(u.tg));

export type AdminMockPayload = Awaited<ReturnType<typeof adminMockPayload>>;

export async function adminMockPayload(db: Db, now = new Date()) {
  const access = await getAccess(db);
  const testers = access.ids.length
    ? await db.select({ tg: users.telegramId, first: users.firstName, last: users.lastName, username: users.username }).from(users).where(inArray(users.telegramId, access.ids))
    : [];
  const byTg = new Map(testers.map((t) => [t.tg, nameOf({ ...t, tg: t.tg })]));
  const list = await db.select().from(mocks).orderBy(desc(mocks.startsAt));
  const allExams = await db.select({ id: exams.id, variantId: exams.variantId, status: exams.status }).from(exams);
  const vname = await variantNames(db);
  const examOf = new Map(allExams.map((e) => [e.id, e]));
  const ids = list.map((m) => m.id);
  const keys = ids.length
    ? await db.select({ k: mockKeys, first: users.firstName, last: users.lastName, username: users.username, tg: users.telegramId })
      .from(mockKeys).leftJoin(users, eq(users.id, mockKeys.userId)).where(inArray(mockKeys.mockId, ids)).orderBy(desc(mockKeys.createdAt), desc(mockKeys.id))
    : [];
  const atts = ids.length ? await db.select().from(mockAttempts).where(inArray(mockAttempts.mockId, ids)) : [];
  return {
    access: { mode: access.mode, testers: access.ids.map((tg) => ({ telegramId: tg, name: byTg.get(tg) ?? null })) },
    variants: allExams.map((e) => ({ variantId: e.variantId, name: vname(e.variantId), hidden: e.status === "draft" })).sort((a, b) => a.variantId.localeCompare(b.variantId, "en", { numeric: true })),
    mocks: list.map((m) => {
      const e = examOf.get(m.examId)!;
      const mk = keys.filter((k) => k.k.mockId === m.id);
      const ma = atts.filter((a) => a.mockId === m.id);
      const startedBy = new Set(ma.map((a) => a.userId));
      return {
        id: m.id, title: m.title, variantId: e.variantId, variantName: vname(e.variantId), variantHidden: e.status === "draft",
        startsAt: m.startsAt.toISOString(), endsAt: m.endsAt.toISOString(), regClosesAt: m.regClosesAt.toISOString(),
        durationMin: Math.round((m.endsAt.getTime() - m.startsAt.getTime()) / 60000),
        regCloseHours: (m.startsAt.getTime() - m.regClosesAt.getTime()) / 3600_000,
        price: m.price, contact: m.contact, phase: phaseOf(m, now),
        computedAt: m.computedAt?.toISOString() ?? null, publishedAt: m.publishedAt?.toISOString() ?? null,
        stats: {
          keys: mk.filter((k) => !k.k.revoked).length,
          registered: mk.filter((k) => !k.k.revoked && k.k.userId).length,
          started: ma.length,
          finished: ma.filter((a) => a.status !== "in_progress" || now.getTime() > a.deadlineAt.getTime()).length,
        },
        keys: mk.map((k) => ({
          id: k.k.id, code: k.k.code, note: k.k.note, revoked: k.k.revoked, redeemedAt: k.k.redeemedAt?.toISOString() ?? null,
          user: k.k.userId && k.tg ? nameOf({ first: k.first, last: k.last, username: k.username, tg: k.tg }) : null,
          started: !!k.k.userId && startedBy.has(k.k.userId),
        })),
      };
    }),
  };
}
