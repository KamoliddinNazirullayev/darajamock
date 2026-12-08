import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Api } from "grammy";
import path from "node:path";
import fs from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { eq } from "drizzle-orm";
import { attempts, exams } from "@/db/schema";
import { importExam } from "@/db/import";
import { prepareExam } from "@/lib/exam-import";
import { loadExamRows, upsertUser, type Db } from "./attempts";
import { unitsFromRows } from "./units";
import { setTelegramApi } from "./notify";
import { adminMockResults, computeMockResults, mockRating, myMockResults, myMockResult, publishMockResults } from "./mock-results";
import {
  adminMockPayload, canSeeMock, createKeys, createMock, currentMock, deleteMock, getAccess, mockSaveAnswer, mockSetMarked, mockState,
  mockDayReminders, mockSubmit, redeemMockKey, revokeKey, setAccess, startMock, updateMock,
} from "./mock";
import { normalizeMockKey } from "@/lib/mock";

let db: Db;
const ADMIN = 900;
const TESTER = 5036218937;
const START = new Date("2026-12-12T15:00:00Z"); // shanba 20:00 Toshkent
const at = (min: number) => new Date(START.getTime() + min * 60000);

beforeEach(async () => {
  db = drizzle(new PGlite()) as unknown as Db;
  await migrate(db as never, { migrationsFolder: path.join(__dirname, "../../drizzle") });
  process.env.ADMIN_TELEGRAM_IDS = String(ADMIN);
  const raw = JSON.parse(fs.readFileSync(path.join(__dirname, "../../data/exams/v07.json"), "utf8"));
  await importExam(db as never, prepareExam({ ...raw, hidden: true })); // haftalik mock varianti — hamma joyda yashirin
});
afterEach(() => { delete process.env.ADMIN_TELEGRAM_IDS; setTelegramApi(undefined); });

async function setup() {
  const id = await createMock(db, { variantId: "v07", startsAt: START.toISOString(), durationMin: 90, regCloseHours: 2, price: 49000 });
  const [code] = await createKeys(db, id, { count: 1, note: "@ali to'ladi" });
  return { id, code };
}

describe("haftalik mock", () => {
  it("ko'rinish: standart — sinov guruhi; admin doim, boshqalar — rejimga qarab", async () => {
    expect(await getAccess(db)).toEqual({ mode: "beta", ids: [5036218937, 8747048731] });
    expect(await canSeeMock(db, ADMIN)).toBe(true);
    expect(await canSeeMock(db, TESTER)).toBe(true);
    expect(await canSeeMock(db, 1)).toBe(false);
    await setAccess(db, { mode: "admin" });
    expect(await canSeeMock(db, TESTER)).toBe(false);
    await setAccess(db, { mode: "all", ids: [1] });
    expect(await canSeeMock(db, 2)).toBe(true);
    await expect(setAccess(db, { mode: "x" })).rejects.toMatchObject({ status: 400 });
    await expect(setAccess(db, { ids: ["abc"] })).rejects.toMatchObject({ status: 400 });
  });

  it("ko'rmaydigan foydalanuvchi: karta yo'q, kalit va boshlash 404", async () => {
    const { id, code } = await setup();
    const u = await upsertUser(db, { id: 1, first_name: "Ali" });
    expect(await currentMock(db, u.id, at(-600))).toBeNull();
    await expect(redeemMockKey(db, u.id, code, at(-600))).rejects.toMatchObject({ status: 404 });
    await expect(startMock(db, u.id, id, at(1))).rejects.toMatchObject({ status: 404 });
  });

  it("to'liq oqim: ro'yxat → yopilish → kalit → boshlash → javob → yakun; vaqt oynasi serverda", async () => {
    const { id, code } = await setup();
    const t = await upsertUser(db, { id: TESTER, first_name: "Sinov" });
    const other = await upsertUser(db, { id: 8747048731, first_name: "Ikkinchi" });

    let card = await currentMock(db, t.id, at(-600));
    expect(card).toMatchObject({ id, phase: "open", registered: false, price: 49000, durationMin: 90, attempt: null });
    expect((await currentMock(db, t.id, at(-60)))!.phase).toBe("closed");

    // kalit: noto'g'ri format, topilmadi, kiritish (ro'yxat yopilgandan keyin ham mumkin), qayta kiritish — idempotent
    await expect(redeemMockKey(db, t.id, "abc", at(-60))).rejects.toMatchObject({ status: 400 });
    await expect(redeemMockKey(db, t.id, "AAAA-AAAA", at(-60))).rejects.toMatchObject({ status: 404 });
    card = await redeemMockKey(db, t.id, code.toLowerCase().replace("-", " "), at(-60));
    expect(card.registered).toBe(true);
    await expect(redeemMockKey(db, t.id, code, at(-59))).resolves.toMatchObject({ registered: true });
    await expect(redeemMockKey(db, other.id, code, at(-59))).rejects.toMatchObject({ status: 409 });

    // boshlash: kalitsiz 403, vaqtidan oldin 409
    await expect(startMock(db, other.id, id, at(1))).rejects.toMatchObject({ status: 403 });
    await expect(startMock(db, t.id, id, at(-1))).rejects.toMatchObject({ status: 409 });
    const { attemptId } = await startMock(db, t.id, id, at(30)); // 30 daqiqa kechikdi
    expect((await startMock(db, t.id, id, at(31))).attemptId).toBe(attemptId);

    const s = await mockState(db, t.id, attemptId, at(30));
    expect(s.secondsLeft).toBe(60 * 60); // tugash hamma uchun 21:30
    expect(s.questions.length).toBeGreaterThan(40);
    expect(JSON.stringify(s)).not.toMatch(/"correct"|"accepted"|answerKey/);
    await mockSaveAnswer(db, t.id, attemptId, "1", "a", at(31));
    await mockSetMarked(db, t.id, attemptId, s.questions[0].label, true, at(31));
    expect((await mockState(db, t.id, attemptId, at(32))).answers).toEqual({ "1": "A" });
    await expect(mockSaveAnswer(db, t.id, attemptId, "1", "Z", at(31))).rejects.toMatchObject({ status: 400 });
    await expect(mockState(db, other.id, attemptId, at(31))).rejects.toMatchObject({ status: 404 });

    const r = await mockSubmit(db, t.id, attemptId, at(40));
    expect(r).toMatchObject({ answered: 1 });
    expect(JSON.stringify(r)).not.toMatch(/score|level|correct/i);
    await expect(mockSaveAnswer(db, t.id, attemptId, "2", "B", at(41))).rejects.toMatchObject({ status: 409 });
    expect((await currentMock(db, t.id, at(41)))!.attempt).toMatchObject({ status: "submitted" });

    // oddiy imtihon tarixi, reytingga aralashmaydi
    expect(await db.select().from(attempts)).toEqual([]);
    // tugagach ham karta 3 kun ko'rinadi (natijani kutish), yangi boshlash mumkin emas
    expect((await currentMock(db, t.id, at(200)))!.phase).toBe("ended");
    await expect(startMock(db, other.id, id, at(200))).rejects.toMatchObject({ status: 403 });
  });

  it("deadline o'tsa — avtomatik yakunlanadi, javob qabul qilinmaydi", async () => {
    const { id, code } = await setup();
    const t = await upsertUser(db, { id: TESTER, first_name: "Sinov" });
    await redeemMockKey(db, t.id, code, at(0));
    const { attemptId } = await startMock(db, t.id, id, at(85));
    await expect(mockSaveAnswer(db, t.id, attemptId, "1", "A", at(91))).rejects.toMatchObject({ status: 409 });
    expect((await mockState(db, t.id, attemptId, at(91))).status).toBe("expired");
    await expect(startMock(db, t.id, id, at(100))).resolves.toEqual({ attemptId });
  });

  it("admin: kalitlar, bekor qilish, o'zgartirish va o'chirish cheklovlari", async () => {
    const { id, code } = await setup();
    const t = await upsertUser(db, { id: TESTER, first_name: "Sinov", last_name: "Bir" });
    const more = await createKeys(db, id, { count: 3 });
    expect(new Set([code, ...more]).size).toBe(4);
    for (const c of more) expect(normalizeMockKey(c)).toBe(c);
    await expect(createKeys(db, id, { count: 51 })).rejects.toMatchObject({ status: 400 });

    await redeemMockKey(db, t.id, code, at(-300));
    let p = await adminMockPayload(db, at(-300));
    expect(p.access.testers.find((x) => x.telegramId === TESTER)?.name).toBe("Sinov Bir");
    expect(p.variants.find((v) => v.variantId === "v07")?.hidden).toBe(true);
    const m = p.mocks[0];
    expect(m).toMatchObject({ phase: "open", variantHidden: true, stats: { keys: 4, registered: 1, started: 0 } });
    expect(m.keys.find((k) => k.code === code)).toMatchObject({ user: "Sinov Bir", note: "@ali to'ladi", started: false });

    // bekor qilingan kalit: o'quvchi ro'yxatdan chiqadi va yangi kalit kirita oladi
    const keyId = m.keys.find((k) => k.code === code)!.id;
    await revokeKey(db, keyId);
    expect((await currentMock(db, t.id, at(-300)))!.registered).toBe(false);
    await redeemMockKey(db, t.id, more[0], at(-300));
    await expect(redeemMockKey(db, t.id, more[1], at(-300))).rejects.toMatchObject({ status: 409 });

    await expect(deleteMock(db, id)).rejects.toMatchObject({ status: 409 });
    await updateMock(db, id, { title: "Rasch Mock #1", price: 39000, regCloseHours: 3 });
    p = await adminMockPayload(db, at(-300));
    expect(p.mocks[0]).toMatchObject({ title: "Rasch Mock #1", price: 39000, regCloseHours: 3 });

    // test boshlangach vaqt va variant o'zgarmaydi, kalit bekor qilinmaydi
    const { attemptId } = await startMock(db, t.id, id, at(5));
    expect(attemptId).toBeGreaterThan(0);
    await expect(updateMock(db, id, { startsAt: at(60).toISOString() })).rejects.toMatchObject({ status: 409 });
    const used = (await adminMockPayload(db, at(6))).mocks[0].keys.find((k) => k.code === more[0])!;
    expect(used.started).toBe(true);
    await expect(revokeKey(db, used.id)).rejects.toMatchObject({ status: 409 });

    // bo'sh mockni o'chirish mumkin
    const id2 = await createMock(db, { variantId: "v07", startsAt: at(10080).toISOString(), durationMin: 90, regCloseHours: 2 });
    await deleteMock(db, id2);
    await expect(createMock(db, { variantId: "nope", startsAt: START.toISOString(), durationMin: 90, regCloseHours: 2 })).rejects.toMatchObject({ status: 400 });
    expect((await db.select().from(exams).where(eq(exams.variantId, "v07")))[0].status).toBe("draft");
  });

  it("natijalar: hisoblash (Rasch) → e'lon → o'quvchi natijasi, reyting, bot xabari", async () => {
    const id = await createMock(db, { variantId: "v07", startsAt: START.toISOString(), durationMin: 90, regCloseHours: 2 });
    await setAccess(db, { mode: "all" });
    const [exam] = await db.select().from(exams).where(eq(exams.variantId, "v07"));
    const units = unitsFromRows(await loadExamRows(db, exam.id)).filter((u) => u.kind === "choice");
    const people: Array<{ uid: number; attemptId: number }> = [];
    for (let k = 0; k < 7; k++) {
      const u = await upsertUser(db, { id: 100 + k, first_name: `O'quvchi${k}` });
      const [code] = await createKeys(db, id, { count: 1 });
      await redeemMockKey(db, u.id, code, at(-300));
      const { attemptId } = await startMock(db, u.id, id, at(1));
      // k-o'quvchi 5k ta to'g'ri: asosan birinchi 5k savol (biri xato, keyingisi to'g'ri — Guttman emas)
      for (const [i, x] of units.slice(0, 5 * k + 5).entries()) {
        const ok = (i < 5 * k && i !== k - 1) || (k > 0 && i === 5 * k);
        const right = x.kind === "choice" ? x.correct : "";
        const wrong = x.kind === "choice" ? x.choices.find((c) => c !== right)! : "";
        await mockSaveAnswer(db, u.id, attemptId, x.key, ok ? right : wrong, at(2));
      }
      if (k < 6) await mockSubmit(db, u.id, attemptId, at(50)); // oxirgisi yakunlamaydi — vaqt tugaydi
      people.push({ uid: u.id, attemptId });
    }

    await expect(computeMockResults(db, id, at(60))).rejects.toMatchObject({ status: 409 }); // hali tugamagan
    await expect(publishMockResults(db, id, at(100))).rejects.toMatchObject({ status: 409 }); // hisoblanmagan
    await expect(myMockResult(db, people[0].uid, id)).rejects.toMatchObject({ status: 409 });

    const r = await computeMockResults(db, id, at(100));
    expect(r).toMatchObject({ method: "rasch", n: 7, publishedAt: null });
    expect(r.rows.map((x) => x.correct)).toEqual([30, 25, 20, 15, 10, 5, 0]);
    expect(r.rows.map((x) => x.rank)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    const scores = r.rows.map((x) => x.score!);
    for (let i = 1; i < scores.length; i++) expect(scores[i]).toBeLessThan(scores[i - 1]);
    expect(scores.every((x) => x >= 0 && x <= 75)).toBe(true);
    expect(r.rows.find((x) => x.correct === 30)!.status).toBe("expired");
    expect(r.items.length).toBe(55);

    // e'lon qilinmaguncha o'quvchiga natija yo'q, kartada ham
    expect((await currentMock(db, people[0].uid, at(100)))!.result).toBeNull();

    const sent: Array<{ id: number; text: string }> = [];
    setTelegramApi({ sendMessage: async (chat: number, text: string) => { sent.push({ id: chat, text }); return {}; } } as unknown as Api);
    await publishMockResults(db, id, at(120));
    await vi.waitFor(() => expect(sent.length).toBe(7));
    expect(sent.find((x) => x.id === 106)!.text).toMatch(/O'rin: 1 \/ 7/);
    await expect(computeMockResults(db, id, at(130))).rejects.toMatchObject({ status: 409 });
    expect((await adminMockResults(db, id)).rows.every((x) => x.notified)).toBe(true);

    const best = people[6]; // 30 ta to'g'ri
    const res = await myMockResult(db, best.uid, id);
    expect(res).toMatchObject({ rank: 1, participants: 7, percentile: 100, correct: 30, total: 55, method: "rasch" });
    expect(res.sections.map((s) => s.id)).toEqual(["test", "block", "open"]);
    expect(res.disclaimer).toMatch(/Taxminiy/);
    expect((await myMockResult(db, people[0].uid, id)).percentile).toBe(0);

    const card = await currentMock(db, best.uid, at(60 * 24 * 5)); // 5 kundan keyin ham ko'rinadi (e'lon 7 kun)
    expect(card!.result).toMatchObject({ rank: 1, participants: 7 });
    expect(await myMockResults(db, best.uid)).toHaveLength(1);

    const rating = await mockRating(db, people[3].uid, id);
    expect(rating.top).toHaveLength(7);
    expect(rating.top[0]).toMatchObject({ rank: 1, name: "O'quvchi6" });
    expect(rating.me).toMatchObject({ me: true, rank: 4 });
    // qatnashmagan o'quvchi
    const outsider = await upsertUser(db, { id: 999, first_name: "Begona" });
    await expect(myMockResult(db, outsider.id, id)).rejects.toMatchObject({ status: 404 });
    await expect(mockRating(db, outsider.id, id)).rejects.toMatchObject({ status: 404 });
  });

  it("ishtirokchi kam bo'lsa — oddiy taxminiy ball", async () => {
    const { id, code } = await setup();
    const t = await upsertUser(db, { id: TESTER, first_name: "Sinov" });
    await redeemMockKey(db, t.id, code, at(-10));
    const { attemptId } = await startMock(db, t.id, id, at(1));
    await mockSaveAnswer(db, t.id, attemptId, "1", "A", at(2));
    const r = await computeMockResults(db, id, at(100));
    expect(r).toMatchObject({ method: "raw", n: 1 });
    expect(r.rows[0]).toMatchObject({ rank: 1, theta: null });
  });

  it("mock kuni ertalab: ro'yxatdagilarga bir marta eslatma", async () => {
    const { id, code } = await setup();
    const t = await upsertUser(db, { id: TESTER, first_name: "Sinov" });
    await upsertUser(db, { id: 1, first_name: "Begona" });
    await redeemMockKey(db, t.id, code, at(-600));
    const [revoked] = await createKeys(db, id, { count: 1 });
    expect(revoked).toBeTruthy();
    const morning = new Date("2026-12-12T04:00:00Z"); // shanba 09:00 Toshkent
    expect(await mockDayReminders(db, new Date("2026-12-11T04:00:00Z"))).toEqual([]); // kechasi — boshqa kun
    const r = await mockDayReminders(db, morning);
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ telegramId: TESTER });
    expect(r[0].text).toMatch(/20:00/);
    expect(r[0].text).toMatch(/21:30/);
    expect(await mockDayReminders(db, morning)).toEqual([]); // takrorlanmaydi
  });
});
