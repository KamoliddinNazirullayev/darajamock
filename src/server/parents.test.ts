import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import type { Api } from "grammy";
import { prepareExam } from "@/lib/exam-import";
import { importExam } from "@/db/import";
import { parentLinks } from "@/db/schema";
import { saveAnswer, startAttempt, submitAttempt, upsertUser, type Db } from "./attempts";
import { saveProfile } from "./me";
import { createBot, type ParentsPort } from "@/bot/bot";
import { messageUpdate } from "@/bot/test-utils";
import { createParentCode, linkParent, parentOverview, parentReports, removeParent, unlinkParent, weeklyRecipients, weeklyReport, MAX_PARENTS } from "./parents";
import { dailyJob } from "./cron";
import { setTelegramApi } from "./notify";

const json = JSON.parse(readFileSync(path.join(__dirname, "../../data/exams/v07.json"), "utf-8"));
const SUNDAY = new Date("2026-12-06T04:00:00Z"); // 09:00 Toshkent, yakshanba
const at = (daysBefore: number) => new Date(SUNDAY.getTime() - daysBefore * 86400_000);

let db: Db;
beforeEach(async () => {
  db = drizzle(new PGlite()) as unknown as Db;
  await migrate(db as never, { migrationsFolder: path.join(__dirname, "../../drizzle") });
  await importExam(db, prepareExam(json));
});
afterEach(() => setTelegramApi(undefined));

async function exam(userId: number, correct: number, when: Date) {
  const { attemptId } = await startAttempt(db, userId, "v07", when);
  for (let i = 0; i < correct; i++) await saveAnswer(db, userId, attemptId, String(i + 1), json.questions[i].correct, when);
  await submitAttempt(db, userId, attemptId, new Date(when.getTime() + 60_000));
}

describe("ota-ona hisoboti", () => {
  it("havola → ulanish; o'zi, eskirgan, limit; o'quvchi va ota-ona uzadi", async () => {
    const s = await upsertUser(db, { id: 1, first_name: "Ali" });
    expect(await linkParent(db, { id: 50 }, "p_nonexistent", SUNDAY)).toEqual({ status: "invalid" });
    const { code } = await createParentCode(db, s.id, at(1));
    expect(await linkParent(db, { id: 1 }, `p_${code}`, SUNDAY)).toEqual({ status: "self" });
    expect(await linkParent(db, { id: 50, first_name: "Ona" }, `p_${code}`, SUNDAY)).toMatchObject({ status: "linked", studentName: "Ali", studentTelegramId: 1 });
    expect(await linkParent(db, { id: 50 }, `P_${code.toUpperCase()}`, SUNDAY)).toMatchObject({ status: "already" });
    expect(await linkParent(db, { id: 51 }, `p_${code}`, new Date(at(1).getTime() + 8 * 86400_000))).toEqual({ status: "invalid" }); // muddati o'tgan
    await linkParent(db, { id: 51 }, `p_${code}`, SUNDAY);
    await linkParent(db, { id: 52 }, `p_${code}`, SUNDAY);
    expect(await linkParent(db, { id: 53 }, `p_${code}`, SUNDAY)).toEqual({ status: "full" });
    await expect(createParentCode(db, s.id, SUNDAY)).rejects.toMatchObject({ status: 400 });

    const ov = await parentOverview(db, s.id, SUNDAY);
    expect(ov.parents.map((p) => p.name)).toEqual(["Ona", "Ota-ona", "Ota-ona"]);
    expect(ov.parents).toHaveLength(MAX_PARENTS);
    // boshqa o'quvchi birovning ota-onasini uza olmaydi
    const other = await upsertUser(db, { id: 2 });
    await expect(removeParent(db, other.id, ov.parents[0].id)).rejects.toMatchObject({ status: 404 });
    await removeParent(db, s.id, ov.parents[0].id);
    expect(await parentReports(db, 50, SUNDAY)).toHaveLength(0);
    expect(await unlinkParent(db, 51)).toEqual([1]);
    expect((await parentOverview(db, s.id, SUNDAY)).parents).toHaveLength(1);
  });

  it("haftalik hisobot: ballar, o'tgan haftaga farq, faollik, taxminiy yozuvi; javoblar yo'q", async () => {
    const s = await upsertUser(db, { id: 1 });
    await saveProfile(db, s.id, { fullName: "Ali Valiyev", region: "samarqand", grade: "11" } as never);
    await exam(s.id, 5, at(10)); // o'tgan hafta
    await exam(s.id, 20, at(3)); // shu hafta
    const text = await weeklyReport(db, s.id, SUNDAY);
    expect(text).toContain("Ali Valiyev");
    expect(text).toContain("29.11–05.12");
    expect(text).toContain("Mock imtihon: 1 ta");
    expect(text).toMatch(/o'tgan haftaga nisbatan: \+\d/);
    expect(text).toContain("Taxminiy".toLowerCase().slice(1)); // "axminiy"
    expect(text).toContain("/stop");
    expect(text).not.toContain(json.questions[0].stem.slice(0, 20));

    const idle = await upsertUser(db, { id: 3 });
    expect(await weeklyReport(db, idle.id, SUNDAY)).toContain("faollik bo'lmadi");
  });

  it("cron: faqat yakshanba, haftasiga bir marta; bloklagan ota-ona o'chadi", async () => {
    const s = await upsertUser(db, { id: 1, first_name: "Ali" });
    const { code } = await createParentCode(db, s.id, at(2));
    await linkParent(db, { id: 50 }, `p_${code}`, at(2));
    await linkParent(db, { id: 51 }, `p_${code}`, at(2));
    expect(await weeklyRecipients(db, at(1))).toHaveLength(0); // shanba
    const sent: number[] = [];
    setTelegramApi({ sendMessage: async (id: number) => { if (id === 51) throw Object.assign(new Error("x"), { error_code: 403, description: "blocked" }); sent.push(id); return {}; } } as unknown as Api);
    const r = await dailyJob(db, SUNDAY, { pauseMs: 0 });
    expect(r.parents).toBe(1);
    expect(sent).toContain(50);
    expect((await db.select().from(parentLinks)).map((l) => l.parentTelegramId)).toEqual([50]);
    expect(await weeklyRecipients(db, new Date(SUNDAY.getTime() + 3600_000))).toHaveLength(0);
    expect(await weeklyRecipients(db, new Date(SUNDAY.getTime() + 7 * 86400_000))).toHaveLength(1);
  });

  it("bot: /start p_KOD, /farzand, /stop; ota-onaga taklif kodi shart emas", async () => {
    const linked: string[] = [];
    const parents: ParentsPort = {
      link: async (_p, code) => { linked.push(code); return code === "p_good" ? { status: "linked", studentName: "Ali" } : { status: "invalid" }; },
      reports: async () => ["HISOBOT 1", "HISOBOT 2"],
      unlink: async () => 1,
    };
    const access = { has: async () => false, redeem: async () => "invalid" as const, isAdmin: () => false, createInvite: async () => { throw new Error(); }, listInvites: async () => [], disableInvite: async () => false };
    const bot = createBot({ token: "123:TEST", webAppUrl: "https://x/exam", access, parents, botInfo: { id: 1, is_bot: true, first_name: "B", username: "b_bot", can_join_groups: false, can_read_all_group_messages: false, supports_inline_queries: false } as never });
    const texts: string[] = [];
    bot.api.config.use(async (_prev, _m, payload: any) => { texts.push(payload.text); return { ok: true, result: { message_id: 1, date: 0, chat: { id: 7, type: "private" } } } as never; });
    await bot.handleUpdate(messageUpdate("/start p_good"));
    expect(texts.at(-1)).toContain("Ali hisobotiga ulandingiz");
    await bot.handleUpdate(messageUpdate("/start p_bad"));
    expect(texts.at(-1)).toContain("eskirgan");
    await bot.handleUpdate(messageUpdate("/farzand"));
    expect(texts.slice(-2)).toEqual(["HISOBOT 1", "HISOBOT 2"]);
    await bot.handleUpdate(messageUpdate("/stop"));
    expect(texts.at(-1)).toContain("to'xtatildi");
    expect(linked).toEqual(["p_good", "p_bad"]);
  });
});
