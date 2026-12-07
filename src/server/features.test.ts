import { beforeEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { eq } from "drizzle-orm";
import type { Api } from "grammy";
import { prepareExam } from "@/lib/exam-import";
import { importExam } from "@/db/import";
import { attempts, invites, users } from "@/db/schema";
import { getResult, saveAnswer, startAttempt, submitAttempt, upsertUser, type Db } from "./attempts";
import { createInvite, redeemInvite } from "./access";
import { createReport, listReports, reportText, resolveReport } from "./reports";
import { examStats, groupsText, statsText, teacherGroups } from "./stats";
import { history, overview, rating, setShowInRating } from "./me";
import { checkPractice, practiceSet } from "./practice";
import { notifyResult, setTelegramApi } from "./notify";
import { dailyJob } from "./cron";

const json = JSON.parse(readFileSync(path.join(__dirname, "../../data/exams/v07.json"), "utf-8"));
const T0 = new Date("2026-12-01T10:00:00Z");
const at = (min: number) => new Date(T0.getTime() + min * 60_000);

let db: Db;
const sent: Array<{ chatId: number; text: string }> = [];

beforeEach(async () => {
  db = drizzle(new PGlite()) as unknown as Db;
  await migrate(db as never, { migrationsFolder: path.join(__dirname, "../../drizzle") });
  await importExam(db, prepareExam(json));
  sent.length = 0;
  setTelegramApi({ sendMessage: async (chatId: number, text: string) => { sent.push({ chatId, text }); return {}; } } as unknown as Api);
});

/** Foydalanuvchi (taklif kodi bilan) imtihonni topshiradi: berilgan javoblar bilan. */
async function takeExam(tgId: number, code: string, given: Record<string, string>, opts: { name?: string; start?: Date } = {}) {
  await redeemInvite(db, { id: tgId, first_name: opts.name ?? `U${tgId}` }, code);
  const u = await upsertUser(db, { id: tgId, first_name: opts.name ?? `U${tgId}` });
  const start = opts.start ?? T0;
  const { attemptId } = await startAttempt(db, u.id, "v07", start);
  for (const [k, v] of Object.entries(given)) await saveAnswer(db, u.id, attemptId, k, v, new Date(start.getTime() + 60_000));
  const r = await submitAttempt(db, u.id, attemptId, new Date(start.getTime() + 120_000));
  return { user: u, attemptId, result: r };
}

const KEY1 = json.questions[0].correct as string; // 1-savol to'g'ri javobi
const WRONG1 = ["A", "B", "C", "D"].find((x) => x !== KEY1)!;

describe("natija: mavzular va savollar", () => {
  it("har bir birlikda mavzu va savol yorlig'i, mavzular bo'yicha xulosa bor", async () => {
    const inv = await createInvite(db, { maxUses: 5 });
    const { result } = await takeExam(1, inv.code, { "1": KEY1, "36a": "nimadir" });
    const u1 = result.units.find((u) => u.key === "1")!;
    expect(u1).toMatchObject({ label: "1", topic: "jahon_orta", correct: true });
    expect(result.units.find((u) => u.key === "34")!.label).toBe("33-35");
    expect(result.units.find((u) => u.key === "36a")!.label).toBe("36");
    const t = result.topics.find((x) => x.id === "jahon_orta")!;
    expect(t.correct).toBe(1);
    expect(t.total).toBeGreaterThan(1);
    expect(result.topics.reduce((s, x) => s + x.total, 0)).toBe(result.units.length);
    expect(result.questions).toHaveLength(43);
    // savol matnlari kalitsiz
    const blob = JSON.stringify(result.questions);
    expect(blob).not.toContain('"correct"');
    expect(blob).not.toContain('"accepted"');
    expect(blob).not.toContain('"note"');
  });
});

describe("xato xabarlari", () => {
  it("saqlanadi, tekshiriladi, ro'yxatda chiqadi va hal qilinadi", async () => {
    const u = await upsertUser(db, { id: 5, username: "vali" });
    await expect(createReport(db, u.id, { label: "1" })).rejects.toThrow("Sababni");
    await expect(createReport(db, u.id, { label: "1", reason: "other" })).rejects.toThrow("yozing");
    await expect(createReport(db, u.id, { label: "99", reason: "question" })).rejects.toThrow("topilmadi");
    const r = await createReport(db, u.id, { label: "33-35", reason: "answer", message: " 34 javobi D bo'lishi kerak " });
    expect(r.message).toBe("34 javobi D bo'lishi kerak");
    expect(reportText(r, "@vali")).toContain("33-35-topshiriq");
    expect((await listReports(db, { openOnly: true })).map((x) => x.id)).toEqual([r.id]);
    expect(await resolveReport(db, r.id)).toBe(true);
    expect(await listReports(db, { openOnly: true })).toHaveLength(0);
  });

  it("bir soatda 20 tadan ko'p xabar rad etiladi", async () => {
    const u = await upsertUser(db, { id: 6 });
    for (let i = 0; i < 20; i++) await createReport(db, u.id, { label: "2", reason: "question" }, at(i));
    await expect(createReport(db, u.id, { label: "2", reason: "question" }, at(21))).rejects.toThrow("ko'p");
  });
});

describe("statistika va o'qituvchi guruhlari", () => {
  it("/stats: urinishlar, o'rtacha ball va eng qiyin savollar", async () => {
    const inv = await createInvite(db, { maxUses: 10, note: "11-A" });
    await takeExam(1, inv.code, { "1": KEY1 });
    await takeExam(2, inv.code, { "1": WRONG1 });
    const s = (await examStats(db))!;
    expect(s.attempts).toMatchObject({ started: 2, finished: 2, people: 2 });
    expect(s.hardest).toHaveLength(8);
    expect(s.hardest[0].rate).toBe(0);
    expect(s.hardest.find((h) => h.key === "1")).toBeUndefined(); // 50% — eng qiyinlar orasida emas
    const text = statsText(s);
    expect(text).toContain("Urinishlar: 2");
    expect(text).toContain("taxminiy");
  });

  it("o'qituvchi faqat o'ziga biriktirilgan guruhni ko'radi", async () => {
    const a = await createInvite(db, { maxUses: 10, note: "11-A" });
    const b = await createInvite(db, { maxUses: 10, note: "11-B" });
    await db.update(invites).set({ teacherId: 777 }).where(eq(invites.code, a.code));
    await takeExam(1, a.code, { "1": KEY1 }, { name: "Ali" });
    await redeemInvite(db, { id: 2, first_name: "Sobir" }, a.code); // hali topshirmagan
    await takeExam(3, b.code, {}, { name: "Begona" });
    const groups = await teacherGroups(db, 777);
    expect(groups).toHaveLength(1);
    expect(groups[0].members.map((m) => m.name)).toEqual(["Ali", "Sobir"]);
    const text = groupsText(groups);
    expect(text).toContain("11-A");
    expect(text).toContain("hali topshirmagan");
    expect(text).not.toContain("Begona");
    expect(groupsText(await teacherGroups(db, 1))).toContain("biriktirilmagan");
  });
});

describe("tarix va reyting", () => {
  it("tarix eskidan yangiga; reyting guruh ichida, ism faqat rozilik bilan", async () => {
    const inv = await createInvite(db, { maxUses: 10, note: "11-A" });
    const other = await createInvite(db, { maxUses: 10 });
    const ali = await takeExam(1, inv.code, { "1": KEY1 }, { name: "Ali" });
    await takeExam(1, inv.code, {}, { name: "Ali", start: at(200) }); // ikkinchi urinish
    await takeExam(2, inv.code, {}, { name: "Vali" });
    await takeExam(3, other.code, { "1": KEY1 }, { name: "Begona" });

    const h = await history(db, ali.user.id);
    expect(h).toHaveLength(2);
    expect(h[0].scaledScore).toBeGreaterThan(h[1].scaledScore);

    const vali = (await db.select().from(users).where(eq(users.telegramId, 2)))[0];
    await setShowInRating(db, ali.user.id, false); // standart — ko'rinadi; o'chirsa yashiriladi
    let r = await rating(db, vali.id);
    expect(r.group).toBe("11-A");
    expect(r.size).toBe(2);
    expect(r.rows.map((x) => x.name)).toEqual(["Ishtirokchi", "Siz"]);
    await setShowInRating(db, ali.user.id, true);
    r = await rating(db, vali.id);
    expect(r.rows[0]).toMatchObject({ name: "Ali", place: 1 });
    await expect(setShowInRating(db, ali.user.id, "ha")).rejects.toThrow();
    expect((await overview(db, ali.user.id)).showInRating).toBe(true);
  });

  it("taklif kodisiz (admin) foydalanuvchida reyting bo'sh", async () => {
    const u = await upsertUser(db, { id: 50 });
    expect(await rating(db, u.id)).toMatchObject({ group: null, rows: [], size: 0 });
  });
});

describe("mashq rejimi", () => {
  it("mavzular ro'yxati va kalitsiz savollar; tekshiruv to'g'ri javobni qaytaradi", async () => {
    const all = await practiceSet(db, null, null);
    expect(all.questions).toHaveLength(0);
    expect(all.topics.reduce((s, t) => s + t.count, 0)).toBe(43);
    const set = await practiceSet(db, null, "jahon_orta");
    expect(set.questions.map((q) => q.label)).toContain("1");
    expect(set.questions.every((q) => q.variantId === "v07")).toBe(true);
    expect((await practiceSet(db, "v07", "jahon_orta")).questions).toHaveLength(set.questions.length);
    await expect(practiceSet(db, "v99", null)).rejects.toThrow("topilmadi");
    // aralash mavzular va savollar soni
    const two = await practiceSet(db, null, "jahon_orta,vatan_xonlik");
    expect(new Set(two.questions.map((q) => (q.payload as any).topic))).toEqual(new Set(["jahon_orta", "vatan_xonlik"]));
    expect((await practiceSet(db, null, "jahon_orta,vatan_xonlik", undefined, 3)).questions).toHaveLength(3);
    expect((await practiceSet(db, null, "all", undefined, 10)).questions).toHaveLength(10);
    expect(JSON.stringify(set.questions)).not.toContain('"correct"');

    const ok = await checkPractice(db, "v07", "1", { "1": KEY1 });
    expect(ok.units).toEqual([{ key: "1", given: KEY1, correct: true, expected: KEY1 }]);
    const open = await checkPractice(db, "v07", "36", { "36a": "xato", "36b": "" });
    expect(open.units).toHaveLength(2);
    expect(open.units[0].correct).toBe(false);
    expect(open.units[1].given).toBeNull();
    await expect(checkPractice(db, "v07", "36", {})).rejects.toThrow("javob");
    await expect(checkPractice(db, "v07", "99", { "99": "A" })).rejects.toThrow("topilmadi");
  });
});

describe("bildirishnomalar va kunlik vazifa", () => {
  it("natija faqat bir marta yuboriladi", async () => {
    const inv = await createInvite(db, { maxUses: 5 });
    const { attemptId } = await takeExam(1, inv.code, { "1": KEY1 });
    expect(await notifyResult(db, attemptId)).toBe(true);
    expect(await notifyResult(db, attemptId)).toBe(false);
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ chatId: 1 });
    expect(sent[0].text).toContain("/ 75");
    expect(sent[0].text).toContain("Taxminiy");
  });

  it("yuborish muvaffaqiyatsiz bo'lsa yoki bot sozlanmagan bo'lsa keyinroq qayta urinadi", async () => {
    const inv = await createInvite(db, { maxUses: 5 });
    const { attemptId } = await takeExam(1, inv.code, {});
    setTelegramApi(null);
    expect(await notifyResult(db, attemptId)).toBe(false);
    setTelegramApi({ sendMessage: async () => { throw new Error("tarmoq"); } } as unknown as Api);
    expect(await notifyResult(db, attemptId)).toBe(false);
    const [row] = await db.select().from(attempts).where(eq(attempts.id, attemptId));
    expect(row.notifiedAt).toBeNull();
    setTelegramApi({ sendMessage: async (chatId: number, text: string) => { sent.push({ chatId, text }); return {}; } } as unknown as Api);
    expect(await notifyResult(db, attemptId)).toBe(true);
  });

  it("cron vaqti o'tgan urinishni yakunlaydi va natijani yuboradi; davom etayotganiga tegmaydi", async () => {
    const inv = await createInvite(db, { maxUses: 5 });
    await redeemInvite(db, { id: 1 }, inv.code);
    await redeemInvite(db, { id: 2 }, inv.code);
    const u1 = await upsertUser(db, { id: 1 });
    const u2 = await upsertUser(db, { id: 2 });
    const a1 = await startAttempt(db, u1.id, "v07", T0);
    await saveAnswer(db, u1.id, a1.attemptId, "1", KEY1, at(5));
    const a2 = await startAttempt(db, u2.id, "v07", at(100));

    const res = await dailyJob(db, at(120), { pauseMs: 0 });
    expect(res).toMatchObject({ expired: 1, notified: 1 });
    const [row1] = await db.select().from(attempts).where(eq(attempts.id, a1.attemptId));
    const [row2] = await db.select().from(attempts).where(eq(attempts.id, a2.attemptId));
    expect(row1.status).toBe("expired");
    expect(row2.status).toBe("in_progress");
    expect(sent.map((s) => s.chatId)).toEqual([1]);
    expect(sent[0].text).toContain("vaqti tugadi");
    expect((await getResult(db, u1.id, a1.attemptId)).units.find((u) => u.key === "1")!.correct).toBe(true);

    expect(await dailyJob(db, at(130), { pauseMs: 0 })).toMatchObject({ expired: 0, notified: 0 }); // qayta ishga tushsa takrorlamaydi
  });
});

describe("variantlar ro'yxati", () => {
  it("har bir variant: savollar soni, eng yaxshi ball va davom etayotgan urinish", async () => {
    const { listExams } = await import("./exams");
    const inv = await createInvite(db, { maxUses: 5 });
    const { user } = await takeExam(1, inv.code, { "1": KEY1 });
    let list = await listExams(db, user.id);
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ variantId: "v07", questions: 43, attempts: 1, inProgress: false });
    expect(list[0].best).toBeGreaterThan(0);
    await startAttempt(db, user.id, "v07");
    list = await listExams(db, user.id);
    expect(list[0].inProgress).toBe(true);
  });
});

describe("profil", () => {
  it("yangi foydalanuvchi registered=false; anketa tekshiriladi va saqlanadi; Telegram rasmi yoziladi", async () => {
    const { profile, saveProfile } = await import("./me");
    const u = await upsertUser(db, { id: 70, first_name: "Ali", last_name: "Valiyev", photo_url: "https://t.me/i/userpic/320/x.jpg" });
    let p = await profile(db, u.id);
    expect(p).toMatchObject({ registered: false, displayName: "Ali Valiyev", photoUrl: "https://t.me/i/userpic/320/x.jpg" });

    await expect(saveProfile(db, u.id, { fullName: "A", region: "xyz", grade: "11" })).rejects.toMatchObject({ status: 400 });
    const err = await saveProfile(db, u.id, {}).catch((e) => e);
    expect(Object.keys(err.fields).sort()).toEqual(["fullName", "grade", "region"]);

    p = await saveProfile(db, u.id, { fullName: "  Ali   Valiyev ", region: "samarqand", grade: "11", school: "12-maktab", targetLevel: "B+" }, T0);
    expect(p).toMatchObject({ registered: true, fullName: "Ali Valiyev", region: "samarqand", grade: "11", school: "12-maktab", targetLevel: "B+", displayName: "Ali Valiyev" });
    // tahrirlash: ro'yxatdan o'tgan sana o'zgarmaydi
    p = await saveProfile(db, u.id, { fullName: "Ali Valiyev", region: "toshkent_sh", grade: "talaba", targetLevel: "zzz" }, at(100));
    expect(p.registeredAt).toEqual(T0);
    expect(p).toMatchObject({ region: "toshkent_sh", school: null, targetLevel: null });

    // bot update'ida rasm/familiya kelmasa — eskisi saqlanadi; http bo'lmagan rasm qabul qilinmaydi
    await upsertUser(db, { id: 70, first_name: "Ali" });
    await upsertUser(db, { id: 70, first_name: "Ali", photo_url: "javascript:alert(1)" });
    p = await profile(db, u.id);
    expect(p).toMatchObject({ lastName: "Valiyev", photoUrl: "https://t.me/i/userpic/320/x.jpg" });
  });

  it("reyting va o'qituvchi ro'yxatida anketa ismi ishlatiladi", async () => {
    const { saveProfile } = await import("./me");
    const inv = await createInvite(db, { maxUses: 5, note: "11-A" });
    await db.update(invites).set({ teacherId: 900 }).where(eq(invites.code, inv.code));
    const { user } = await takeExam(1, inv.code, { "1": KEY1 }, { name: "Ali" });
    await saveProfile(db, user.id, { fullName: "Ali Valiyev", region: "samarqand", grade: "11", school: "12-maktab" });
    await setShowInRating(db, user.id, true);
    const other = await takeExam(2, inv.code, {}, { name: "Vali" });
    expect((await rating(db, other.user.id)).rows[0].name).toBe("Ali Valiyev");
    expect(groupsText(await teacherGroups(db, 900))).toContain("Ali Valiyev, 12-maktab");
  });
});

describe("savolni belgilash", () => {
  it("belgilash/olib tashlash, tartib, yakunlangandan keyin rad etiladi, boshqa urinishga ruxsat yo'q", async () => {
    const { setMarked, getAttemptState } = await import("./attempts");
    const u = await upsertUser(db, { id: 1 });
    const other = await upsertUser(db, { id: 2 });
    const { attemptId } = await startAttempt(db, u.id, "v07", T0);
    await setMarked(db, u.id, attemptId, "36", true, T0);
    await setMarked(db, u.id, attemptId, "33-35", true, T0);
    expect((await setMarked(db, u.id, attemptId, "5", true, T0)).marked).toEqual(["5", "33-35", "36"]);
    expect((await setMarked(db, u.id, attemptId, "33-35", false, T0)).marked).toEqual(["5", "36"]);
    expect((await getAttemptState(db, u.id, attemptId, T0)).marked).toEqual(["5", "36"]);
    await expect(setMarked(db, u.id, attemptId, "99", true, T0)).rejects.toMatchObject({ status: 400 });
    await expect(setMarked(db, other.id, attemptId, "5", true, T0)).rejects.toMatchObject({ status: 404 });
    await submitAttempt(db, u.id, attemptId, at(10));
    await expect(setMarked(db, u.id, attemptId, "5", false, at(11))).rejects.toMatchObject({ status: 409 });
  });
});
