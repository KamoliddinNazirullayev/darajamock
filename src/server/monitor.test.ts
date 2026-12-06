import { beforeEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import type { Api } from "grammy";
import { prepareExam } from "@/lib/exam-import";
import { importExam } from "@/db/import";
import { errorLog, events } from "@/db/schema";
import { startAttempt, submitAttempt, upsertUser, type Db } from "./attempts";
import { saveProfile } from "./me";
import { dailyReport, errorSignature, health, reportError, scrub, setMeta, track } from "./monitor";
import { setTelegramApi } from "./notify";
import { dailyJob } from "./cron";

const json = JSON.parse(readFileSync(path.join(__dirname, "../../data/exams/v07.json"), "utf-8"));
const T0 = new Date("2026-12-01T06:00:00Z"); // 11:00 Toshkent

let db: Db;
const sent: Array<{ id: number; text: string }> = [];
beforeEach(async () => {
  db = drizzle(new PGlite()) as unknown as Db;
  await migrate(db as never, { migrationsFolder: path.join(__dirname, "../../drizzle") });
  await importExam(db, prepareExam(json));
  sent.length = 0;
  process.env.ADMIN_TELEGRAM_IDS = "900";
  setTelegramApi({
    sendMessage: async (id: number, text: string) => { sent.push({ id, text }); return {}; },
    getWebhookInfo: async () => ({ pending_update_count: 2, last_error_message: "Wrong response 401" }),
  } as unknown as Api);
});

describe("xato xabarlari", () => {
  it("maxfiy ma'lumot olib tashlanadi", () => {
    const s = scrub("connect postgres://u:p4ss@ep-x.neon.tech/db failed; token 123456789:AAAbbbCCCdddEEEfffGGGhhhIIIjjjKKK tma query_id=1&hash=abc");
    expect(s).not.toContain("p4ss");
    expect(s).not.toContain("AAAbbb");
    expect(s).not.toContain("hash=abc");
    expect(errorSignature("GET /x", new Error("id 123 not found")).signature).toBe(errorSignature("GET /x", new Error("id 456 not found")).signature);
  });

  it("bir xil xato 10 daqiqada bir marta yuboriladi, hisoblanadi", async () => {
    expect(await reportError(db, "GET /api/x", new TypeError("boom"), T0)).toBe(true);
    expect(await reportError(db, "GET /api/x", new TypeError("boom"), new Date(T0.getTime() + 60_000))).toBe(false);
    expect(await reportError(db, "GET /api/y", new TypeError("boom"), new Date(T0.getTime() + 60_000))).toBe(true);
    expect(await reportError(db, "GET /api/x", new TypeError("boom"), new Date(T0.getTime() + 11 * 60_000))).toBe(true);
    expect(sent).toHaveLength(3);
    expect(sent.every((m) => m.id === 900)).toBe(true);
    expect(sent[2].text).toContain("Jami: 3 marta");
    expect((await db.select().from(errorLog)).find((r) => r.route === "GET /api/x")!.count).toBe(3);
  });
});

describe("voronka, kunlik hisobot, /health", () => {
  it("hodisalar kuniga bir marta; hisobot kechagi kun bo'yicha; cron hisobot yuboradi va holatni saqlaydi", async () => {
    const u = await upsertUser(db, { id: 1 });
    await track(db, u.id, "app_open", T0);
    await track(db, u.id, "app_open", new Date(T0.getTime() + 3600_000));
    await saveProfile(db, u.id, { fullName: "Ali Valiyev", region: "samarqand", grade: "11" }, T0);
    const { attemptId } = await startAttempt(db, u.id, "v07", T0);
    await track(db, u.id, "exam_started", T0);
    await submitAttempt(db, u.id, attemptId, new Date(T0.getTime() + 60_000));
    expect((await db.select().from(events)).map((e) => e.name).sort()).toEqual(["app_open", "exam_finished", "exam_started", "profile_done"]);
    await reportError(db, "GET /api/x", new Error("e"), T0);

    const next = new Date(T0.getTime() + 86400_000);
    const r = await dailyReport(db, next);
    expect(r.day).toBe("2026-12-01");
    expect(r.funnel).toEqual({ app_open: 1, profile_done: 1, blits_done: 0, exam_started: 1, exam_finished: 1 });
    expect(r.attempts).toMatchObject({ started: 1, finished: 1 });
    expect(r.errors).toBe(1);
    expect(r.text).toContain("100%");
    expect(r.text).toContain("taxminiy");

    sent.length = 0;
    await dailyJob(db, next, { pauseMs: 0 });
    expect(sent.some((m) => m.id === 900 && m.text.startsWith("📈 Kunlik hisobot"))).toBe(true);
    const h = await health(db, new Date(next.getTime() + 5 * 60_000));
    expect(h.dbOk).toBe(true);
    expect(h.webhook).toEqual({ pending: 2, lastError: "Wrong response 401" });
    expect(h.text).toContain("5 daqiqa oldin");
    void setMeta;
  });
});

describe("zaxira", () => {
  it("dump → PGlite'ga tiklash: qatorlar soni mos", async () => {
    const { restoreInto } = await import("../../scripts/restore-check");
    const u = await upsertUser(db, { id: 1, first_name: "Ali" });
    const { attemptId } = await startAttempt(db, u.id, "v07", T0);
    await submitAttempt(db, u.id, attemptId, new Date(T0.getTime() + 60_000));
    const pg = (db as any).$client as PGlite;
    const tables: Record<string, unknown[]> = {};
    for (const t of ["exams", "questions", "invites", "users", "attempts", "answers", "reports", "question_edits", "notebook", "daily_tests", "practice_log", "assignments", "error_log", "events", "meta"]) {
      tables[t] = JSON.parse(JSON.stringify((await pg.query(`select * from "${t}"`)).rows));
    }
    const res = await restoreInto(new PGlite(), { tables });
    expect(Object.values(res).every((r) => r.expected === r.restored)).toBe(true);
    expect(res.questions.restored).toBe(43);
    expect(res.notebook.restored).toBeGreaterThan(0);
  });
});
