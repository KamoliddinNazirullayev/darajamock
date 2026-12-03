import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { and, eq } from "drizzle-orm";
import type { Api } from "grammy";
import { prepareExam } from "@/lib/exam-import";
import { importExam } from "@/db/import";
import { exams, questions } from "@/db/schema";
import { upsertUser, type Db } from "./attempts";
import { createReport, markReportsSeen, myReports, notifyResolved, resolveReport } from "./reports";
import { resolveQuestionReports, saveQuestion } from "./admin";
import { setTelegramApi } from "./notify";

const json = JSON.parse(readFileSync(path.join(__dirname, "../../data/exams/v07.json"), "utf-8"));
const T0 = new Date("2026-12-01T06:00:00Z");
const later = (min: number) => new Date(T0.getTime() + min * 60_000);

let db: Db;
let sent: Array<{ id: number; text: string }>;
beforeEach(async () => {
  db = drizzle(new PGlite()) as unknown as Db;
  await migrate(db as never, { migrationsFolder: path.join(__dirname, "../../drizzle") });
  await importExam(db, prepareExam(json));
  sent = [];
  setTelegramApi({ sendMessage: async (id: number, text: string) => { sent.push({ id, text }); return {}; } } as unknown as Api);
});
afterEach(() => setTelegramApi(null));

const qid = async (label: string) =>
  (await db.select({ id: questions.id }).from(questions).innerJoin(exams, eq(exams.id, questions.examId)).where(and(eq(exams.variantId, "v07"), eq(questions.label, label))))[0].id;

describe("mening xabarlarim", () => {
  it("holatlar: ochiq → tuzatildi (savol tahrirlangan) / ko'rib chiqildi; bot xabari; yangi → ko'rildi", async () => {
    const u = await upsertUser(db, { id: 55 });
    const other = await upsertUser(db, { id: 66 });
    const a = await createReport(db, u.id, { variantId: "v07", label: "1", reason: "question" }, T0);
    const b = await createReport(db, u.id, { variantId: "v07", label: "2", reason: "other", message: "Imlo xatosi" }, later(1));
    await createReport(db, other.id, { variantId: "v07", label: "1", reason: "options" }, T0);

    let r = await myReports(db, u.id);
    expect(r.items.map((i) => [i.label, i.status, i.variantName])).toEqual([["2", "open", "1-variant"], ["1", "open", "1-variant"]]);
    expect([r.open, r.fixed, r.fresh]).toEqual([2, 0, 0]);
    expect(r.items[0].message).toBe("Imlo xatosi");

    // 1-savol tahrirlanadi va panelda yopiladi → "fixed"; ikkala muallifga xabar
    await saveQuestion(db, { telegramId: 1 }, await qid("1"), { explanation: "Yangi izoh" }, later(5));
    const res = await resolveQuestionReports(db, "v07", "1", later(6));
    expect(res.resolved).toBe(2);
    await notifyResolved(db, res.ids);
    expect(sent.map((s) => s.id).sort()).toEqual([55, 66]);
    expect(sent[0].text).toContain("1-variant, 1-topshiriq — savol tuzatildi");

    // 2-savol tahrirsiz yopiladi (bot /resolve) → "reviewed"; takroriy /resolve xabar yubormaydi
    sent = [];
    expect(await resolveReport(db, b.id, later(7))).toBe(true);
    expect(await resolveReport(db, b.id, later(8))).toBe(true);
    expect(sent).toHaveLength(1);
    expect(sent[0].text).toContain("ko'rib chiqildi, o'zgartirish kerak emas");
    expect(await resolveReport(db, 9999)).toBe(false);

    r = await myReports(db, u.id);
    expect(Object.fromEntries(r.items.map((i) => [i.id, i.status]))).toEqual({ [a.id]: "fixed", [b.id]: "reviewed" });
    expect([r.open, r.fixed, r.fresh]).toEqual([0, 1, 2]);
    expect(r.items.every((i) => i.resolvedAt)).toBe(true);

    await markReportsSeen(db, u.id);
    expect((await myReports(db, u.id)).fresh).toBe(0);
    expect((await myReports(db, other.id)).fresh).toBe(1); // boshqa foydalanuvchiga ta'sir qilmaydi
  });

  it("tahrir xabardan oldin bo'lgan bo'lsa — tuzatildi emas", async () => {
    const u = await upsertUser(db, { id: 55 });
    await saveQuestion(db, { telegramId: 1 }, await qid("3"), { explanation: "Avvalgi tahrir" }, T0);
    const rep = await createReport(db, u.id, { variantId: "v07", label: "3", reason: "answer" }, later(10));
    await resolveReport(db, rep.id, later(20));
    expect((await myReports(db, u.id)).items[0].status).toBe("reviewed");
  });
});
