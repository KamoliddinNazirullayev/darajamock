import { afterEach, beforeEach, describe, expect, it } from "vitest";
import path from "node:path";
import fs from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { eq } from "drizzle-orm";
import { attempts, exams } from "@/db/schema";
import { importExam } from "@/db/import";
import { prepareExam } from "@/lib/exam-import";
import { upsertUser, type Db } from "./attempts";
import {
  adminMockPayload, canSeeMock, createKeys, createMock, currentMock, deleteMock, getAccess, mockSaveAnswer, mockSetMarked, mockState,
  mockSubmit, redeemMockKey, revokeKey, setAccess, startMock, updateMock,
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
afterEach(() => { delete process.env.ADMIN_TELEGRAM_IDS; });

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
});
