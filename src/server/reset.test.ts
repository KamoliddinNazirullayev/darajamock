import { beforeEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { eq } from "drizzle-orm";
import { prepareExam } from "@/lib/exam-import";
import { importExam } from "@/db/import";
import { attempts, blits, practiceLog, users } from "@/db/schema";
import { startAttempt, submitAttempt, upsertUser, type Db } from "./attempts";
import { startBlits, submitBlits } from "./blits";
import { resetMyActivity } from "./reset";
import { setGoal } from "./goal";

const json = JSON.parse(readFileSync(path.join(__dirname, "../../data/exams/v07.json"), "utf-8"));
const NOW = new Date("2026-12-03T06:00:00Z");

let db: Db;
beforeEach(async () => {
  db = drizzle(new PGlite()) as unknown as Db;
  await migrate(db as never, { migrationsFolder: path.join(__dirname, "../../drizzle") });
  await importExam(db, prepareExam(json));
});

async function activity(userId: number) {
  const { attemptId } = await startAttempt(db, userId, "v07", NOW);
  await submitAttempt(db, userId, attemptId, new Date(NOW.getTime() + 60_000));
  const b = await startBlits(db, userId, NOW);
  await submitBlits(db, userId, b.id, new Date(NOW.getTime() + 60_000));
  await db.insert(practiceLog).values({ userId, variantId: "v07", label: "1", topic: "other", correct: false });
}

describe("resetMyActivity", () => {
  it("faqat o'z faolligini o'chiradi, profil va maqsad qoladi, boshqalarga tegmaydi", async () => {
    const me = await upsertUser(db, { id: 1 });
    const other = await upsertUser(db, { id: 2 });
    await setGoal(db, me.id, { level: "B", examDate: null }, NOW);
    await activity(me.id);
    await activity(other.id);

    const res = await resetMyActivity(db, me.id);
    expect(res.attempts).toBe(1);
    expect(res.blits).toBe(1);

    expect(await db.select().from(attempts).where(eq(attempts.userId, me.id))).toHaveLength(0);
    expect(await db.select().from(blits).where(eq(blits.userId, me.id))).toHaveLength(0);
    expect(await db.select().from(practiceLog).where(eq(practiceLog.userId, me.id))).toHaveLength(0);
    const [u] = await db.select().from(users).where(eq(users.id, me.id));
    expect(u.targetLevel).toBe("B");

    expect(await db.select().from(attempts).where(eq(attempts.userId, other.id))).toHaveLength(1);
    expect(await db.select().from(blits).where(eq(blits.userId, other.id))).toHaveLength(1);
    expect(await db.select().from(practiceLog).where(eq(practiceLog.userId, other.id))).toHaveLength(1);
  });
});
