import { beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { and, eq } from "drizzle-orm";
import { prepareExam } from "@/lib/exam-import";
import { importExam } from "@/db/import";
import { attempts, invites, questionEdits, questions, reports } from "@/db/schema";
import { getResult, saveAnswer, startAttempt, submitAttempt, upsertUser, type Db } from "./attempts";
import { createInvite } from "./access";
import { createReport } from "./reports";
import { checkPractice } from "./practice";
import { applyEdit, editorRole, regradeMessages, requireEditor, resolveQuestionReports, reviewQueue, saveQuestion } from "./admin";
import { signInitData } from "@/lib/telegram";

const json = JSON.parse(readFileSync(path.join(__dirname, "../../data/exams/v07.json"), "utf-8"));
const KEY1 = json.questions[0].correct as string;
const WRONG1 = ["A", "B", "C", "D"].find((x) => x !== KEY1)!;
const T0 = new Date("2026-12-01T10:00:00Z");

let db: Db;
beforeEach(async () => {
  db = drizzle(new PGlite()) as unknown as Db;
  await migrate(db as never, { migrationsFolder: path.join(__dirname, "../../drizzle") });
  await importExam(db, prepareExam(json));
  delete process.env.ADMIN_TELEGRAM_IDS;
});

const q1 = async () => (await db.select().from(questions).where(eq(questions.label, "1")))[0];

async function finish(tgId: number, given: Record<string, string>) {
  const u = await upsertUser(db, { id: tgId });
  const { attemptId } = await startAttempt(db, u.id, "v07", T0);
  for (const [k, v] of Object.entries(given)) await saveAnswer(db, u.id, attemptId, k, v, new Date(T0.getTime() + 60_000));
  await submitAttempt(db, u.id, attemptId, new Date(T0.getTime() + 120_000));
  return { user: u, attemptId };
}

describe("ruxsat", () => {
  it("admin va o'qituvchi kiradi, oddiy foydalanuvchi 403", async () => {
    process.env.ADMIN_TELEGRAM_IDS = "1";
    const admin = await upsertUser(db, { id: 1 });
    const teacher = await upsertUser(db, { id: 2 });
    const student = await upsertUser(db, { id: 3 });
    const inv = await createInvite(db, { maxUses: 5 });
    await db.update(invites).set({ teacherId: 2 }).where(eq(invites.code, inv.code));
    expect(await editorRole(db, admin.id)).toBe("admin");
    expect(await editorRole(db, teacher.id)).toBe("teacher");
    expect(await editorRole(db, student.id)).toBeNull();
    await expect(requireEditor(db, student.id)).rejects.toMatchObject({ status: 403 });
  });

  it("HTTP: o'quvchi /api/admin/* ga kira olmaydi", async () => {
    vi.resetModules();
    vi.doMock("@/db/client", () => ({ getDb: () => db }));
    const TOKEN = "123:TEST";
    process.env.TELEGRAM_BOT_TOKEN = TOKEN;
    process.env.ACCESS_MODE = "open";
    const auth = { authorization: `tma ${signInitData({ id: 77, first_name: "S" }, TOKEN)}` };
    const { GET } = await import("@/app/api/admin/questions/route");
    const res = await GET(new Request("http://x/api/admin/questions?variant=v07", { headers: auth }));
    expect(res.status).toBe(403);
    expect(await res.text()).not.toContain('"answerKey"');
    delete process.env.ACCESS_MODE;
    vi.doUnmock("@/db/client");
  });
});

describe("tahrirlash", () => {
  it("applyEdit: tuzilishni buzmaydi, noto'g'ri kalitni rad etadi", () => {
    const row = { type: "single", payload: { stem: "s", points: 1.3, options: { A: "a", B: "b", C: "c", D: "d" } }, answerKey: { correct: "A" } };
    expect(() => applyEdit(row, { correct: "E" })).toThrow("A–D");
    expect(() => applyEdit(row, { stem: "  " })).toThrow("bo'sh");
    expect(() => applyEdit(row, { topic: "yoq" })).toThrow("mavzu");
    const r = applyEdit(row, { correct: "C", options: { B: "yangi b" }, points: 2.2 });
    expect(r.answerKey.correct).toBe("C");
    expect(r.payload.options.B).toBe("yangi b");
    expect(r.payload.points).toBe(2.2);
    const open = { type: "open", payload: { stem: "s", parts: [{ label: "a", prompt: "p", points: 1.1, kind: "year" }] }, answerKey: { parts: [{ label: "a", accepted: ["1868"] }] } };
    expect(() => applyEdit(open, { parts: [{ accepted: ["mingsakkiz yuz"] }] })).toThrow("raqam");
    expect(applyEdit(open, { parts: [{ accepted: ["1867", "1867"] }] }).answerKey.parts[0].accepted).toEqual(["1867"]);
  });

  it("kalit tuzatilsa: tarix yoziladi, urinishlar qayta baholanadi, xabar matni tayyor; import tahrirni o'chirmaydi", async () => {
    const a = await finish(10, { "1": WRONG1 });
    const b = await finish(11, { "1": KEY1 });
    const before = (await getResult(db, a.user.id, a.attemptId)).scaledScore;
    const q = await q1();

    const res = await saveQuestion(db, { telegramId: 1 }, q.id, { correct: WRONG1, explanation: "Sababi: ...", verified: true });
    expect(res.changed).toBe(true);
    expect(res.regraded!.attempts).toBe(2);
    expect(res.regraded!.changed.map((c) => c.attemptId).sort()).toEqual([a.attemptId, b.attemptId].sort());
    const ra = await getResult(db, a.user.id, a.attemptId);
    expect(ra.scaledScore).toBeGreaterThan(before);
    expect(ra.units.find((u) => u.key === "1")!.correct).toBe(true);
    expect((await getResult(db, b.user.id, b.attemptId)).units.find((u) => u.key === "1")!.correct).toBe(false);
    const hist = await db.select().from(questionEdits).where(eq(questionEdits.questionId, q.id));
    expect(hist).toHaveLength(1);
    expect(hist[0].keyChanged).toBe(true);

    const msgs = await regradeMessages(db, "v07", res.regraded!.changed);
    expect(msgs.map((m) => m.telegramId).sort()).toEqual([10, 11]);
    expect(msgs[0].text).toContain("Taxminiy");

    // takror saqlash — o'zgarish yo'q, qayta hisob yo'q (idempotent)
    expect((await saveQuestion(db, { telegramId: 1 }, q.id, { correct: WRONG1 })).changed).toBe(false);

    // deploy importi: tahrirlangan savol saqlanadi, id o'zgarmaydi
    const r = await importExam(db, prepareExam(json));
    expect(r.keptEdited).toBe(1);
    const after = await q1();
    expect(after.id).toBe(q.id);
    expect((after.answerKey as any).correct).toBe(WRONG1);
    expect(after.verified).toBe(true);
  });

  it("izoh o'quvchiga faqat tekshirilgan savolda va javobdan keyin ko'rinadi", async () => {
    const a = await finish(12, { "1": KEY1 });
    const q = await q1();
    await saveQuestion(db, { telegramId: 1 }, q.id, { explanation: "Izoh matni" });
    expect((await getResult(db, a.user.id, a.attemptId)).questions.find((x) => x.label === "1")!.explanation).toBeNull();
    expect((await checkPractice(db, "v07", "1", { "1": KEY1 })).explanation).toBeNull();
    await saveQuestion(db, { telegramId: 1 }, q.id, { verified: true });
    expect((await getResult(db, a.user.id, a.attemptId)).questions.find((x) => x.label === "1")!.explanation).toBe("Izoh matni");
    expect((await checkPractice(db, "v07", "1", { "1": KEY1 })).explanation).toBe("Izoh matni");
    // imtihon holatida izoh yo'q
    const { getAttemptState } = await import("./attempts");
    const u = await upsertUser(db, { id: 13 });
    const { attemptId } = await startAttempt(db, u.id, "v07");
    expect(JSON.stringify(await getAttemptState(db, u.id, attemptId))).not.toContain("Izoh matni");
  });
});

describe("tekshiruv navbati", () => {
  it("belgilar, xato xabarlari va past natijali savollar; tekshirilgan va muammosiz savollar chiqmaydi", async () => {
    const u = await upsertUser(db, { id: 20 });
    await createReport(db, u.id, { label: "2", reason: "answer", message: "D bo'lishi kerak" });
    for (let i = 0; i < 5; i++) await finish(100 + i, { "1": WRONG1 });
    const qq = await reviewQueue(db);
    const top = qq.items[0];
    expect(top.label).toBe("2");
    expect(top.reasons.join(" ")).toContain("D bo'lishi kerak");
    expect(qq.items.some((x) => x.label === "1" && x.reasons.some((r) => r.startsWith("📉 1: 0%")))).toBe(true);
    expect(qq.items.every((x) => x.reasons.length > 0)).toBe(true);

    expect((await resolveQuestionReports(db, "v07", "2")).resolved).toBe(1);
    expect(await db.select().from(reports).where(and(eq(reports.resolved, false)))).toHaveLength(0);
    const q = await q1();
    await saveQuestion(db, { telegramId: 1 }, q.id, { verified: true });
    expect((await reviewQueue(db)).items.some((x) => x.label === "1")).toBe(false);
    void attempts;
  });
});
