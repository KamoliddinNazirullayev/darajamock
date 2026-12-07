import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { eq } from "drizzle-orm";
import { prepareExam } from "@/lib/exam-import";
import { importExam } from "@/db/import";
import { users } from "@/db/schema";
import { startAttempt, submitAttempt, upsertUser, type Db } from "./attempts";
import { createInvite, redeemInvite } from "./access";
import { track } from "./monitor";
import { founderStats } from "./founder";
import { setSource } from "./sources";

const json = JSON.parse(readFileSync(path.join(__dirname, "../../data/exams/v07.json"), "utf-8"));
const NOW = new Date("2026-12-20T09:00:00Z"); // Toshkent: 2026-12-20 14:00
const daysAgo = (d: number) => new Date(NOW.getTime() - d * 86400_000);

let db: Db;
beforeEach(async () => {
  db = drizzle(new PGlite()) as unknown as Db;
  await migrate(db as never, { migrationsFolder: path.join(__dirname, "../../drizzle") });
  await importExam(db, prepareExam(json));
  process.env.ADMIN_TELEGRAM_IDS = "999";
});
afterEach(() => { delete process.env.ADMIN_TELEGRAM_IDS; });

async function person(tg: number, createdDaysAgo: number, opts: { registered?: boolean; grade?: string; region?: string } = {}) {
  const u = await upsertUser(db, { id: tg, first_name: `U${tg}` });
  await db.update(users).set({
    createdAt: daysAgo(createdDaysAgo),
    registeredAt: opts.registered === false ? null : daysAgo(createdDaysAgo),
    grade: opts.grade ?? "11", region: opts.region ?? "samarqand",
  }).where(eq(users.id, u.id));
  return u;
}

describe("asoschi paneli", () => {
  it("o'sish, faollik, voronka, qaytish, natija va auditoriya; admin hisobga kirmaydi", async () => {
    const code = (await createInvite(db, { maxUses: 10, note: "11-A" })).code;
    const a = await person(1, 40); // eski, 35 kun o'tib qaytgan
    const b = await person(2, 3); // yangi: imtihon boshlab yakunlagan, ertasi qaytgan
    await person(3, 2, { registered: false, grade: "9" }); // anketa to'ldirmagan
    const admin = await person(999, 1);
    await redeemInvite(db, { id: 2 }, code);

    await track(db, a.id, "app_open", daysAgo(5));
    await track(db, a.id, "app_open", daysAgo(40));
    const s1 = await startAttempt(db, b.id, "v07", daysAgo(3));
    await submitAttempt(db, b.id, s1.attemptId, new Date(daysAgo(3).getTime() + 60_000));
    const s2 = await startAttempt(db, b.id, "v07", daysAgo(2));
    await submitAttempt(db, b.id, s2.attemptId, new Date(daysAgo(2).getTime() + 60_000));
    await track(db, admin.id, "app_open", daysAgo(0));

    const s = await founderStats(db, 7, NOW);
    expect(s.period).toBe(7);
    expect(s.kpi.newUsers).toEqual({ cur: 2, prev: 0 }); // admin yo'q
    expect(s.kpi.active.cur).toBe(2); // a (app_open) + b (imtihonlar)
    expect(s.kpi.examsFinished.cur).toBe(2);
    expect(s.totals.users).toBe(3);
    expect(s.totals.dau).toBe(0);

    const f = Object.fromEntries(s.funnel.map((x) => [x.key, x.count]));
    expect(f).toMatchObject({ opened: 2, profile: 1, started: 1, finished: 1, returned: 1 });

    const r7 = s.retention.find((r) => r.day === 7)!;
    expect(r7).toEqual({ day: 7, cohort: 1, back: 1 }); // faqat a yetarlicha eski
    expect(s.retention.find((r) => r.day === 1)).toEqual({ day: 1, cohort: 3, back: 2 });

    expect(s.series).toHaveLength(7);
    expect(s.series.reduce((t, d) => t + d.new, 0)).toBe(2);
    expect(s.features.find((x) => x.key === "exam")).toMatchObject({ users: 1, count: 2 });
    expect(s.outcomes.repeatUsers).toBe(1);
    expect(s.b2b).toMatchObject({ groups: 1, members: 1 });
    expect(s.b2b.top[0]).toMatchObject({ note: "11-A", members: 1, active: 1 });
    expect(s.audience.grade).toEqual([{ key: "11", count: 2, label: "11-sinf" }]); // anketa to'ldirganlar
    expect(s.quality.questions).toBeGreaterThan(0);

    // noma'lum davr → 30
    expect((await founderStats(db, 12, NOW)).period).toBe(30);
  });

  it("manbalar: birinchi manba saqlanadi, guruh va noma'lumlar alohida", async () => {
    const a = await person(1, 1);
    const b = await person(2, 1);
    const c = await person(3, 1, { registered: false });
    await person(4, 1);
    await setSource(db, a.id, "kanal");
    await setSource(db, a.id, "instagram"); // o'zgarmaydi — birinchisi qoladi
    await setSource(db, b.id, "kanal");
    await setSource(db, c.id, "guruh");
    const s1 = await startAttempt(db, a.id, "v07", daysAgo(1));
    await submitAttempt(db, a.id, s1.attemptId, new Date(daysAgo(1).getTime() + 60_000));

    const s = await founderStats(db, 7, NOW);
    expect(s.sources).toEqual([
      { key: "kanal", came: 2, profile: 2, finished: 1, returned: 0 },
      { key: "", came: 1, profile: 1, finished: 0, returned: 0 },
      { key: "guruh", came: 1, profile: 0, finished: 0, returned: 0 },
    ]);
  });
});
