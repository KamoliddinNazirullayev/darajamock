import { beforeEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { eq, inArray } from "drizzle-orm";
import { prepareExam } from "@/lib/exam-import";
import { importExam } from "@/db/import";
import { ratingMedals, tillaLog, users } from "@/db/schema";
import { validateProfile } from "@/lib/profile";
import { DISTRICTS, districtId, findDistrict } from "@/lib/districts";
import { saveAnswer, startAttempt, submitAttempt, upsertUser, type Db } from "./attempts";
import { startDaily, submitDaily } from "./daily";
import { logPractice } from "./teacher";
import { badges } from "./badges";
import { profile, saveProfile, setDistrict } from "./me";
import { dailyJob } from "./cron";
import { setTelegramApi } from "./notify";
import type { Api } from "grammy";
import { award, awardCapped, balance, history, leaderboard, TILLA, weeklyResults } from "./tilla";

const json = JSON.parse(readFileSync(path.join(__dirname, "../../data/exams/v07.json"), "utf-8"));
const KEY: Record<string, string> = Object.fromEntries(json.questions.filter((q: any) => q.correct).map((q: any) => [String(q.no), q.correct]));
const NOW = new Date("2026-12-03T06:00:00Z"); // payshanba; hafta 2026-11-30 … 12-06
const day = (n: number, h = 0) => new Date(NOW.getTime() + n * 86400_000 + h * 3600_000);

let db: Db;
let seq = 1;
const rand = () => ((seq = (seq * 9301 + 49297) % 233280) / 233280);
beforeEach(async () => {
  db = drizzle(new PGlite()) as unknown as Db;
  await migrate(db as never, { migrationsFolder: path.join(__dirname, "../../drizzle") });
  await importExam(db, prepareExam(json));
  seq = 1;
});

const PROFILE = { fullName: "Ali Valiyev", region: "samarqand", school: null, grade: "11", targetLevel: "B" };
async function student(tg: number, extra: Record<string, unknown> = {}) {
  const u = await upsertUser(db, { id: tg, first_name: `U${tg}` });
  await saveProfile(db, u.id, { ...PROFILE, ...extra }, NOW);
  return u;
}
/** Uchala valyutaning jami (mukofot qoidalari testlari uchun). */
const sumOf = async (userId: number) => { const b = await balance(db, userId, NOW); return b.all + b.kumush + b.olmos; };

describe("tumanlar", () => {
  it("har bir viloyatda ro'yxat bor, id noyob va barqaror", () => {
    const all = Object.values(DISTRICTS).flat();
    expect(all.length).toBeGreaterThan(190);
    for (const list of Object.values(DISTRICTS)) expect(new Set(list!.map((d) => d.id)).size).toBe(list!.length);
    expect(districtId("Mirzo Ulug'bek tumani")).toBe("mirzo_ulugbek_tumani");
    expect(findDistrict("samarqand", "urgut_tumani")?.ru).toBe("Ургутский район");
    expect(findDistrict("buxoro", "urgut_tumani")).toBeNull();
  });

  it("anketa: tuman ixtiyoriy, viloyatga mos bo'lishi kerak; viloyat o'zgarsa tozalanadi", async () => {
    expect(validateProfile({ ...PROFILE, district: "urgut_tumani" })).toMatchObject({ ok: true, value: { district: "urgut_tumani" } });
    expect(validateProfile({ ...PROFILE, district: "chilonzor_tumani" })).toMatchObject({ ok: false, errors: { district: "Tumanni tanlang" } });
    expect("district" in (validateProfile(PROFILE) as any).value).toBe(false);

    const u = await student(1, { district: "urgut_tumani" });
    expect((await profile(db, u.id)).district).toBe("urgut_tumani");
    await saveProfile(db, u.id, PROFILE, NOW); // tuman kaliti yo'q — saqlanadi
    expect((await profile(db, u.id)).district).toBe("urgut_tumani");
    await saveProfile(db, u.id, { ...PROFILE, region: "buxoro" }, NOW); // viloyat o'zgardi
    expect((await profile(db, u.id)).district).toBeNull();
    await expect(setDistrict(db, u.id, "urgut_tumani")).rejects.toMatchObject({ status: 400 });
    expect(await setDistrict(db, u.id, "gijduvon_tumani")).toEqual({ district: "gijduvon_tumani" });
  });
});

describe("Tilla mukofotlari", () => {
  it("bir martalik va kunlik chegarali", async () => {
    const u = await student(1);
    await award(db, u.id, "blits", "x", 15, NOW);
    await award(db, u.id, "blits", "x", 15, NOW);
    expect(await sumOf(u.id)).toBe(15);
    for (let i = 0; i < 40; i++) await awardCapped(db, u.id, "cards", 1, TILLA.cardCap, NOW);
    expect(await sumOf(u.id)).toBe(15 + 30);
    await awardCapped(db, u.id, "cards", 1, TILLA.cardCap, day(1)); // ertasi kun — yangi chegara
    expect(await sumOf(u.id)).toBe(46);
  });

  it("imtihon: Tilla +30, har bir to'g'ri birlik uchun Kumush +1; takror yakunlash qo'shmaydi", async () => {
    const u = await student(1);
    const { attemptId } = await startAttempt(db, u.id, "v07", NOW);
    await saveAnswer(db, u.id, attemptId, "1", KEY["1"], NOW);
    await saveAnswer(db, u.id, attemptId, "2", KEY["2"], NOW);
    await submitAttempt(db, u.id, attemptId, day(0, 1));
    await submitAttempt(db, u.id, attemptId, day(0, 2));
    expect(await sumOf(u.id)).toBe(TILLA.exam + 2);
    expect(await balance(db, u.id, NOW)).toMatchObject({ all: TILLA.exam, kumush: 2, olmos: 0 });
  });

  it("kunlik test: +10 va har bir to'g'ri uchun +2; 7 kunlik seriya — +30", async () => {
    const u = await student(1);
    let correct = 0;
    for (let n = 0; n < 7; n++) {
      const s = await startDaily(db, u.id, day(n - 6), rand);
      const r = await submitDaily(db, u.id, day(n - 6, 0.1));
      correct += r.correct;
      expect(s.questions).toHaveLength(10);
    }
    const h = await history(db, u.id);
    expect(h.items.filter((i) => i.reason === "streak7")).toHaveLength(1);
    expect(await sumOf(u.id)).toBe(7 * TILLA.daily + correct * TILLA.dailyCorrect + TILLA.streak7);
  });

  it("mashq: bir savol kuniga bir marta, kuniga ko'pi bilan 100", async () => {
    const u = await student(1);
    await logPractice(db, u.id, "v07", "1", null, true, NOW);
    await logPractice(db, u.id, "v07", "1", null, true, NOW);
    await logPractice(db, u.id, "v07", "2", null, false, NOW);
    expect(await sumOf(u.id)).toBe(1);
    await logPractice(db, u.id, "v07", "1", null, true, day(1));
    expect(await sumOf(u.id)).toBe(2);
    for (let i = 0; i < 120; i++) await logPractice(db, u.id, "v07", `x${i}`, null, true, day(2));
    expect(await sumOf(u.id)).toBe(2 + TILLA.practiceCap);
  });

  it("yangi yutuq: +20 Tilla (bir marta)", async () => {
    const u = await student(1);
    const { attemptId } = await startAttempt(db, u.id, "v07", NOW);
    await submitAttempt(db, u.id, attemptId, day(0, 1));
    const before = await sumOf(u.id);
    const bd = await badges(db, u.id, day(0, 2));
    await badges(db, u.id, day(0, 3));
    expect(bd.earned).toBeGreaterThan(0);
    expect(await sumOf(u.id)).toBe(before + bd.earned * TILLA.badge); // first_exam, all_variants (bitta variant)
  });
});

describe("reyting", () => {
  it("kesimlar, ism faqat ruxsat bilan, o'qituvchi chiqmaydi, haftalik va umumiy", async () => {
    const a = await student(1, { district: "urgut_tumani" });
    const b = await student(2, { district: "urgut_tumani" });
    const c = await student(3, { region: "buxoro", grade: "10" });
    const t = await student(4, { grade: "oqituvchi" });
    await db.update(users).set({ photoUrl: "https://t.me/i/p.jpg" });
    await db.update(users).set({ fullName: "Bek Bekov" }).where(eq(users.id, b.id)); // standart — ism ko'rinadi
    await db.update(users).set({ showInRating: false }).where(inArray(users.id, [a.id, c.id])); // a va c o'chirgan
    await award(db, a.id, "notebook", "1", 20, NOW);
    await award(db, b.id, "notebook", "1", 30, NOW);
    await award(db, c.id, "notebook", "1", 50, NOW);
    await award(db, t.id, "notebook", "1", 99, NOW);
    await award(db, a.id, "exam", "old", 100, new Date("2026-11-20T06:00:00Z")); // o'tgan hafta

    const uz = await leaderboard(db, a.id, "uz", "week", NOW);
    expect(uz.rows.map((r) => r.total)).toEqual([50, 30, 20]);
    expect(uz.rows.map((r) => r.name)).toEqual([null, "Bek Bekov", null]); // c yashirin, a — o'zi
    expect(uz.rows.map((r) => r.photo === null)).toEqual([true, false, false]); // yashiringanning rasmi ham yo'q; o'z rasmi doim
    expect(uz.me).toMatchObject({ place: 3, total: 20, isMe: true });
    expect(uz.size).toBe(3);
    expect(uz.balance).toMatchObject({ today: 20, week: 20, all: 120, kumush: 0, olmos: 0 });

    const all = await leaderboard(db, a.id, "uz", "all", NOW);
    expect(all.me).toMatchObject({ place: 1, total: 120 });

    const reg = await leaderboard(db, a.id, "region", "week", NOW);
    expect([reg.title, reg.size]).toEqual(["Samarqand", 2]);
    const dist = await leaderboard(db, a.id, "district", "week", NOW);
    expect([dist.title, dist.size]).toEqual(["Urgut tumani", 2]);
    expect((await leaderboard(db, c.id, "district", "week", NOW)).needs).toBe("district");
    const grade = await leaderboard(db, c.id, "grade", "week", NOW);
    expect([grade.title, grade.size]).toEqual(["10-sinf", 1]);
    expect((await leaderboard(db, a.id, "group", "week", NOW)).needs).toBe("group");
    expect((await leaderboard(db, t.id, "uz", "week", NOW)).me).toBeNull();
    // ruscha sarlavha
    await db.update(users).set({ language: "ru" }).where(eq(users.id, a.id));
    expect((await leaderboard(db, a.id, "district", "week", NOW)).title).toBe("Ургутский район");
  });

  it("top-50 dan tashqarida ham o'z o'rni ko'rinadi", async () => {
    const ids: number[] = [];
    for (let i = 0; i < 55; i++) {
      const u = await upsertUser(db, { id: 100 + i });
      await db.update(users).set({ registeredAt: NOW, region: "andijon", grade: "11" }).where(eq(users.id, u.id));
      await award(db, u.id, "notebook", "1", 100 - i, NOW);
      ids.push(u.id);
    }
    const r = await leaderboard(db, ids[54], "uz", "week", NOW);
    expect(r.rows).toHaveLength(50);
    expect(r.me).toMatchObject({ place: 55, total: 46 });
  });

  it("dushanba yakunlari: medallar, xabar, yutuq; takror medallarni ko'paytirmaydi", async () => {
    const a = await student(1, { district: "urgut_tumani" });
    const b = await student(2);
    await award(db, a.id, "notebook", "1", 40, NOW);
    await award(db, b.id, "notebook", "1", 10, NOW);
    const monday = new Date("2026-12-07T04:00:00Z");
    const r = await weeklyResults(db, monday);
    expect(r.week).toBe("2026-11-30");
    expect(r.messages).toHaveLength(2);
    const ma = r.messages.find((m) => m.userId === a.id)!;
    expect(ma.text).toContain("40 Tilla");
    expect(ma.text).toContain("🥇 O'zbekiston: 1-o'rin (2 ishtirokchidan)");
    expect(ma.text).toContain("🥇 Urgut tumani: 1-o'rin (1 ishtirokchidan)");
    await weeklyResults(db, monday);
    const medals = await db.select().from(ratingMedals).where(eq(ratingMedals.userId, a.id));
    expect(medals.map((m) => m.scope).sort()).toEqual(["district", "grade", "region", "uz"]);
    const bd = await badges(db, a.id, monday);
    expect(bd.badges.find((x) => x.id === "week_top")?.earned).toBe(true);
    expect((await db.select().from(tillaLog).where(eq(tillaLog.reason, "badge"))).length).toBeGreaterThan(0);
  });

  it("cron: dushanba kuni bir marta yuboriladi, boshqa kunlari yo'q", async () => {
    const a = await student(1);
    await db.update(users).set({ dailyReminder: false }).where(eq(users.id, a.id));
    await award(db, a.id, "notebook", "1", 40, NOW);
    const sent: Array<{ id: number; text: string }> = [];
    setTelegramApi({ sendMessage: async (id: number, text: string) => { sent.push({ id, text }); return {}; } } as unknown as Api);
    try {
      expect((await dailyJob(db, new Date("2026-12-06T04:00:00Z"), { pauseMs: 0 })).rating).toBe(0); // yakshanba
      expect((await dailyJob(db, new Date("2026-12-07T04:00:00Z"), { pauseMs: 0 })).rating).toBe(1); // dushanba
      expect((await dailyJob(db, new Date("2026-12-07T05:00:00Z"), { pauseMs: 0 })).rating).toBe(0); // takror
      expect(sent.filter((m) => m.text.includes("Tilla"))).toHaveLength(1);
    } finally {
      setTelegramApi(undefined);
    }
  });
});

describe("Kumush / Tilla / Olmos", () => {
  it("valyuta sababdan: mashq, kartochka, diagnostika — Kumush; reytingga faqat Tilla kiradi", async () => {
    const u = await student(1);
    await award(db, u.id, "blits", "d1", 15, NOW);
    await awardCapped(db, u.id, "cards", 1, TILLA.cardCap, NOW);
    await award(db, u.id, "notebook", "q1", 3, NOW);
    await award(db, u.id, "mock", "1", TILLA.mock, NOW);
    expect(await balance(db, u.id, NOW)).toMatchObject({ all: 3, week: 3, kumush: 16, kumushToday: 16, olmos: 2 });
    const r = await leaderboard(db, u.id, "uz", "week", NOW);
    expect(r.me).toMatchObject({ total: 3 });
    const h = await history(db, u.id);
    expect(new Set(h.items.map((i) => i.currency))).toEqual(new Set(["kumush", "tilla", "olmos"]));
    // eski yozuvlar (ustun standart qiymati) — Tilla bo'lib qoladi
    await db.insert(tillaLog).values({ userId: u.id, reason: "practice", ref: "old", amount: 50, day: "2026-12-01" });
    expect((await balance(db, u.id, NOW)).all).toBe(53);
  });

  it("imtihonda yuqori daraja va natijani oshirish — Olmos, har variant/daraja uchun bir marta", async () => {
    const u = await student(1);
    const run = async (n: number, at: Date) => {
      const { attemptId } = await startAttempt(db, u.id, "v07", at);
      for (const k of Object.keys(KEY).slice(0, n)) await saveAnswer(db, u.id, attemptId, k, KEY[k], at);
      await submitAttempt(db, u.id, attemptId, new Date(at.getTime() + 3600_000));
      return attemptId;
    };
    await run(5, NOW); // past daraja
    expect((await balance(db, u.id, NOW)).olmos).toBe(0);
    await run(32, day(1)); // barcha yopiq savollar to'g'ri — ball keskin oshadi
    const h1 = await history(db, u.id);
    const olmos = h1.items.filter((i) => i.currency === "olmos");
    expect(olmos.some((i) => i.reason === "improve")).toBe(true);
    const lv = olmos.filter((i) => i.reason === "level");
    await run(32, day(2)); // xuddi shu daraja — qayta berilmaydi, o'sish ham yo'q
    const h2 = await history(db, u.id, 100);
    expect(h2.items.filter((i) => i.reason === "level")).toHaveLength(lv.length);
    expect(h2.items.filter((i) => i.reason === "improve")).toHaveLength(1);
  });

  it("haftalik top-3 — eng yaxshi o'rin uchun bir marta Olmos", async () => {
    const a = await student(1, { district: "urgut_tumani" });
    const b = await student(2);
    await award(db, a.id, "notebook", "1", 40, NOW);
    await award(db, b.id, "notebook", "1", 10, NOW);
    const monday = new Date("2026-12-07T04:00:00Z");
    await weeklyResults(db, monday);
    await weeklyResults(db, monday);
    const rows = await db.select().from(tillaLog).where(eq(tillaLog.reason, "week_top"));
    expect(rows.map((r) => [r.userId, r.amount, r.currency]).sort()).toEqual([[a.id, 3, "olmos"], [b.id, 2, "olmos"]].sort());
  });
});
